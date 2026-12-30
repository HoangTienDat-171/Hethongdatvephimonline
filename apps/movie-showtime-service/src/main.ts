import { sql, start, check, id, tx } from "../../../libs/shared/src/utils";
import Redis from "ioredis";
const cache = new Redis("redis");
async function main() {
  await sql(
    "create table if not exists shows(id text primary key,title text,room text,starts timestamptz, unique(room,starts))",
  );
  await cache.del("shows");
  async function get({ showtimeId }) {
    let [s] = await sql(
      "select * from shows where id=$1 and starts>now() and lower(trim(title)) not in ('ronaldo','chuyến tàu đêm')",
      [showtimeId],
    );
    check(s, "Suất không còn mở bán");
    return s;
  }
  async function list() {
    let hit = await cache.get("shows");
    if (hit) return JSON.parse(hit);
    await sql(
      "insert into shows(id,title,room,starts) select 'mua-do-' || d::date, 'Mưa Đỏ','Phòng 02', d at time zone 'Asia/Ho_Chi_Minh' from (select date_trunc('day',now() at time zone 'Asia/Ho_Chi_Minh') + interval '1 day 19 hours' as d) t on conflict do nothing",
    );
    await sql(`insert into shows(id,title,room,starts)
select slug || '-' || day, title, room, (day + hour) at time zone 'Asia/Ho_Chi_Minh'
from (values ('dao','Đào, Phở và Piano','Phòng 01',time '17:30'),('niu','Niu Lai','Phòng 03',time '18:30'),('tien','Tiên Nghịch','Phòng 04',time '20:00')) v(slug,title,room,hour)
cross join (select (now() at time zone 'Asia/Ho_Chi_Minh')::date+1 as day) t on conflict do nothing`);
    let rows = await sql(
      "select * from shows where starts>now() and lower(trim(title)) not in ('ronaldo','chuyến tàu đêm') order by starts",
    );
    await cache.set("shows", JSON.stringify(rows), "EX", 10);
    return rows;
  }
  async function save({ title, room, starts, showtimeId, remove }) {
    check(
      typeof title === "string" &&
        title.trim() &&
        typeof room === "string" &&
        room.trim() &&
        Date.parse(starts) > Date.now(),
    );
    await tx(async (q) => {
      if (showtimeId) {
        check(
          showtimeId !== "sample" &&
            !/^(mua-do|niu|dao|tien)-/.test(showtimeId),
          "Giữ lại suất mẫu",
        );
        let [row] = await q(
          "delete from shows where id=$1 and not locked returning id",
          [showtimeId],
        );
        check(row, "Suất đã mở đặt vé hoặc không tồn tại");
      }
      if (!remove) {
        let rows = await q(
          "insert into shows(id,title,room,starts) values($1,$2,$3,$4) on conflict do nothing returning id",
          [showtimeId || id(), title.trim(), room.trim(), starts],
        );
        check(rows.length, "Phòng đã có suất cùng giờ");
      }
    });
    await cache.del("shows");
    return list();
  }
  await sql(
    "alter table shows add column if not exists locked boolean default false",
  );
  await start({
    list,
    save,
    get: async (b) => {
      await sql("update shows set locked=true where id=$1", [b.showtimeId]);
      return get(b);
    },
  });
}
main();
