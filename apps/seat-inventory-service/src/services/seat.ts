import { tx, check, sql, id, call } from "../../../../libs/shared/src/utils";
import { HOLD_MS } from "../../../../libs/shared/src/constants";
import { Selection } from "../../../../libs/shared/src/dto";

export async function reserve({ showtimeId, seatIds, user }: Selection) {
  check(
    Array.isArray(seatIds) &&
      seatIds.length > 0 &&
      seatIds.length <= 40 &&
      new Set(seatIds).size === seatIds.length &&
      seatIds.every((x) => typeof x === "string" && /^[A-E][1-8]$/.test(x)),
  );
  seatIds.sort();
  const show = await call("movie/get", { showtimeId });
  return tx(async (q) => {
    const hold = id();
    await q(
      "insert into seats(show,seat) select $1,x from unnest($2::text[]) x order by x on conflict do nothing",
      [showtimeId, seatIds],
    );
    const rows = await q(
      "select seat,booked,expires>clock_timestamp() active from seats where show=$1 and seat=any($2) order by seat for update",
      [showtimeId, seatIds],
    );
    check(
      rows.length === seatIds.length &&
        rows.every((r) => !r.booked && !r.active),
      "Có ghế vừa được chọn. Vui lòng chọn lại.",
      409,
    );
    const [r] = await q(
      "update seats set hold=$3,owner=$4,expires=least(statement_timestamp()+$5 * interval '1 millisecond',$6::timestamptz) where show=$1 and seat=any($2) returning expires,expires>clock_timestamp() valid",
      [showtimeId, seatIds, hold, user, HOLD_MS, show.starts],
    );
    check(r.valid, "Suất đã bắt đầu");
    return {
      hold,
      expires: r.expires,
      user,
      seatIds,
      seatId: seatIds.join(", "),
      showtimeId,
      title: show.title,
      room: show.room,
      starts: show.starts,
    };
  });
}
export async function confirm({ hold, user, seatIds, seatId }) {
  return tx(async (q) => {
    const expected = seatIds || [seatId];
    const rows = await q(
      "select seat,booked from seats where hold=$1 and owner=$2 order by seat for update",
      [hold, user],
    );
    if (
      rows.length !== expected.length ||
      rows.some((r, i) => r.seat !== expected[i])
    )
      return { ok: false };
    const updated = await q(
      "update seats set booked=true where hold=$1 and owner=$2 and (booked or expires>statement_timestamp()) returning seat",
      [hold, user],
    );
    if (updated.length && updated.length !== expected.length)
      throw Error("Không đủ ghế");
    return { ok: updated.length === expected.length };
  });
}
