import { sql, tx, start, check, call } from "../../../libs/shared/src/utils";
import { queue } from "../../../libs/shared/src/events";
async function main() {
  await sql(
    "create table if not exists orders(hold text primary key,owner text,expires timestamptz,data jsonb,state text default 'PENDING_PAYMENT',sent boolean default false)",
  );
  const send = await queue("tickets");
  async function create(b) {
    await sql(
      "insert into orders(hold,owner,expires,data) values($1,$2,$3,$4)",
      [b.hold, b.user, b.expires, b],
    );
    return { ...b, state: "PENDING_PAYMENT" };
  }
  async function orders({ user, role }) {
    return sql(
      "select data || jsonb_build_object('state',state) as item from orders where owner=$1 or $2 order by expires desc limit 50",
      [user, role === "staff"],
    ).then((rows) => rows.map((r) => r.item));
  }
  async function result({ hold, user, outcome }) {
    return tx(async (q) => {
      let [r] = await q(
        "select *,expires<=clock_timestamp() expired from orders where hold=$1 and owner=$2 for update",
        [hold, user],
      );
      check(r, "Không tìm thấy đơn");
      let state = r.state;
      if (["CONFIRMED", "LATE_PAYMENT"].includes(state)) return { state };
      if (outcome === "success" || r.expired) {
        let ok =
          (outcome === "success" || r.expired) &&
          state !== "CANCELLED" &&
          (await call("seat/confirm", r.data)).ok;
        state = ok
          ? "CONFIRMED"
          : outcome === "success"
            ? "LATE_PAYMENT"
            : "CANCELLED";
      } else if (state !== "CANCELLED")
        state = outcome === "fail" ? "CANCELLED" : "RECONCILING";
      if (state === "CANCELLED") await call("seat/release", { hold });
      await q("update orders set state=$2 where hold=$1", [hold, state]);
      return { state };
    });
  }
  async function tick() {
    for (let r of await sql(
      "select data from orders where expires<=now() and state in ('PENDING_PAYMENT','RECONCILING')",
    ))
      await result(r.data);
    for (let r of await sql(
      "select * from orders where state='CONFIRMED' and not sent",
    )) {
      await send(r.data);
      await sql("update orders set sent=true where hold=$1", [r.hold]);
    }
  }
  setInterval(() => tick().catch(console.error), 1500);
  await start({ create, orders, result });
}
main();
