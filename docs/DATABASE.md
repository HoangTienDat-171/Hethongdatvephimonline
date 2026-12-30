# PostgreSQL trong demo

Chạy .\start.ps1 trong thư mục dự án. Service postgres dùng PostgreSQL 16. init.sql tạo user và database lần đầu volume trống. Mỗi service tự tạo bảng khi khởi động. Lịch mẫu được tạo khi truy vấn danh sách suất. Mỗi máy có dữ liệu riêng.

| Database | Bảng |
|---|---|
| movie | shows |
| seat | seats |
| booking | orders, activity |
| payment | payments |
| ticket | tickets |

Mở terminal VS Code tại thư mục chứa docker-compose.yml:

```powershell
docker compose exec postgres psql -U postgres -d booking
```

Nhập lần lượt trong psql:

```sql
\l
\dt
SELECT hold, owner, state, expires FROM orders ORDER BY expires DESC LIMIT 10;
SELECT seat, action, stamp FROM activity ORDER BY seq DESC LIMIT 10;
\c seat
SELECT show, seat, booked, expires FROM seats ORDER BY show, seat;
\c movie
SELECT title, room, starts FROM shows;
\c payment
SELECT hold, outcome FROM payments LIMIT 10;
\c ticket
SELECT seat, used FROM tickets LIMIT 10;
\q
```

Docker Desktop → Volumes → tên kết thúc bằng _pg. Với thư mục cinema-booking-system, volume cinema-booking-system_pg gắn vào /var/lib/postgresql/data trong container. Compose không công khai cổng 5432 cho Windows. Ảnh QR lưu trên MinIO trong volume _tickets.

Dùng docker compose stop và docker compose start để giữ dữ liệu. Tránh docker compose down -v vì lệnh này xóa volume. Giữ .env tại máy.
