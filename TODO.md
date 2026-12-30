# Bàn giao KTKN3

- Hải: chuẩn hóa phim, phòng, cụm rạp thành bảng riêng và ràng buộc khoảng giờ. Cập nhật Logical View, QAS-03.
- Giang: hoàn thiện đồng bộ POS, đối chiếu thời gian máy chủ và xử lý nhiều ghế cùng đơn. Bổ sung khóa Redis theo thiết kế, PostgreSQL vẫn là nơi kiểm tra cuối. Cập nhật Development View.
- Bình: tách sandbox SH-04 khỏi Payment, bổ sung retry và đối soát khi đứt kết nối giữa các bước. Rà lại trường hợp đã chốt ghế nhưng mất phản hồi. Vẽ Sequence Diagram. Chưa hoàn tiền tự động.
- Đạt: hoàn thiện PDF và thông báo, TLS, refresh token, OpenTelemetry, Loki, Prometheus và Grafana. Hiện có log JSON, Trace ID, /health và /metrics ở từng tiến trình. Hoàn thiện Deployment View.
- Cả nhóm: bổ sung minh chứng thực tế cho từng luồng. QAS-01 dự kiến 100 yêu cầu cùng ghế trên nền 300 người dùng, kỳ vọng 1 thành công. QAS-02 gồm quá hạn, mất kết nối, chữ ký sai và gián đoạn dịch vụ. QAS-03 thêm rạp không sửa code. Dùng k6 hoặc JMeter khi thực hiện đánh giá. Không ghi mục tiêu thành kết quả.
- Quy trình: tạo nhánh từ main, commit theo nghiệp vụ, mở pull request, xem GitHub Actions và nhờ thành viên khác review trước khi merge.
