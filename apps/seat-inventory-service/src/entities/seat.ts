export const schema =
  "CREATE TABLE IF NOT EXISTS seats(show text, seat text, hold text, owner text, expires timestamptz, booked boolean default false, primary key(show,seat)); ALTER TABLE seats DROP CONSTRAINT IF EXISTS seats_hold_key; CREATE INDEX IF NOT EXISTS seats_hold_idx ON seats(hold)";
