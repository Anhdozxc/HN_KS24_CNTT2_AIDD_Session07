# Kế hoạch triển khai (Implementation Plan) — Tính năng "Đặt lại" lịch

- **Đặc tả nguồn**: `docs/specs/reschedule-booking.md` (`SPEC-REBOOK-01`)
- **Kết quả rà soát đặc tả**: `docs/spec-review.md` (Đã phê duyệt)
- **Nguyên tắc**: Không chỉnh sửa mã nguồn ứng dụng ở bước lập kế hoạch; viết test tự động (Bước E — TDD RED) trước khi viết mã triển khai (Bước F).

---

## 1. Phạm vi tệp thay đổi

| Tệp | Hành động | Mục đích |
|---|---|---|
| `tests/reschedule-booking.test.mjs` | Tạo mới (Bước E) | Bộ test tích hợp `node:test` bao phủ đầy đủ AC-01 đến AC-08 và hồi quy Đổi giờ / Hủy lịch. |
| `starter-booking-app/server/index.js` | Chỉnh sửa (Bước F) | Thêm helper kiểm tra ngày (`getTodayIsoDate`, `isValidIsoDate`) và endpoint `PATCH /api/bookings/:id/rebook` dùng transaction SQLite. |
| `starter-booking-app/src/MyBookings.jsx` | Chỉnh sửa (Bước F) | Bổ sung nút **Đặt lại**, form chọn ngày nội tuyến trong thẻ lịch, kiểm tra sớm ở client, cập nhật & sắp xếp danh sách sau khi đặt lại thành công. |
| `starter-booking-app/src/styles.css` | Chỉnh sửa nhỏ (Bước F) | Bổ sung kiểu `.booking-rebook-summary` và `.success-text` phù hợp thiết kế hiện có. |

**Các tệp giữ nguyên không đụng chạm**:
- `starter-booking-app/server/db.js` (không đổi lược đồ bảng `rooms`, `bookings` và dữ liệu mẫu)
- `starter-booking-app/server/show-bookings.js`
- `starter-booking-app/src/main.jsx`, `Rooms.jsx`, `BookingForm.jsx`, `package.json`, `vite.config.js`

---

## 2. Thiết kế Backend (`starter-booking-app/server/index.js`)

### 2.1. Hàm tiện ích kiểm tra ngày
- `getTodayIsoDate()`:
  - Lấy ngày địa phương máy chủ từ `new Date()` bằng `getFullYear()`, `getMonth() + 1`, `getDate()`.
  - Định dạng `YYYY-MM-DD` (pad 2 chữ số cho tháng và ngày).
- `isValidIsoDate(value)`:
  - Kiểm tra `typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)`.
  - Tách `[year, month, day] = value.split('-').map(Number)`.
  - Tạo `const parsed = new Date(year, month - 1, day)`.
  - Trả về `parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day` (chặn được `2026-02-30`, `2026-02-29`, `2026-04-31`, `2026-13-01`, `2026-00-10`, đồng thời chấp nhận năm nhuận hợp lệ như `2028-02-29`).

### 2.2. Thiết kế Endpoint `PATCH /api/bookings/:id/rebook`
- **Khớp đường dẫn**: `/^\/api\/bookings\/(\d+)\/rebook$/` với `request.method === 'PATCH'`.
- **Trình tự xử lý fail-fast + Transaction SQLite**:
  1. Đọc JSON body qua `readJson(request)`. Nếu lỗi cú pháp hoặc `!body || typeof body !== 'object' || Array.isArray(body)` -> trả `400 { error: 'Thông tin chưa hợp lệ' }`.
  2. Chỉ đọc `const {date} = body;` (bỏ qua mọi trường thừa). Kiểm tra `!isValidIsoDate(date)` -> trả `400 { error: 'Ngày đặt lại không hợp lệ' }`.
  3. Kiểm tra `date < getTodayIsoDate()` -> trả `400 { error: 'Không thể đặt lại sang ngày đã qua' }`.
  4. Mở transaction SQLite `BEGIN IMMEDIATE` (có cờ `inTransaction = true` và `try / catch` để luôn `ROLLBACK` nếu phát sinh ngoại lệ):
     - Truy vấn lịch gốc:
       ```sql
       SELECT id, room_id, owner, title, date, start_time, end_time, cancelled_at
       FROM bookings
       WHERE id = ?
       ```
     - Nếu không có bản ghi -> `ROLLBACK`, trả `404 { error: 'Không tìm thấy lịch đặt phòng' }`.
     - Nếu `existing.cancelled_at !== null` -> `ROLLBACK`, trả `409 { error: 'Không thể đặt lại lịch đã bị hủy' }`.
     - Nếu `date === existing.date` -> `ROLLBACK`, trả `400 { error: 'Vui lòng chọn ngày khác với ngày hiện tại của lịch' }`.
     - Kiểm tra trùng giờ trên cùng phòng và ngày mới:
       ```sql
       SELECT id
       FROM bookings
       WHERE room_id = ?
         AND date = ?
         AND cancelled_at IS NULL
         AND id != ?
         AND start_time < ?
         AND end_time > ?
       ```
       với tham số `(existing.room_id, date, id, existing.end_time, existing.start_time)`.
       Nếu tìm thấy -> `ROLLBACK`, trả `409 { error: 'Phòng đã có người đặt trong giờ này' }`.
     - Hủy mềm dòng cũ:
       ```sql
       UPDATE bookings SET cancelled_at = ? WHERE id = ? AND cancelled_at IS NULL
       ```
       Nếu `updated.changes === 0` -> `ROLLBACK`, trả `409 { error: 'Không thể đặt lại lịch đã bị hủy' }`.
     - Thêm dòng mới giữ nguyên `room_id`, `owner`, `title`, `start_time`, `end_time`:
       ```sql
       INSERT INTO bookings (room_id, owner, title, date, start_time, end_time)
       VALUES (?, ?, ?, ?, ?, ?)
       ```
       Lưu `newId = Number(inserted.lastInsertRowid)`.
     - Kết thúc transaction bằng `COMMIT`.
  5. Truy vấn bản ghi mới bằng `${BOOKING_SELECT} WHERE b.id = ?` và trả `200`:
     ```json
     {
       "ok": true,
       "booking": {
         "id": 4,
         "roomId": 1,
         "roomName": "Phòng Sen",
         "owner": "Nam",
         "title": "Họp nhóm tuần",
         "date": "2026-12-16",
         "startTime": "09:00",
         "endTime": "10:00"
       },
       "cancelledBookingId": 1
     }
     ```
- **Bảo toàn endpoint hiện có**: Giữ nguyên toàn bộ xử lý của `GET /api/rooms`, `GET /api/bookings`, `POST /api/bookings`, `PATCH /api/bookings/:id/cancel` và `PATCH /api/bookings/:id/reschedule`.

---

## 3. Thiết kế Frontend (`MyBookings.jsx` và `styles.css`)

Tuân thủ tuyệt đối `AGENTS.md`: nút chính `#b3121b` bo góc `8px`, hiển thị dạng thẻ (`article.booking-card`) không dùng bảng, ngày hiển thị `Thứ ..., DD/MM`, giao diện & lỗi bằng tiếng Việt có dấu, tên biến/hàm/tệp bằng tiếng Anh.

### 3.1. Helper ngày địa phương trong `MyBookings.jsx`
- `getTodayIsoDate()`: trả về `YYYY-MM-DD` theo giờ địa phương máy khách.
- `addDays(isoDate, offsetDays)`: cộng ngày an toàn bằng `new Date(year, month - 1, day + offsetDays)` rồi định dạng lại `YYYY-MM-DD`.
- `getSuggestedRebookDate(bookingDate, today)`:
  - Nếu `bookingDate < today` -> gợi ý `today`.
  - Ngược lại -> gợi ý `addDays(bookingDate, 1)`.

### 3.2. Quản lý State & loại trừ lẫn nhau
- Thêm các state mới:
  - `rebookingId`: `id` của thẻ đang mở form Đặt lại (hoặc `null`).
  - `rebookDate`: chuỗi `YYYY-MM-DD` đang chọn trong input ngày.
  - `rebookError`: chuỗi lỗi tiếng Việt hiển thị nội tuyến trong form Đặt lại.
  - `submittingRebookId`: `id` đang gửi request để vô hiệu hóa (`disabled`) input & nút chống bấm đúp.
  - `feedbackMessage`: thông báo thành công ngắn gọn bằng tiếng Việt (tự xóa khi người dùng bắt đầu thao tác khác).
- Quy tắc loại trừ lẫn nhau giữa 3 thao tác trên thẻ:
  - Mở **Đặt lại** -> đóng `editingId`, đóng `confirmingId`, xóa `editError` và `feedbackMessage`.
  - Mở **Đổi giờ** -> đóng `rebookingId`, đóng `confirmingId`, xóa `rebookError` và `feedbackMessage`.
  - Mở xác nhận **Hủy lịch** -> đóng `editingId`, đóng `rebookingId`, xóa `editError`, `rebookError` và `feedbackMessage`.

### 3.3. Cấu trúc hiển thị trên mỗi thẻ lịch (`article.booking-card`)
- Hàng nút hành động `.booking-actions`:
  - Khi `isConfirming`: giữ nguyên `Chắc chắn hủy` (`.btn-primary`) và `Giữ lại` (`.btn-secondary`).
  - Khi `!isEditing && !isRebooking`: hiển thị `Đặt lại` (`.btn-primary`), `Đổi giờ` (`.btn-secondary`), `Hủy lịch` (`.btn-secondary`).
- Khi `isRebooking`, hiển thị form nội tuyến `<form className="booking-edit-form" onSubmit={...}>` (tái sử dụng `.booking-edit-form` để `.btn-secondary` không bị ghi đè màu đỏ bởi selector `form button` trong `styles.css`):
  - Đoạn tóm tắt `.booking-rebook-summary`: `Giữ nguyên: {booking.roomName} · {booking.startTime}–{booking.endTime}`.
  - Trường nhập ngày: `<label>Ngày mới <input type="date" min={today} value={rebookDate} disabled={...} onChange={...} /></label>`.
  - Hiển thị `.booking-edit-error` nếu có lỗi validate sớm hoặc lỗi trả về từ API.
  - Hai nút trong `.booking-edit-actions`:
    - `Xác nhận đặt lại` (`type="submit"`, `.btn-primary`)
    - `Đóng` (`type="button"`, `.btn-secondary`)
- Khi gửi `PATCH /api/bookings/${booking.id}/rebook` thành công:
  - Cập nhật `bookings`: thay phần tử có `item.id === booking.id` bằng `result.booking`, sắp xếp theo `a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)`.
  - Đóng form (`setRebookingId(null)`), đặt `feedbackMessage = \`Đã đặt lại lịch sang ${formatDate(result.booking.date)}\``.

---

## 4. Chiến lược kiểm thử trước khi viết mã (TDD RED -> GREEN)

### 4.1. Công cụ và cô lập môi trường test
- Sử dụng hoàn toàn mô-đun chuẩn của Node.js (`node:test`, `node:assert/strict`, `node:child_process`, `node:sqlite`, `node:fs`, `node:path`) tại `tests/reschedule-booking.test.mjs`, không cài thêm phụ thuộc ngoài.
- Trước khi chạy bộ test: xóa `starter-booking-app/server/data.db` (nếu có) để khởi tạo dữ liệu mẫu sạch, sau đó spawn `node starter-booking-app/server/index.js` và chờ `GET /api/rooms` trả `200`.
- Tính các mốc ngày tương đối động (`yesterday`, `today`, `tomorrow`, `dayPlus2`, `dayPlus3`, ...) theo ngày địa phương máy chạy để bộ test luôn đúng ở mọi thời điểm.
- Dùng `node:sqlite` đọc trực tiếp `starter-booking-app/server/data.db` sau từng ca kiểm thử để xác minh bất biến DB (`cancelled_at`, không xóa dòng, giữ nguyên dữ liệu gốc khi lỗi).
- Trong hook `after()`: đóng kết nối DB của test, dừng tiến trình server con sạch sẽ và xóa `starter-booking-app/server/data.db`.

### 4.2. Ma trận ca kiểm thử (ánh xạ 1-1 với Acceptance Criteria)

| Nhóm test | Acceptance Criteria | Nội dung kiểm chứng chính |
|---|---|---|
| T1 – Đặt lại thành công | AC-01 | Trả `200`, `booking.id !== oldId`, `cancelledBookingId === oldId`, giữ nguyên phòng/người đặt/tiêu đề/giờ, dòng cũ có `cancelled_at`, không xóa dòng, `GET /api/bookings` chỉ hiện dòng mới, khung giờ cũ được giải phóng, trường thừa trong body bị bỏ qua. |
| T2 – Đặt lại sang ngày hôm nay | AC-06 | Lịch gốc ngày hôm qua đặt lại sang đúng hôm nay trả `200` thành công. |
| T3 – Trùng giờ (toàn phần / một phần / lồng nhau) | AC-02 | Trả `409` `"Phòng đã có người đặt trong giờ này"`, dòng gốc vẫn `cancelled_at IS NULL`, không thêm dòng mới. |
| T4 – Giờ liền kề không trùng | AC-03 | Lịch liền trước (`08:00–09:00`) và liền sau (`10:00–11:00`) đặt lại lịch `09:00–10:00` đều trả `200`. |
| T5 – Lịch đã hủy ở ngày mới & khác phòng | AC-04 | Lịch trùng giờ ở ngày mới đã bị hủy không chặn (`200`); lịch cùng giờ ở phòng khác không chặn (`200`). |
| T6 – Lịch gốc đã hủy, gọi lại ID cũ, ID không tồn tại | AC-05 | Lịch gốc đã hủy -> `409`; gọi đặt lại lần 2 trên ID cũ -> `409`; `id = 99999` và `id = 0` -> `404`; đường dẫn không phải số -> `404`. |
| T7 – Ngày đã qua | AC-06 | `date = yesterday` và ngày quá khứ sâu hơn -> `400` `"Không thể đặt lại sang ngày đã qua"`, dòng gốc giữ nguyên. |
| T8 – Ngày rỗng, sai định dạng, ngày ảo, trùng ngày gốc, năm nhuận | AC-07 | `""`, thiếu `date`, `"16/12/2026"`, `"2026-12-5"`, `12345`, `"2026-02-30"`, `"2026-02-29"`, `"2026-04-31"` -> `400` `"Ngày đặt lại không hợp lệ"`; JSON lỗi -> `400` `"Thông tin chưa hợp lệ"`; trùng ngày gốc -> `400` `"Vui lòng chọn ngày khác với ngày hiện tại của lịch"`; năm nhuận tương lai `"2028-02-29"` -> `200`. |
| T9 – Hồi quy Đổi giờ & Hủy lịch | AC-08 | `PATCH /api/bookings/:id/reschedule` (Đổi giờ thành công + trùng giờ `409`) và `PATCH /api/bookings/:id/cancel` (Hủy lịch ghi `cancelled_at`, ẩn khỏi `GET /api/bookings`) hoạt động nguyên vẹn. |

### 4.3. Quy trình nghiệm thu
1. **Bước E (RED)**: Chạy `node --test tests/reschedule-booking.test.mjs` khi chưa sửa mã nguồn ứng dụng -> xác nhận các ca kiểm thử tính năng mới đều FAIL, các ca hồi quy PASS -> lưu log tại `docs/tdd-red.txt`.
2. **Bước F (Implementation)**: Triển khai mã nguồn theo đúng Mục 2 và Mục 3 ở trên.
3. **Bước G (GREEN & Build)**: Chạy lại `node --test tests/reschedule-booking.test.mjs` -> toàn bộ PASS -> lưu log tại `docs/tdd-green.txt`; chạy `npm run build` trong `starter-booking-app/` -> lưu log tại `docs/build-output.txt`; xác minh không còn tiến trình server chạy ngầm và đã xóa `starter-booking-app/server/data.db`.
