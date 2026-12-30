# Hệ thống đặt vé xem phim trực tuyến
KTV332 · Nhóm 06 · KTKN3 · Đề tài 78205

[Tải ZIP main](https://github.com/HoangTienDat-171/Hethongdatvephimonline/archive/refs/heads/main.zip) · [Tài liệu KTKN3](docs/) · [Xem PostgreSQL](docs/DATABASE.md)

Giải nén ZIP hoặc dùng Git:

```powershell
git clone https://github.com/HoangTienDat-171/Hethongdatvephimonline.git cinema-booking-system
cd cinema-booking-system
```

## Chạy trên Windows

Cần Docker Desktop chạy Linux containers và Node.js 22 hoặc 24. Mở PowerShell tại thư mục có docker-compose.yml.

```powershell
.\start.ps1
```

Script tạo .env riêng nếu chưa có, chạy npm ci và build trong Docker, khởi động hạ tầng và dịch vụ. Chờ RabbitMQ và MinIO sẵn sàng. Mở http://localhost:8080. Khi sửa mã chạy lại script. Sau khi đã build, dùng `docker compose stop` và `docker compose start` để dừng và mở lại nguyên bộ. Dùng `docker compose ps` và `docker compose logs --tail 30 ticket` khi cần chẩn đoán. Giữ .env cùng các volume, không đưa lên Git.

### Tài khoản demo

Chọn nút đăng nhập nhanh hoặc nhập tên và mật khẩu chung **123**. Chỉ dùng cho bản demo cục bộ. Hai Gateway dùng DEMO_LOGIN=true. API quyết định vai trò từ tên tài khoản.

| Tài khoản | Vai trò |
|---|---|
| khachhang1, khachhang2, khachhang3 | Khách hàng độc lập |
| admin | Quản trị suất chiếu |
| nhanvien | Đồng bộ ghế, tra cứu và soát vé |

Mỗi tab lưu JWT riêng trong sessionStorage (4 giờ). Bấm Đổi tài khoản nếu nhân đôi tab đã đăng nhập. Đăng nhập lại đúng tài khoản để xem đơn cũ. Đổi tài khoản không hủy quyền giữ ghế.

Mưa Đỏ có suất mẫu tại Phòng 02 lúc 19 giờ ngày mai theo giờ Việt Nam. Forrest Gump là phim sắp chiếu, chưa bán vé. Đây là lịch minh họa, không phải lịch phát hành thực tế. Admin tạo suất mới theo giờ Việt Nam, có thể tìm, sửa và xóa suất tự tạo trước khi khách mở đặt.

## Demo ba khách

Mở localhost:8080 trong ba tab riêng, chọn lần lượt khách 1, 2, 3. Chọn Mưa Đỏ cùng ngày, giờ và phòng. Khách 1 giữ A7, hai tab kia theo dõi trạng thái Đang giữ (vàng) sau lần cập nhật sau khoảng 2 giây. Khi khách 1 thanh toán thành công, A7 chuyển Đã bán (xám gạch ngang). Cả hai trạng thái đều khóa nút. Nếu hai người cùng nhấn trước lần cập nhật, PostgreSQL xử lý tranh chấp. Dùng ghế trống khác khi A7 đã bán.

## Trình diễn

1. Chọn A7 và A8, bấm Đặt vé. Hệ thống giữ cả hai ghế trong tối đa 5 phút. Hiện QR thanh toán, quét bằng camera và nhập nội dung RAP06-DEMO-… hoặc chọn Mô phỏng quét QR. Bấm Giả lập thanh toán thành công. Không dùng ứng dụng ngân hàng. Mỗi vé có một mã VE-… riêng. Sao chép mã vé sang Tại quầy rồi soát. Lần thứ hai cùng mã phải bị từ chối, vé ghế còn lại vẫn dùng được.
2. Hai khách mở cùng suất và chọn A8. Một người giữ trước. Người còn lại thấy ghế bị khóa hoặc nhận thông báo xung đột. Chọn Thất bại để trả ghế ngay. Nếu tích Giữ ghế để thử lại trước khi bấm Thất bại, lần thanh toán đó kết thúc nhưng đơn vẫn giữ thời hạn cũ. Có thể Hủy giữ và đặt lại bất cứ lúc nào trước khi chốt.
3. Giữ B1, hiện QR và chọn Chưa có phản hồi. Đơn chuyển sang **chờ đối soát**. Hết 5 phút tính từ lúc giữ hoặc sau khi bấm Mô phỏng hết 5 phút, cho khách khác giữ B1. Từ đơn cũ chọn Mô phỏng tiền về muộn. Đơn cũ chỉ ghi nhận khoản cần xử lý, không cấp vé hoặc lấy lại ghế.

Đây là kịch bản dự kiến. Chưa có số liệu đo tải hoặc kết luận đạt QAS.

## Tổ chức theo KTKN2

| Thư mục trong apps | Nhiệm vụ | PostgreSQL |
|---|---|---|
| api-gateway | Nginx phân tải hai bản NestJS, xác thực JWT và vai trò | Không sở hữu dữ liệu nghiệp vụ |
| movie-showtime-service | Lịch chiếu, quản trị, Redis cache | movie |
| seat-inventory-service | Khóa dòng, giữ và chốt ghế, đồng bộ sơ đồ quầy | seat |
| booking-order-service | BookingDB, trạng thái đơn, phát sự kiện cấp vé | booking |
| payment-service | Mô phỏng phản hồi có chữ ký HMAC-SHA256 và chống lặp theo hold | payment |
| ticket-notification-service | Tiêu thụ sự kiện, lưu QR trên MinIO, kiểm soát lượt dùng | ticket |

PostgreSQL dùng chung một máy chủ với năm database và tài khoản riêng. Mỗi ứng dụng NestJS có main.ts. Dịch vụ ghế tách controllers, services, entities, repositories và consumers. Các dịch vụ nhỏ giữ xử lý trong main.ts. libs/shared/src chỉ chứa constants, dto, events, utils. Giao diện React TypeScript và Tailwind ở web.

## Quy tắc giao dịch

Một đơn gồm một hoặc nhiều ghế cùng suất, chung thời hạn. Mỗi ghế có một vé riêng. SeatDB dùng khóa chính (show,seat) và SELECT FOR UPDATE. Giữ thành công mới tạo đơn. hold là mã duy nhất liên kết các dịch vụ. Lỗi tạo đơn kích hoạt nhả đúng mã giữ. BookingDB lưu chủ đơn, hạn, dữ liệu suất và ghế tại thời điểm đặt, trạng thái và cờ gửi sự kiện. SeatDB quyết định quyền bán.

RabbitMQ chuyển thông điệp hết hạn qua TTL và dead letter, có quét dự phòng. Hạn đối soát không vượt hạn giữ. Khi thanh toán thành công, Seat kiểm tra mã giữ, chủ đơn và giờ PostgreSQL. Booking chuyển CONFIRMED rồi gửi sự kiện tickets. Ticket dùng khóa duy nhất để tránh cấp lặp. Trạng thái LATE_PAYMENT cần xử lý thủ công.

## Phạm vi và việc tiếp theo

Xem [TODO.md](TODO.md). Demo chạy nội bộ qua HTTP loopback, không triển khai công khai. Không dùng thẻ hay tiền thật.

## Tra cứu tại quầy
Đăng nhập nhanvien, chọn đúng suất rồi chọn hàng A–E. Bấm một ghế để lọc riêng, bấm lần nữa để xem cả hàng. Lịch sử hiển thị 10 thao tác mỗi trang, mới nhất trước. Dữ liệu cũ chỉ có trạng thái tại thời điểm nâng cấp. Thao tác chọn ghế trước khi đặt diễn ra cục bộ nên không ghi vào nhật ký.

Lịch demo có Mưa Đỏ, Đào, Phở và Piano, Niu Lai và Tiên Nghịch. Forrest Gump và Dune nằm ở mục sắp chiếu.
