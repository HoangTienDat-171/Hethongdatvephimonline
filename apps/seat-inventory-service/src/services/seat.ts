import { tx, check, sql, id, call } from "../../../../libs/shared/src/utils";
import { HOLD_MS } from "../../../../libs/shared/src/constants";
import { Selection } from "../../../../libs/shared/src/dto";
export async function reserve({ showtimeId, seatId, user }: Selection) {
  check(/^[A-E][1-8]$/.test(seatId));
  let show = await call("movie/get", { showtimeId });
  return tx(async (q) => {
    let keys = [showtimeId, seatId];
    await q(
      "insert into seats(show,seat) values($1,$2) on conflict do nothing",
      keys,
    );
    let [row] = await q(
      "select booked,expires>clock_timestamp() active from seats where show=$1 and seat=$2 for update",
      keys,
    );
    check(
      row && !row.booked && !row.active,
      "Ghế vừa có người chọn. Vui lòng chọn ghế khác.",
      409,
    );
    let [r] = await q(
      "update seats set hold=$3,owner=$4,expires=least(clock_timestamp()+$5 * interval '1 millisecond',$6::timestamptz) where show=$1 and seat=$2 returning hold,expires",
      [...keys, id(), user, HOLD_MS, show.starts],
    );
    return {
      ...r,
      user,
      seatId,
      showtimeId,
      title: show.title,
      room: show.room,
      starts: show.starts,
    };
  });
}
export async function confirm({ hold, user }) {
  return {
    ok: !!(
      await sql(
        "update seats set booked=true where hold=$1 and owner=$2 and (booked or expires>clock_timestamp()) returning seat",
        [hold, user],
      )
    ).length,
  };
}
