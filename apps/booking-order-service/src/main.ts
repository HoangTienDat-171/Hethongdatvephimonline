import { sql, tx, start, check, call } from "../../../libs/shared/src/utils";
import { queue } from "../../../libs/shared/src/events";
async function main() {
  await sql(
    "create table if not exists orders(hold text primary key,owner text,expires timestamptz,data jsonb,state text default 'PENDING_PAYMENT',sent boolean default false)",
  );
  await sql(`create table if not exists activity(
seq bigserial primary key,show_id text,seat text,customer text,hold text,action text,stamp timestamptz default clock_timestamp());
create index if not exists activity_row on activity(show_id,left(seat,1),seq desc);
create index if not exists activity_hold on activity(hold);
insert into activity(show_id,seat,customer,hold,action,stamp)
select data->>'showtimeId',s,owner,o.hold,state,null from orders o
cross join lateral jsonb_array_elements_text(coalesce(data->'seatIds',jsonb_build_array(data->>'seatId'))) s
where not exists(select 1 from activity a where a.hold=o.hold)`);
  async function record(q, b, action, only = null) {
    await q(
      "insert into activity(show_id,seat,customer,hold,action) select $1,s,$2,$3,$4 from unnest($5::text[]) s",
      [
        b.showtimeId,
        b.user,
        b.hold,
        action,
        only ? [only] : b.seatIds || [b.seatId],
      ],
    );
  }
  async function scanned({ key }) {
    const [hold, seat] = key.split(":");
    const [r] = await sql("select data from orders where hold=$1", [hold]);
    if (r) await record(sql, r.data, "Đã soát vé", seat);
    return { ok: true };
  }
  async function history({ showtimeId, row, seat, before }) {
    check(
      /^[A-E]$/.test(row) &&
        (!seat || (/^[A-E][1-8]$/.test(seat) && seat[0] === row)),
    );
    return sql(
      "select seq,seat,customer,left(hold,8) ref,action,stamp from activity where show_id=$1 and left(seat,1)=$2 and ($3::text is null or seat=$3) and ($4::bigint is null or seq<$4) order by seq desc limit 11",
      [showtimeId, row, seat || null, before || null],
    );
  }
  const send = await queue("tickets");
  async function create(b) {
    return tx(async (q) => {
      await q(
        "insert into orders(hold,owner,expires,data) values($1,$2,$3,$4)",
        [b.hold, b.user, b.expires, b],
      );
      await record(q, b, "Giữ ghế");
      return { ...b, state: "PENDING_PAYMENT" };
    });
  }
  async function orders({ user, role }) {
    return sql(
      "select data || jsonb_build_object('state',state) as item from orders where (owner=$1 or $2) and lower(trim(data->>'title')) not in ('ronaldo','chuyến tàu đêm') order by expires desc limit 50",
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
      if (outcome === "success") {
        let ok =
          state !== "CANCELLED" && (await call("seat/confirm", r.data)).ok;
        state = ok ? "CONFIRMED" : "LATE_PAYMENT";
      } else if (state !== "CANCELLED")
        state =
          r.expired || ["fail", "cancel", "expire"].includes(outcome)
            ? "CANCELLED"
            : outcome === "retry"
              ? "PENDING_PAYMENT"
              : "RECONCILING";
      if (state === "CANCELLED") await call("seat/release", { hold });
      await q("update orders set state=$2 where hold=$1", [hold, state]);
      if (state !== r.state || outcome === "retry")
        await record(
          q,
          r.data,
          state === "CANCELLED"
            ? r.expired || outcome === "expire"
              ? "Hết hạn · nhả ghế"
              : outcome === "fail"
                ? "Thanh toán lỗi · nhả ghế"
                : "Hủy giữ"
            : outcome === "retry"
              ? "Thanh toán lỗi · giữ lại"
              : state,
        );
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
  await start({
    history,
    scanned,
    create,
    orders,
    result,
    cancel: ({ hold, user, simulate }) =>
      result({ hold, user, outcome: simulate ? "expire" : "cancel" }),
  });
}
main();
