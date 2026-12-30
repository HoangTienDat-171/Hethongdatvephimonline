import { sql } from "../../../../libs/shared/src/utils";
export const release = ({ hold }) =>
  sql("delete from seats where hold=$1 and not booked returning hold", [hold]);
export const expire = () =>
  sql("delete from seats where not booked and expires<=clock_timestamp()");
