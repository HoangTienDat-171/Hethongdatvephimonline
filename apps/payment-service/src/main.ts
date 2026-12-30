import { sql, start, call, e, check } from "../../../libs/shared/src/utils";
import { createHmac } from "node:crypto";
const sign = (b) =>
  createHmac("sha256", e.PAY_KEY!)
    .update(JSON.stringify([b.hold, b.user, b.outcome]))
    .digest("hex");
async function webhook(b) {
  check(sign(b) === b.signature, "Sai chữ ký", 403);
  let [r] = await sql(
    "insert into payments values($1,$2,$3) on conflict(hold) do update set outcome=case when payments.outcome='wait' then excluded.outcome else payments.outcome end where payments.owner=excluded.owner returning outcome",
    [b.hold, b.user, b.outcome],
  );
  check(r);
  return call("booking/result", { ...b, outcome: r.outcome });
}
async function pay(b) {
  check(["wait", "success", "fail"].includes(b.outcome));
  let rows = await call("booking/orders", { user: b.user });
  check(rows.some((r) => r.hold === b.hold));
  return webhook({ ...b, signature: sign(b) });
}
sql(
  "create table if not exists payments(hold text primary key,owner text,outcome text)",
).then(() => start({ pay, webhook }));
