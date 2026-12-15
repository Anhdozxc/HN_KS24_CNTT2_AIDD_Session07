# Báo Cáo Kiểm Tra Baseline Theo Spec Cũ – Ex09

- **Lớp:** HN-KS24-CNTT2
- **Ứng dụng kiểm tra:** Bản sao nguyên trạng từ `ex09/app/` tại `HN-KS24-CNTT2_AIDD_Session07_Ex09/app/` (chưa sửa spec và chưa sửa code).
- **Spec đối chiếu:** `ex09/app/docs/specs/duration-limit.md` (mỗi lịch từ 15 phút đến 2 giờ, áp dụng khi đặt mới và khi đổi giờ).
- **Dữ liệu kiểm thử:** Khởi tạo mới tệp `server/data.db` trên bản sao độc lập (không tác động thư mục nguồn `ex09/app/`), tạo các lịch thử trên ngày độc lập `2026-12-20` đến `2026-12-25` để giữ nguyên dữ liệu seed ban đầu (`id` 1–3).
- **Bằng chứng log gốc:** `evidence/baseline-api-check.txt`.

## 1. Bảng kết quả kiểm tra thực tế

| STT | Tiêu chí | Thao tác | Mong đợi | Thực tế | Đạt/Không đạt | Evidence |
|---|---|---|---|---|---|---|
| 1 | Tiêu chí 1a – Đặt mới đúng trần 2 giờ | `POST /api/bookings` Phòng Sen (`roomId=1`), `2026-12-20`, `09:00–11:00` (120 phút) | Chấp nhận, HTTP `201`, lưu lịch thành công | HTTP `201`, `{"ok":true}` | **Đạt** | `evidence/baseline-api-check.txt` (`[TC1a]`) |
| 2 | Tiêu chí 1b – Đặt mới vượt 2 giờ (2 giờ 1 phút) | `POST /api/bookings` Phòng Sen (`roomId=1`), `2026-12-21`, `09:00–11:01` (121 phút) | Từ chối, HTTP `400`, không lưu lịch, báo rõ giới hạn | HTTP `400`, `{"error":"Mỗi lịch dài tối đa 2 giờ"}` | **Đạt** | `evidence/baseline-api-check.txt` (`[TC1b]`) |
| 3 | Tiêu chí 2a – Đặt mới đúng sàn 15 phút | `POST /api/bookings` Phòng Sen (`roomId=1`), `2026-12-22`, `09:00–09:15` (15 phút) | Chấp nhận, HTTP `201`, lưu lịch thành công | HTTP `201`, `{"ok":true}` | **Đạt** | `evidence/baseline-api-check.txt` (`[TC2a]`) |
| 4 | Tiêu chí 2b – Đặt mới dưới 15 phút (14 phút) | `POST /api/bookings` Phòng Sen (`roomId=1`), `2026-12-23`, `09:00–09:14` (14 phút) | Từ chối, HTTP `400`, không lưu lịch, báo rõ giới hạn | HTTP `400`, `{"error":"Mỗi lịch cần dài ít nhất 15 phút"}` | **Đạt** | `evidence/baseline-api-check.txt` (`[TC2b]`) |
| 5 | Tiêu chí 3 – Đổi giờ vượt giới hạn 2 giờ (4 giờ) | Tạo lịch thử `id=6` (`2026-12-24`, `09:00–10:00`, Phòng Sen), sau đó gửi `PATCH /api/bookings/6/reschedule` sang `08:00–12:00` (240 phút) | Từ chối (HTTP `400`), lịch cũ `id=6` còn nguyên (`cancelled_at=null`, `09:00–10:00`), không tạo lịch mới | **HTTP `200`**, hệ thống chấp nhận đổi sang `08:00–12:00`; lịch cũ `id=6` bị đánh dấu hủy (`cancelled_at="2026-12-15T03:50:50.717Z"`), tạo lịch mới `id=7` dài 4 giờ | **Không đạt** | `evidence/baseline-api-check.txt` (`[TC3]`) |
| 6 | Kiểm tra mở rộng – Đổi giờ dưới 15 phút (10 phút) | Tạo lịch thử `id=8` (`2026-12-25`, `09:00–10:00`, Phòng Sen), sau đó gửi `PATCH /api/bookings/8/reschedule` sang `09:00–09:10` (10 phút) | Từ chối (HTTP `400`), lịch cũ `id=8` còn nguyên | **HTTP `200`**, lịch cũ `id=8` bị hủy (`cancelled_at="2026-12-15T03:50:50.790Z"`), tạo lịch mới `id=9` dài 10 phút | **Không đạt** | `evidence/baseline-api-check.txt` (`[TC3-EXTRA]`) |

## 2. Phân tích nguyên nhân gốc lỗi baseline

- Đọc trực tiếp `app/server/index.js` cho thấy:
  - Luồng `POST /api/bookings` (dòng 47–48) có gọi `checkDuration(startTime, endTime)`.
  - Luồng `PATCH /api/bookings/:id/reschedule` (dòng 69–115) **hoàn toàn không gọi `checkDuration()`** mà chỉ kiểm tra `endTime <= startTime` và trùng giờ.
- Hậu quả: Người dùng có thể lách hoàn toàn giới hạn thời lượng (cả trần tối đa lẫn sàn 15 phút) bằng cách đặt một lịch ngắn rồi bấm **Đổi giờ**; nghiêm trọng hơn, lịch cũ hợp lệ bị đánh dấu hủy và thay bằng lịch sai quy định.
- Đây là lỗi thực tế đã tồn tại sẵn trong ứng dụng nền cần được khắc phục đồng thời khi cập nhật quy tắc thời lượng theo từng phòng.
