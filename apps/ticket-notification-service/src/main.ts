import { call } from "../../../libs/shared/src/utils";
import { sql, start, e, check } from "../../../libs/shared/src/utils";
import { queue } from "../../../libs/shared/src/events";
import { Client } from "minio";
import jwt from "jsonwebtoken";
import QR from "qrcode";
async function main() {
  await sql(
    "create table if not exists tickets(hold text primary key,owner text,code text,used boolean default false)",
  );
  await sql(
    "alter table tickets add column if not exists short_code text; alter table tickets add column if not exists seat text; update tickets set short_code='VE-'||upper(substr(md5(hold),1,10)) where short_code is null; create unique index if not exists short_ticket on tickets(short_code)",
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
    for (const seat of b.seatIds || [b.seatId]) {
      const key = b.seatIds ? b.hold + ":" + seat : b.hold;
      let code = jwt.sign({ hold: key }, e.QR_KEY, { noTimestamp: true });
      await storage.putObject("tickets", key + ".png", await QR.toBuffer(code));
      await sql(
        "insert into tickets(hold,owner,code,seat,short_code) values($1,$2,$3,$4,'VE-'||upper(substr(md5($3),1,10))) on conflict do nothing",
        [key, b.user, code, seat],
      );
    }
  });
  async function ticket({ hold, user }) {
    let rows = await sql(
      "select hold,seat,short_code,used from tickets where split_part(hold,':',1)=$1 and owner=$2 order by seat",
      [hold, user],
    );
    return {
      items: await Promise.all(
        rows.map(async (r) => {
          let parts = [];
          for await (let part of await storage.getObject(
            "tickets",
            r.hold + ".png",
          ))
            parts.push(part);
          return {
            ...r,
            qr:
              "data:image/png;base64," +
              Buffer.concat(parts).toString("base64"),
          };
        }),
      ),
    };
  }
  async function scan({ code }) {
    let rows = await sql(
      "update tickets set used=true where (code=$1 or short_code=upper($1)) and not used returning hold,seat,short_code",
      [String(code).trim()],
    );
    check(rows.length, "Vé không hợp lệ hoặc đã sử dụng");
    await call("booking/scanned", { key: rows[0].hold }).catch((err) =>
      console.error(err.message),
    );
    return rows[0];
  }
  await start({ ticket, scan });
}
main();
