# Báo Cáo Kiểm Thử (Test Report) – Ex09

- **Lớp:** HN-KS24-CNTT2
- **Phạm vi:** Kiểm thử toàn bộ thay đổi giới hạn thời lượng theo phòng (`Phòng Mai` 15 phút – 4 giờ; `Phòng Sen` & `Phòng Trúc` 15 phút – 2 giờ), khắc phục lỗi baseline luồng đổi giờ, kiểm thử hai kịch bản bắt buộc trên ứng dụng chạy thật, hồi quy và build.

## 1. Tiến trình TDD (RED -> GREEN)

| Giai đoạn | Lệnh chạy | Tổng số test | Pass | Fail | Bằng chứng |
|---|---|---:|---:|---:|---|
| Trước khi sửa code (RED) | `node --test tests/duration-limit.test.mjs` | 14 | 8 | 6 | `evidence/tdd-red.txt` |
| Sau khi sửa code (GREEN) | `node --test tests/duration-limit.test.mjs` | 14 | 14 | 0 | `evidence/tdd-green.txt` |

**6 ca thất bại ở bước RED trước khi sửa code (xác nhận bộ test bắt đúng lỗi và yêu cầu mới):**
1. Unit test `checkDuration` Phòng Mai 4 giờ (`240` phút) bị trả `'Mỗi lịch dài tối đa 2 giờ'`.
2. `POST /api/bookings` Phòng Mai 4 giờ trả `400` thay vì `201`.
3. `POST /api/bookings` Phòng Mai 4 giờ 1 phút trả thông báo `'2 giờ'` thay vì `'4 giờ'`.
4. `PATCH /api/bookings/1/reschedule` Phòng Sen 2 giờ 1 phút trả `200` thay vì `400` và hủy lịch cũ.
5. `PATCH /reschedule` Phòng Mai 4 giờ 1 phút và Phòng Trúc 14 phút trả `200` thay vì `400`.
6. `PATCH /reschedule` lịch cũ 3 giờ trên Phòng Sen sang 2 giờ 1 phút trả `200` thay vì `400`.

## 2. Kết quả kiểm thử trực tiếp 2 trường hợp bắt buộc của đề bài (UI + API + DB)

Chạy ứng dụng thật (`npm run server` tại `5191` và `npm run dev` tại `5190`) trên cơ sở dữ liệu khởi tạo sạch và thao tác trực tiếp qua trình duyệt:

| STT | Phòng | Thao tác | Thời lượng | Mong đợi | Thực tế (UI + API + DB) | Kết quả | Evidence |
|---|---|---|---|---|---|---|---|
| 1 | Phòng Mai | Đặt mới (`2026-12-20`, `08:00–12:00`, `"Đào tạo sản phẩm 4 giờ"`) | 4 giờ (240 phút) | Thành công | Giao diện hiện `"Đã đặt phòng"`; bảng `bookings` ghi nhận bản ghi mới `id=4`, `room_id=3`, `date='2026-12-20'`, `start_time='08:00'`, `end_time='12:00'`, `cancelled_at=null`; hiển thị đầy đủ trên màn `"Lịch của tôi"`. | **PASS** | `evidence/ui-phong-mai-4h-success.png`, `evidence/mandatory-cases-db-verify.txt` |
| 2 | Phòng Sen | Đổi giờ lịch `id=1` (`"Họp nhóm tuần"`, `2026-12-14`, `09:00–10:00`) sang `09:00–11:01` | 2 giờ 1 phút (121 phút) | Từ chối, lịch cũ còn nguyên | Máy chủ trả HTTP `400`; giao diện hiển thị lỗi đỏ `"Phòng Sen chỉ cho đặt tối đa 2 giờ"`. Kiểm tra DB trước và sau thao tác: bản ghi `id=1` giữ nguyên `room_id=1`, `date='2026-12-14'`, `start_time='09:00'`, `end_time='10:00'`, `cancelled_at=null`, không phát sinh dòng mới (`tổng số bản ghi vẫn = 4`). | **PASS** | `evidence/ui-phong-sen-2h01m-rejected.png`, `evidence/mandatory-cases-db-verify.txt` |

## 3. Chi tiết toàn bộ 14 ca kiểm thử tự động & hồi quy

| STT | Nhóm | Mô tả ca kiểm thử | Kết quả |
|---|---|---|---|
| 1 | Unit | `checkDuration` Phòng Mai: nhận 15p & 240p; từ chối 14p & 241p | PASS |
| 2 | Unit | `checkDuration` Phòng Sen: nhận 15p & 120p; từ chối 14p & 121p | PASS |
| 3 | Unit | `checkDuration` Phòng Trúc: nhận 120p; từ chối 121p & 14p | PASS |
| 4 | API POST | Phòng Mai đặt mới 4 giờ (`08:00–12:00`) -> HTTP `201` | PASS |
| 5 | API POST | Phòng Mai đặt mới 4 giờ 1 phút (`08:00–12:01`) -> HTTP `400`, báo rõ `4 giờ`, không lưu DB | PASS |
| 6 | API POST | Phòng Sen đặt mới 2 giờ (`09:00–11:00`) -> HTTP `201` | PASS |
| 7 | API POST | Phòng Sen đặt mới 2 giờ 1 phút (`09:00–11:01`) -> HTTP `400`, báo rõ `2 giờ`, không lưu DB | PASS |
| 8 | API POST | Phòng Trúc đặt mới 2 giờ (`201`) và 2 giờ 1 phút (`400`, báo rõ `2 giờ`) | PASS |
| 9 | API POST | Giới hạn tối thiểu 15 phút: đặt 15 phút (`201`), đặt 14 phút (`400`, báo rõ `15 phút`) | PASS |
| 10 | API PATCH | Đổi giờ hợp lệ: Phòng Mai đổi sang 4 giờ (`200`), bản ghi cũ có `cancelled_at`, tạo bản ghi mới | PASS |
| 11 | API PATCH | Phòng Sen đổi giờ 2 giờ 1 phút (`400`, báo rõ `2 giờ`), bản ghi cũ giữ nguyên tuyệt đối | PASS |
| 12 | API PATCH | Phòng Mai đổi giờ 4 giờ 1 phút & Phòng Trúc đổi giờ 14 phút (`400`), bản ghi cũ giữ nguyên | PASS |
| 13 | Bảo toàn lịch cũ | Lịch cũ 3 giờ trên Phòng Sen tồn tại sẵn trong DB vẫn hoạt động; đổi giờ sai bị chặn và không hủy lịch cũ | PASS |
| 14 | Regression | Trùng giờ trả `409`; hủy lịch ghi `cancelled_at` và nhường chỗ cho lịch mới | PASS |

## 4. Kết quả build sản phẩm

- Lệnh: `npm run build` tại `HN-KS24-CNTT2_AIDD_Session07_Ex09/app/`
- Kết quả: **PASS** (exit code `0`, `vite v7.1.5`, 31 modules transformed, hoàn tất trong `1.37s`).
- Bằng chứng: `evidence/build-output.txt`.
