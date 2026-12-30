export const schema =
  "CREATE TABLE IF NOT EXISTS seats(show text, seat text, hold text unique, owner text, expires timestamptz, booked boolean default false, primary key(show,seat))";
