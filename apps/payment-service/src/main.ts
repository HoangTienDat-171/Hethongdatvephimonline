import QR from "qrcode";
import { sql, start, call, e, check } from "../../../libs/shared/src/utils";
import { createHmac } from "node:crypto";
const sign = (b) =>
  createHmac("sha256", e.PAY_KEY!)
    .update(JSON.stringify([b.hold, b.user, b.outcome]))
    .digest("hex");
async function webhook(b) {
  check(sign(b) === b.signature, "Sai chữ ký", 403);
  let [r] = await sql(
    "insert into payments values($1,$2,$3) on conflict(hold) do update set outcome=case when payments.outcome in ('wait','retry') then excluded.outcome else payments.outcome end where payments.owner=excluded.owner returning outcome",
    [b.hold, b.user, b.outcome],
  );
  check(r);
  return call("booking/result", { ...b, outcome: r.outcome });
}
const reference = (b) =>
  "RAP06-DEMO-" +
  sign({ ...b, outcome: "qr" })
    .slice(0, 8)
    .toUpperCase();
async function paymentQR({ hold, user }) {
  const rows = await call("booking/orders", { user });
  check(
    rows.some(
      (r) =>
        r.hold === hold &&
        ["PENDING_PAYMENT", "RECONCILING"].includes(r.state) &&
        Date.parse(r.expires) > Date.now(),
    ),
    "Đơn đã hết hạn",
  );
  return {
    qr: await QR.toDataURL(reference({ hold, user })),
    reference: reference({ hold, user }),
  };
}
async function pay(b) {
  if (b.outcome === "late") {
    const rows = await call("booking/orders", { user: b.user });
    check(
      rows.some((r) => r.hold === b.hold && r.state === "CANCELLED"),
      "Đơn chưa hủy",
    );
    return call("booking/result", {
      hold: b.hold,
      user: b.user,
      outcome: "success",
    });
  }
  if (b.outcome === "success")
    check(b.reference === reference(b), "Hãy quét đúng mã QR thanh toán");
  check(["wait", "success", "fail", "retry"].includes(b.outcome));
  let rows = await call("booking/orders", { user: b.user });
  check(rows.some((r) => r.hold === b.hold));
  return webhook({ ...b, signature: sign(b) });
}
sql(
  "create table if not exists payments(hold text primary key,owner text,outcome text)",
).then(() => start({ pay, webhook, paymentQR }));
