import { sql } from "../../../../libs/shared/src/utils";
export const map = ({ showtimeId }) =>
  sql(
    "select seat,case when booked then 'BOOKED' else 'HELD' end state from seats where show=$1 and (booked or expires>now())",
    [showtimeId],
  );
