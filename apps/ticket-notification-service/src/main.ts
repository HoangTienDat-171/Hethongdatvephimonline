import { sql, start, e, check } from "../../../libs/shared/src/utils";
import { queue } from "../../../libs/shared/src/events";
import { Client } from "minio";
import jwt from "jsonwebtoken";
import QR from "qrcode";
async function main() {
  await sql(
    "create table if not exists tickets(hold text primary key,owner text,code text,used boolean default false)",
  );
  const storage = new Client({
    endPoint: "minio",
    port: 9000,
    useSSL: false,
    accessKey: "cinema",
    secretKey: e.STORAGE_KEY!,
  });
  if (!(await storage.bucketExists("tickets")))
    await storage.makeBucket("tickets");
  await queue("tickets", async (b) => {
    let code = jwt.sign({ hold: b.hold }, e.QR_KEY, { noTimestamp: true });
    await storage.putObject(
      "tickets",
      b.hold + ".png",
      await QR.toBuffer(code),
    );
    await sql(
      "insert into tickets(hold,owner,code) values($1,$2,$3) on conflict do nothing",
      [b.hold, b.user, code],
    );
  });
  async function ticket({ hold, user }) {
    let [r] = await sql(
      "select code,used from tickets where hold=$1 and owner=$2",
      [hold, user],
    );
    if (!r) return {};
    let parts = [];
    for await (let part of await storage.getObject("tickets", hold + ".png"))
      parts.push(part);
    return {
      ...r,
      qr: "data:image/png;base64," + Buffer.concat(parts).toString("base64"),
    };
  }
  async function scan({ code }) {
    let rows = await sql(
      "update tickets set used=true where code=$1 and not used returning hold",
      [code],
    );
    check(rows.length, "Vé không hợp lệ hoặc đã sử dụng");
    return rows[0];
  }
  await start({ ticket, scan });
}
main();
