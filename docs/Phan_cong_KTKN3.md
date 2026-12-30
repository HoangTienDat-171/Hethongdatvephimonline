# Phân công KTKN3 – Nhóm 06

## Nguyễn Văn Hải · Slide 1–5

Tiêu chí 1, 6 · Chung 3

Logical View

Phạm vi và trách nhiệm của 5 dịch vụ

Báo cáo – Nêu mục đích, phạm vi, bốn bên liên quan, giả định, ràng buộc và thuật ngữ. Giải thích vì sao tách dịch vụ phim khỏi dịch vụ ghế.

Đối chiếu – Lập bảng chức năng quản trị phim, phòng và suất. Ghi rõ bản demo quản lý phim, phòng qua thông tin suất. Mô tả điều kiện sửa, xóa và cách tìm kiếm.

Minh chứng – Chụp lúc tạo suất hợp lệ và khi trùng phòng, giờ bắt đầu. Ghép slide từ nội dung đã thống nhất.

## Nguyễn Thị Giang · Slide 6–8

Tiêu chí 4, 7 · Chung 3, 5

Development View

Scenario View

Báo cáo – Đối chiếu cây thư mục với KTKN2. Mô tả luồng khách chọn nhiều ghế và nhân viên xem sơ đồ tại quầy.

Đối chiếu – Chụp cây thư mục hiện có, chú thích nhiệm vụ từng lớp. Mô tả cách giữ nhiều ghế, khóa dòng và nhả ghế theo mã giữ. Phân biệt màu ghế trên giao diện.

Minh chứng – Chụp ba tài khoản cùng xem A7. Ghi kết quả tranh ghế và hủy giữ để khách khác đặt lại.

## Hà Thị Mỹ Bình · Slide 9–12

Tiêu chí 2, 8 · Chung 3, 5

Process View

Sequence Diagram

Báo cáo – Cập nhật FR, NFR và ba QAS. Vẽ trình tự giữ ghế trước khi tạo đơn, xác nhận thanh toán và xử lý khi quá hạn.

Đối chiếu – Lập bảng trạng thái đơn, thời hạn và hướng xử lý khi lỗi. Mô tả thử lại, chờ đối soát và tiền về muộn. Trình bày cách từ chối dữ liệu đầu vào sai.

Minh chứng – Lưu trạng thái đơn khi thanh toán hợp lệ và khi hết hạn. Đối chiếu mã đơn với mã giữ.

## Hoàng Tiến Đạt · Slide 13–15 và demo

Tiêu chí 9, 10 · Chung 3, 5

Physical / Deployment View

Mô hình dữ liệu

Báo cáo – Vẽ triển khai Docker và quan hệ dữ liệu giữa năm PostgreSQL database. Nêu rõ dịch vụ sở hữu từng bảng.

Hướng dẫn – Viết các bước mở demo, tài khoản mẫu, cách kiểm tra vé và tra cứu theo hàng A–E. Ghi rõ các phần mới ở mức thiết kế.

Minh chứng – Lưu ảnh container, vé QR, lần soát hợp lệ và lần quét lặp. Ghép báo cáo từ phần đã hoàn chỉnh, điều phối demo.

2. QUY ƯỚC PHỐI HỢP GIỮA BỐN THÀNH VIÊN

Phân bổ khối lượng dự kiến

Mỗi người khoảng 25%, gồm phần viết, sơ đồ và hai tình huống minh họa. Tiêu chí 3 do cả nhóm rà soát sơ đồ. Tiêu chí 5 dùng chung một kịch bản từ chọn suất tới soát vé. Mỗi người ghi lại phần mình trình bày. Cả nhóm sử dụng bản demo hiện có.

Tên gọi trên mọi sơ đồ

API Gateway đứng trước năm dịch vụ nghiệp vụ. Dùng đúng các tên Movie & Showtime Service, Seat & Inventory Service, Booking & Order Service, Payment Service và Ticket & Notification Service. Giữ mã SH-01 đến SH-04, FR-01 đến FR-08, NFR-01 đến NFR-06, QAS-01 đến QAS-03, C-01 đến C-07 và A-01 đến A-06.

Dữ liệu bàn giao giữa các phần

Cả nhóm chọn cùng một suất Mưa Đỏ. Ghi mã suất, danh sách ghế và mã đơn vào phiếu minh chứng. Dùng chung mã đơn khi đối chiếu ảnh giữ ghế, thanh toán và lịch sử tại quầy. Nếu ghế mẫu đã bán, thống nhất ghế thay thế trước khi chụp.

Trạng thái và thời hạn

Ghế chuyển từ trống sang đang giữ rồi đã đặt. “Đang chọn” chỉ hiện trên máy khách. “Chờ đối soát” là trạng thái đơn. Bản demo chọn 5 phút trong khung 5–10 phút. Thử lại không gia hạn. Mặc định thất bại sẽ nhả ghế. Nếu chọn giữ để thử lại, chỉ lần thanh toán kết thúc. Hết hạn chưa chốt thì hủy đơn.

Số liệu dùng khi báo cáo

Quy mô thiết kế gồm 10 cụm rạp, 100 phòng và 5.000–10.000 giao dịch/ngày. Mục tiêu tối thiểu 95% yêu cầu từng loại đạt ngưỡng tra cứu dưới 1 giây, giữ dưới 2 giây, cấp vé dưới 5 giây. Nhả ghế trong tối đa 1 phút, không bán trùng, độ sẵn sàng tối thiểu 99,5% theo tháng. Chỉ ghi kết quả đạt khi có dữ liệu đo.

Trình tự ghép bài

Trước khi ghép, Hải và Giang kiểm tra chéo sơ đồ với mã nguồn. Bình và Đạt đối chiếu trạng thái đơn, thanh toán và vé. Mỗi người gửi phần Word, tệp .drawio, ảnh xuất, hai minh chứng ghi rõ thao tác, kỳ vọng, kết quả thực tế. Đạt ghép bản cuối. Cả nhóm tập một lượt theo mục 5.

2.1. TỪ KTKN1 VÀ KTKN2 ĐẾN BÁO CÁO HOÀN CHỈNH

Đề xuất dùng một bản Word chung. Mỗi lần nộp, xuất bản riêng theo mốc. Giữ nguyên bản đã nộp để dễ đối chiếu khi giảng viên góp ý.

Chương 1. Giới thiệu và phạm vi • Kế thừa KTKN1 • Hải

Giữ bối cảnh, mục tiêu, các bên liên quan, giả định, ràng buộc và thuật ngữ. Thêm bảng phân biệt chức năng đã có trên web, chức năng mô phỏng và nội dung dự kiến. Đáp ứng tiêu chí 1.

Chương 2. Yêu cầu và kịch bản chất lượng • Cập nhật KTKN1 • Bình

Giữ mã FR, NFR và sáu thành phần của mỗi QAS. Cập nhật một đơn nhiều ghế, thời hạn 5 phút và cách xử lý thanh toán lỗi. Nối từng yêu cầu với kịch bản demo, minh chứng và kết quả nếu đã đo. Đáp ứng tiêu chí 2.

Chương 3. Lựa chọn và mô hình kiến trúc • Kế thừa KTKN2 • Cả nhóm

Giữ so sánh phương án, lý do chọn Microservices, đánh đổi và mô hình 4+1. Mỗi người rà phần sơ đồ của mình theo trang 1. Ghi chú khác biệt giữa thiết kế và triển khai, nhất là cổng thanh toán, giám sát và đồng bộ quầy. Đáp ứng tiêu chí 3.

Chương 4. Tổ chức hệ thống và dữ liệu • Bổ sung KTKN3 • Giang và Đạt

Giang chú thích cây thư mục, các lớp xử lý và luồng gọi dịch vụ. Đạt vẽ sơ đồ dữ liệu, giải thích quan hệ một đơn với nhiều ghế, mỗi ghế đã chốt có một vé. Phân biệt liên kết qua mã nghiệp vụ với khóa ngoại trong từng cơ sở dữ liệu. Đáp ứng tiêu chí 4 và 9.

Chương 5. Minh họa nghiệp vụ và xử lý lỗi • Bổ sung KTKN3 • Cả nhóm

Dùng hai minh chứng của mỗi người ở trang 1. Mỗi ca ghi người dùng, dữ liệu vào, thao tác, kỳ vọng, kết quả quan sát và ảnh. Bao gồm quản trị, đặt vé, chống trùng, lỗi nhập liệu, hết hạn, thanh toán và soát vé. Đáp ứng tiêu chí 5–8.

Chương 6. Triển khai, đánh giá và kết luận • Đạt tổng hợp

KTKN3 cần hướng dẫn mở hệ thống, dữ liệu mẫu, tài khoản và các bước trình diễn theo tiêu chí 10. Đến cuối kỳ, cập nhật kết quả kiểm thử thực tế, giới hạn, đóng góp cá nhân và phản hồi của giảng viên. Thêm tài liệu tham khảo và phụ lục minh chứng.

Gói nộp đề xuất

Nộp bản tài liệu kiến trúc KTKN3 có đủ ngữ cảnh cùng chương trình demo và hướng dẫn chạy. Giữ slide và lời thoại làm tài liệu trình bày. Xác nhận quy cách tệp theo thông báo của thầy trước khi nộp.
