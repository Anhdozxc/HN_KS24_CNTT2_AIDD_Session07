# Plan: Giới hạn thời lượng theo phòng – Ex09

- **Lớp:** HN-KS24-CNTT2
- **Cơ sở lập kế hoạch:** Spec mới `docs/specs/duration-limit.md`, quyết định thay đổi `docs/change-decisions.md` và báo cáo lỗi baseline `docs/baseline-verification.md`.
- **Nguyên tắc:** Lập kế hoạch đầy đủ và viết test trước khi sửa mã nguồn. Không sửa lan sang các chức năng không liên quan.

## 1. Các tệp dự kiến thay đổi và bổ sung

| Tệp | Loại | Mục đích thay đổi |
|---|---|---|
| `app/server/duration.js` | Sửa | Bổ sung cấu hình giới hạn tối đa theo tên phòng (`Phòng Mai`: 240 phút; `Phòng Sen`, `Phòng Trúc` và mặc định: 120 phút), hàm `getMaxDurationMinutes(roomName)`, cập nhật `checkDuration(startTime, endTime, roomName)` kèm kiểm tra định dạng giờ hợp lệ và thông báo lỗi rõ theo phòng. |
| `app/server/index.js` | Sửa | (1) Tra cứu phòng từ bảng `rooms` theo `roomId` trong `POST /api/bookings` và truyền `room.name` vào `checkDuration`; (2) Bổ sung kiểm tra `checkDuration(startTime, endTime, roomName)` vào `PATCH /api/bookings/:id/reschedule` **trước** khi kiểm tra trùng giờ và trước khi `BEGIN` transaction. |
| `tests/duration-limit.test.mjs` | Thêm mới | Bộ kiểm thử tự động (`node --test`) chạy trực tiếp trên server thật (`node server/index.js`) bao phủ toàn bộ unit test `duration.js` và API/DB integration test cho tất cả tiêu chí nghiệm thu của spec mới (viết trước khi sửa code để ghi nhận trạng thái RED, giữ nguyên bộ test sau khi sửa code để xác minh GREEN). |

> **Frontend (`app/src/*`):** Không sửa vì `BookingForm.jsx` và `MyBookings.jsx` đã hiển thị trực tiếp thông báo lỗi `result.error` do máy chủ trả về, và không cần thêm màn hình hay tính năng ngoài phạm vi.

## 2. Thiết kế hỗ trợ thời lượng riêng từng phòng

- Trong `app/server/duration.js`:
  - `MIN_MINUTES = 15`
  - `DEFAULT_MAX_MINUTES = 120`
  - `ROOM_MAX_MINUTES = Object.freeze({'Phòng Sen': 120, 'Phòng Trúc': 120, 'Phòng Mai': 240})`
  - `getMaxDurationMinutes(roomName)`: trả về giới hạn phút của phòng (mặc định `DEFAULT_MAX_MINUTES` nếu không có cấu hình riêng).
  - `checkDuration(startTime, endTime, roomName)`:
    - Kiểm tra định dạng `HH:MM` hợp lệ (`00`–`23`, `00`–`59`) và `end > start`.
    - Nếu `< 15` phút: trả `'Mỗi lịch cần dài ít nhất 15 phút'`.
    - Nếu `> maxMinutes`: tính `maxHours = maxMinutes / 60`, trả `${roomName ? `${roomName} chỉ cho đặt` : 'Mỗi lịch dài'} tối đa ${maxHours} giờ`.
- Không hardcode kết quả cho từng test case; toàn bộ quyết định dựa trên dữ liệu phòng lấy từ bảng `rooms`.

## 3. Validation tại backend cho đặt mới và đổi giờ

1. **`POST /api/bookings`:**
   - Parse JSON, kiểm tra đủ trường bắt buộc và `endTime > startTime`.
   - Chuẩn hóa `numericRoomId = Number(roomId)` và truy vấn `SELECT id, name FROM rooms WHERE id = ?`. Nếu không tồn tại -> trả `400 {error: 'Phòng không tồn tại'}`.
   - Gọi `checkDuration(startTime, endTime, room.name)`. Nếu có lỗi -> trả `400 {error: durationError}` ngay lập tức, không ghi DB.
   - Kiểm tra trùng lịch (`cancelled_at IS NULL`) -> nếu trùng trả `409`.
   - Ghi booking mới -> trả `201 {ok: true}`.
2. **`PATCH /api/bookings/:id/reschedule` (khắc phục lỗi baseline TC3 & TC3-EXTRA):**
   - Parse JSON, kiểm tra `startTime`, `endTime`, `endTime > startTime`.
   - Truy vấn lịch hiện tại kèm tên phòng:
     `SELECT b.id, b.room_id, r.name AS room_name, b.owner, b.title, b.date FROM bookings b JOIN rooms r ON r.id = b.room_id WHERE b.id = ? AND b.cancelled_at IS NULL`.
   - Nếu không tìm thấy -> trả `404`.
   - **Gọi `checkDuration(startTime, endTime, existing.room_name)` TRƯỚC khi kiểm tra trùng giờ và TRƯỚC khi mở giao dịch `BEGIN`**.
   - Nếu có lỗi -> trả `400 {error: durationError}` ngay lập tức -> lịch cũ hoàn toàn không bị đụng vào (`cancelled_at` vẫn `NULL`, ID và giờ cũ giữ nguyên, không tạo dòng mới).
   - Nếu đạt -> kiểm tra trùng lịch (loại trừ `id != existing.id`), sau đó chạy transaction hủy dòng cũ và thêm dòng mới.

## 4. Cách giữ nguyên dữ liệu booking cũ

- Không thêm bất kỳ câu lệnh `UPDATE` hay `DELETE` hàng loạt nào trong `db.js` hoặc khi khởi động server.
- Các bản ghi booking đã có sẵn trong cơ sở dữ liệu (kể cả dài hơn giới hạn hoặc đặt từ trước) vẫn được truy vấn bình thường qua `GET /api/bookings` và giữ nguyên trạng thái.
- Khi người dùng gửi `PATCH /reschedule` không hợp lệ lên lịch cũ, request bị chặn trước transaction nên lịch cũ được bảo toàn 100%.

## 5. Khắc phục từng lỗi baseline

| Lỗi baseline đã ghi nhận | Nguyên nhân | Cách khắc phục trong plan |
|---|---|---|
| TC3: `PATCH /reschedule` đổi lịch Phòng Sen sang `08:00–12:00` (4h) trả về `200`, hủy lịch cũ và tạo lịch 4h | `PATCH /reschedule` không gọi `checkDuration()` | Gọi `checkDuration(startTime, endTime, existing.room_name)` trước transaction; trả `400` và không đụng dữ liệu cũ. |
| TC3-EXTRA: `PATCH /reschedule` đổi lịch sang `09:00–09:10` (10 phút) trả về `200`, hủy lịch cũ | `PATCH /reschedule` không kiểm tra thời lượng tối thiểu 15 phút | Cùng bước gọi `checkDuration()` chặn mọi thời lượng `< 15` phút và trả `400`, giữ nguyên lịch cũ. |

## 6. Kế hoạch kiểm thử (Test Plan)

1. **Test trước khi sửa code (RED):** Viết `tests/duration-limit.test.mjs` bằng `node:test`, chạy ngay trên code gốc và lưu log FAIL thực tế tại `evidence/tdd-red.txt`.
2. **Các nhóm ca kiểm thử bắt buộc trong `tests/duration-limit.test.mjs`:**
   - Unit test `checkDuration` cho Phòng Mai (14m, 15m, 240m, 241m), Phòng Sen (14m, 15m, 120m, 121m), Phòng Trúc (120m, 121m).
   - Integration test `POST /api/bookings`: Phòng Mai 4h (PASS), Phòng Mai 4h01m (400), Phòng Sen 2h (PASS), Phòng Sen 2h01m (400), Phòng Trúc 2h (PASS), Phòng Trúc 2h01m (400), mọi phòng 15m (PASS) và 14m (400).
   - Integration test `PATCH /reschedule`: đổi giờ hợp lệ (Phòng Mai -> 4h, Phòng Sen -> 2h); đổi giờ vượt hạn (Phòng Sen -> 2h01m, Phòng Trúc -> 2h01m, Phòng Mai -> 4h01m); đổi giờ quá ngắn (14m); kiểm tra trực tiếp bảng `bookings` trong SQLite rằng ID, ngày giờ, `cancelled_at = null` của lịch cũ không thay đổi và tổng số dòng không tăng.
   - Integration test bảo toàn lịch cũ: chèn trực tiếp một lịch cũ 3 giờ trên Phòng Sen vào DB trước khi khởi chạy, xác minh `GET /api/bookings` vẫn trả nguyên lịch đó, và `PATCH /reschedule` sang 2h01m bị từ chối đồng thời giữ nguyên lịch cũ 3 giờ.
   - Regression test: kiểm tra trùng giờ (`409`), hủy lịch (`PATCH /cancel`), lịch đã hủy không hiện và không giữ chỗ.
3. **Kiểm thử thủ công/trực tiếp hai kịch bản bắt buộc trong đề bài + UI + Build:**
   - Chạy server thật (`npm run server`) và frontend (`npm run dev`), kiểm tra trực tiếp trên API và trình duyệt hai trường hợp bắt buộc:
     - Phòng Mai đặt mới 4 giờ -> Thành công.
     - Phòng Sen đổi giờ 2 giờ 1 phút -> Từ chối, lịch cũ còn nguyên.
   - Chụp ảnh bằng chứng giao diện thật và chạy `npm run build` xác nhận build sạch.

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)
Toàn bộ 8 tiêu chí nghiệm thu trong `docs/specs/duration-limit.md` đều PASS, toàn bộ test tự động PASS, regression PASS, hai ca kiểm thử trực tiếp trên API/UI PASS với bằng chứng thật và `npm run build` thoát mã 0.
