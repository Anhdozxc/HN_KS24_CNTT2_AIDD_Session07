# Đặc tả tính năng: Đặt lại lịch phòng họp sang ngày khác

- **Mã tài liệu**: `SPEC-REBOOK-01`
- **Tệp đặc tả**: `docs/specs/reschedule-booking.md`
- **Nguồn tham chiếu**: `ex10/docs/request.md`, `starter-booking-app/AGENTS.md`, `docs/clarification-log.md`

---

## 1. Mục tiêu

Cho phép người dùng thao tác nhanh từ một lịch đặt phòng hiện có trên màn hình **Lịch của tôi** để **đặt lại** (chuyển) lịch đó sang một ngày khác mà không cần nhập lại thông tin phòng, nội dung, người đặt hay khung giờ, đồng thời đảm bảo toàn vẹn dữ liệu, chống trùng phòng và tuân thủ đầy đủ quy ước trong `AGENTS.md`.

---

## 2. Phạm vi

### 2.1. Backend (`starter-booking-app/server/index.js`)
- Bổ sung endpoint mới: `PATCH /api/bookings/:id/rebook`.
- Nhận JSON body: `{ "date": "YYYY-MM-DD" }`.
- Thực hiện kiểm tra hợp lệ dữ liệu đầu vào, kiểm tra trạng thái lịch gốc, kiểm tra quy tắc ngày, kiểm tra trùng giờ và thực thi chuyển lịch nguyên tử (atomic) bằng transaction SQLite.
- Giữ nguyên không làm thay đổi hành vi của các endpoint hiện có:
  - `GET /api/rooms`
  - `GET /api/bookings`
  - `POST /api/bookings`
  - `PATCH /api/bookings/:id/cancel` (Hủy lịch)
  - `PATCH /api/bookings/:id/reschedule` (Đổi giờ)

### 2.2. Frontend (`starter-booking-app/src/MyBookings.jsx` và `starter-booking-app/src/styles.css` nếu cần)
- Trên mỗi thẻ lịch (`article.booking-card`) ở màn hình **Lịch của tôi**, bổ sung nút **Đặt lại** (`.btn-primary`, màu `#b3121b`, bo góc `8px`) bên cạnh **Đổi giờ** và **Hủy lịch** (`.btn-secondary`).
- Khi bấm **Đặt lại**, ẩn nhóm nút hành động ở đầu thẻ (tương tự hành vi đang có của **Đổi giờ**), đóng mọi trạng thái **Đổi giờ** / **Hủy lịch** / **Đặt lại** đang mở ở các thẻ khác, và mở form chọn ngày nội tuyến ngay trong thẻ lịch.
- Form nội tuyến hiển thị tóm tắt thông tin giữ nguyên (phòng, khung giờ), ô chọn ngày (`<input type="date">`), thông báo lỗi tiếng Việt nội tuyến (nếu có), nút chính **Xác nhận đặt lại** (`.btn-primary`, màu `#b3121b`, bo góc `8px`) và nút phụ **Đóng** (`.btn-secondary`). Trong lúc đang gửi yêu cầu, vô hiệu hóa (`disabled`) ô chọn ngày và hai nút trong form để chống gửi trùng.
- Cập nhật ngay danh sách thẻ lịch sau khi đặt lại thành công, giữ nguyên cách hiển thị dạng thẻ (không dùng bảng) và định dạng ngày `Thứ ..., DD/MM`.
- Bảo toàn hoàn toàn giao diện và luồng hoạt động của **Đổi giờ** và **Hủy lịch** (vẫn hỏi xác nhận khi hủy).

---

## 3. Dữ liệu được giữ lại

Khi đặt lại lịch gốc `B_old` sang ngày mới `newDate`, bản ghi mới `B_new` **bắt buộc** giữ nguyên tuyệt đối các trường sau từ `B_old` trong cơ sở dữ liệu:

| Trường DB | Trường API trả về | Nguồn giá trị |
|---|---|---|
| `room_id` | `roomId` (và `roomName` join từ `rooms`) | Sao chép từ `B_old.room_id` |
| `owner` | `owner` | Sao chép từ `B_old.owner` |
| `title` | `title` | Sao chép từ `B_old.title` |
| `start_time` | `startTime` | Sao chép từ `B_old.start_time` |
| `end_time` | `endTime` | Sao chép từ `B_old.end_time` |

Các trường thay đổi ở bản ghi mới `B_new`:
- `id`: khóa chính tự tăng mới do SQLite cấp (`B_new.id !== B_old.id`).
- `date`: nhận giá trị `newDate` (`YYYY-MM-DD`).
- `cancelled_at`: `NULL`.

**Ràng buộc bảo vệ dữ liệu**: API chỉ đọc duy nhất trường `date` từ request body; mọi trường thừa gửi kèm (ví dụ `roomId`, `owner`, `title`, `startTime`, `endTime`) đều bị bỏ qua.

---

## 4. Trạng thái booking

Hệ thống biểu diễn trạng thái lịch đặt dựa trên cột `cancelled_at` của bảng `bookings` (không xóa vật lý dòng dữ liệu theo `AGENTS.md`):

- **Đang hoạt động (Active)**: `cancelled_at IS NULL`. Hiển thị trên `GET /api/bookings` và có hiệu lực giữ chỗ phòng họp.
- **Đã hủy (Cancelled)**: `cancelled_at IS NOT NULL` (chuỗi timestamp ISO-8601). Không hiển thị trên `GET /api/bookings` và không giữ chỗ.

Quy tắc chuyển trạng thái khi gọi `PATCH /api/bookings/:id/rebook`:
1. Chỉ lịch ở trạng thái **Đang hoạt động** (`cancelled_at IS NULL`) mới được phép đặt lại (bao gồm cả trường hợp ngày của lịch gốc đã qua nhưng chưa bị hủy).
2. Lịch ở trạng thái **Đã hủy** (`cancelled_at IS NOT NULL`) bị từ chối với mã `409` (bao gồm cả trường hợp gọi đặt lại lần thứ hai trên `id` cũ ngay sau khi lần đặt lại đầu tiên đã thành công — chống nhân bản do bấm đúp hoặc gửi lại).
3. Khi đặt lại thành công:
   - `B_old` chuyển từ `Đang hoạt động` -> `Đã hủy` (`cancelled_at` được ghi bằng thời điểm hiện tại dạng `new Date().toISOString()`).
   - `B_new` được chèn mới ở trạng thái `Đang hoạt động` (`cancelled_at IS NULL`).
   - Không có bản ghi nào bị xóa bằng `DELETE`.
4. Khi đặt lại thất bại vì bất kỳ lý do nào:
   - `B_old` giữ nguyên trạng thái trước đó (nếu đang hoạt động thì vẫn `cancelled_at IS NULL`).
   - Không có bản ghi mới nào được tạo thêm.

---

## 5. Quy tắc ngày

1. **Định dạng lưu trữ và trao đổi**: API và SQLite bắt buộc sử dụng chuỗi chuẩn `YYYY-MM-DD`; giao diện người dùng hiển thị dạng `Thứ ..., DD/MM` (ví dụ: `Thứ Tư, 16/12`).
2. **Bắt buộc và đúng kiểu**: `date` phải tồn tại, có kiểu `string`, khớp chính xác biểu thức chính quy `/^\d{4}-\d{2}-\d{2}$/` (không chấp nhận chuỗi rỗng, chỉ khoảng trắng, `null`, `undefined`, số, hoặc định dạng `DD/MM/YYYY`, `YYYY-M-D`).
3. **Ngày có thật trên lịch Gregory**: Phải kiểm chứng sau khi tách `(year, month, day)` và tạo đối tượng `Date(year, month - 1, day)` rằng `getFullYear() === year`, `getMonth() === month - 1` và `getDate() === day`. Các ngày không tồn tại như `2026-02-30`, `2026-02-29` (2026 không phải năm nhuận), `2026-04-31`, `2026-13-01`, `2026-00-10` đều bị từ chối với mã `400`; ngược lại ngày hợp lệ của năm nhuận trong tương lai (ví dụ `2028-02-29`) được chấp nhận.
4. **Không cho phép ngày đã qua**:
   - Xác định ngày hiện tại `today` theo **múi giờ địa phương của máy chủ** ở dạng `YYYY-MM-DD`.
   - Nếu `date < today`: từ chối với mã `400`.
   - Nếu `date === today`: hợp lệ về mặt quy tắc quá khứ (chỉ kiểm tra ở cấp ngày, không chặn theo giờ hiện tại trong ngày).
5. **Phải khác ngày hiện tại của lịch gốc**:
   - Nếu `date === B_old.date`: từ chối với mã `400`.
6. **Hỗ trợ trên UI**:
   - Thẻ `<input type="date">` đặt thuộc tính `min` bằng ngày hiện tại (địa phương máy khách).
   - Giá trị khởi tạo mặc định khi mở form Đặt lại là ngày hợp lệ gần nhất khác ngày gốc: nếu `B_old.date < today` thì gợi ý `today`; nếu `B_old.date >= today` thì gợi ý `B_old.date + 1 ngày`.

---

## 6. Quy tắc trùng giờ

Phòng họp được kiểm tra xung đột theo nửa khoảng thời gian `[start_time, end_time)` trên cùng phòng và cùng ngày mới:

- Một lịch khác `B_other` được coi là **trùng giờ** với lịch dự kiến đặt lại khi và chỉ khi đồng thời thỏa mãn:
  1. `B_other.room_id === B_old.room_id` (cùng phòng)
  2. `B_other.date === newDate` (cùng ngày mới)
  3. `B_other.cancelled_at IS NULL` (đang hoạt động, không tính lịch đã hủy)
  4. `B_other.id !== B_old.id` (không tự so sánh với chính mình)
  5. `B_other.start_time < B_old.end_time AND B_other.end_time > B_old.start_time`
- **Giờ liền kề không trùng**: Nếu `B_other.end_time === B_old.start_time` (ví dụ `08:00–09:00` và `09:00–10:00`) hoặc `B_other.start_time === B_old.end_time` (ví dụ `09:00–10:00` và `10:00–11:00`) thì **không trùng** và được phép đặt lại.
- **Lịch đã hủy không giữ chỗ**: Nếu ở ngày mới có lịch cùng phòng, trùng giờ nhưng `cancelled_at IS NOT NULL` thì **không trùng** và được phép đặt lại.
- **Khác phòng không trùng**: Nếu ở ngày mới có lịch đang hoạt động trùng giờ nhưng khác `room_id` thì **không trùng** và được phép đặt lại.

---

## 7. Hành vi khi thành công

### 7.1. Phía Backend (`PATCH /api/bookings/:id/rebook`)
1. Thực thi toàn bộ kiểm tra trạng thái, kiểm tra trùng giờ, cập nhật `cancelled_at` cho `B_old` và chèn `B_new` trong **một transaction SQLite duy nhất** (`BEGIN IMMEDIATE ... COMMIT`).
2. Dòng `B_old` vẫn tồn tại trong bảng `bookings` với `cancelled_at` khác `NULL`.
3. Dòng `B_new` được tạo mới với `room_id`, `owner`, `title`, `start_time`, `end_time` giữ nguyên từ `B_old`, `date = newDate`, `cancelled_at = NULL`.
4. Trả về HTTP `200 OK`, header `content-type: application/json; charset=utf-8` với cấu trúc body:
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
5. Khi gọi `GET /api/bookings` sau đó, chỉ xuất hiện `B_new` ở ngày mới (không còn `B_old`), và khung giờ cũ của `B_old` đã được giải phóng (có thể đặt phòng mới vào đúng khung giờ đó).

### 7.2. Phía Frontend (`MyBookings.jsx`)
1. Thay thế thẻ tương ứng với `B_old.id` trong danh sách hiển thị bằng `result.booking` (`B_new`) và sắp xếp lại danh sách tăng dần theo `date`, sau đó theo `startTime`.
2. Ngày hiển thị trên thẻ mới tự động định dạng `Thứ ..., DD/MM`.
3. Đóng form Đặt lại nội tuyến, xóa thông báo lỗi cũ và hiển thị thông báo thành công bằng tiếng Việt (ví dụ: `"Đã đặt lại lịch sang Thứ Tư, 16/12"`).

---

## 8. Hành vi khi thất bại

### 8.1. Bảng mã lỗi và thứ tự kiểm tra của Backend

Thứ tự kiểm tra được chuẩn hóa theo nguyên tắc **fail-fast** (kiểm tra cú pháp và quy tắc đầu vào trước khi mở transaction DB, sau đó kiểm tra trạng thái bản ghi và trùng giờ bên trong transaction):

| Thứ tự | Tình huống lỗi | HTTP Status | Nội dung `error` (tiếng Việt) | Ảnh hưởng DB |
|---|---|---|---|---|
| 1 | Đường dẫn `:id` không khớp chuỗi chữ số hoặc endpoint không khớp | `404` | `"Không tìm thấy"` | Không đổi |
| 2 | Request body không phải JSON hợp lệ hoặc không phải JSON object | `400` | `"Thông tin chưa hợp lệ"` | Không đổi |
| 3 | `date` thiếu, rỗng, không phải chuỗi, sai định dạng `YYYY-MM-DD`, hoặc ngày không tồn tại trên lịch (ví dụ `2026-02-30`) | `400` | `"Ngày đặt lại không hợp lệ"` | Không đổi |
| 4 | `date < today` (ngày đã qua theo múi giờ địa phương máy chủ) | `400` | `"Không thể đặt lại sang ngày đã qua"` | Không đổi |
| 5 | Không tìm thấy bản ghi booking với `:id` trong bảng `bookings` (bao gồm `id = 0` hoặc `id` chưa từng tồn tại) | `404` | `"Không tìm thấy lịch đặt phòng"` | Rollback / Không đổi |
| 6 | Lịch gốc tồn tại nhưng `cancelled_at IS NOT NULL` (đã hủy) | `409` | `"Không thể đặt lại lịch đã bị hủy"` | Rollback / Không đổi |
| 7 | `date === B_old.date` (trùng ngày hiện tại của lịch gốc) | `400` | `"Vui lòng chọn ngày khác với ngày hiện tại của lịch"` | Rollback / Không đổi |
| 8 | Có lịch đang hoạt động khác cùng phòng trùng giờ `[start_time, end_time)` ở `date` | `409` | `"Phòng đã có người đặt trong giờ này"` | Rollback / Không đổi |

*Ghi chú quy ước thông điệp*: Thông điệp lỗi từ Backend không đặt dấu chấm cuối để đồng bộ với toàn bộ `server/index.js` hiện có; thông điệp kiểm tra sớm phía Frontend kết thúc bằng dấu chấm để đồng bộ với `MyBookings.jsx` hiện có.

Nếu có lỗi hệ thống ngoài dự kiến xảy ra trong lúc thực thi transaction, backend bắt buộc `ROLLBACK` để đảm bảo không bao giờ xảy ra trạng thái nửa vời.

### 8.2. Phía Frontend (`MyBookings.jsx`)
- Validate sớm trước khi gửi API:
  - Nếu chưa chọn ngày -> hiển thị `"Vui lòng chọn ngày muốn đặt lại."`.
  - Nếu ngày chọn nhỏ hơn hôm nay -> hiển thị `"Không thể đặt lại sang ngày đã qua."`.
  - Nếu ngày chọn trùng ngày hiện tại của lịch -> hiển thị `"Vui lòng chọn ngày khác với ngày hiện tại của lịch."`.
- Nếu API trả về lỗi (ví dụ `409 Phòng đã có người đặt trong giờ này` hoặc lỗi mạng):
  - Hiển thị thông báo lỗi tiếng Việt ngay bên trong form Đặt lại của thẻ lịch đó.
  - Giữ mở form Đặt lại để người dùng có thể chọn ngay một ngày khác.
  - Không thay đổi hay xóa thẻ lịch gốc khỏi danh sách.

---

## 9. Những điều không làm

1. **Không tạo bản sao (duplicate)**: Không giữ lịch cũ đang hoạt động song song với lịch mới.
2. **Không xóa bản ghi lịch**: Không sử dụng câu lệnh `DELETE` trên bảng `bookings`.
3. **Không cho sửa phòng, giờ, tiêu đề hoặc người đặt trong luồng Đặt lại**: Chỉ thay đổi `date`; nhu cầu sửa giờ dùng chức năng **Đổi giờ** sẵn có.
4. **Không hỗ trợ đặt lịch lặp định kỳ** (hàng tuần, hàng tháng, nhiều ngày cùng lúc).
5. **Không bổ sung gợi ý khung giờ trống hoặc tự động chuyển sang phòng khác** khi bị trùng giờ.
6. **Không bổ sung màn hình lịch sử hủy hoặc khôi phục lịch đã hủy**.
7. **Không thay đổi lược đồ cơ sở dữ liệu** (bảng `rooms` và `bookings` giữ nguyên cấu trúc cột) và không bổ sung hệ thống đăng nhập/đa người dùng.
8. **Không thay đổi hợp đồng hay hành vi** của `PATCH /api/bookings/:id/reschedule` (Đổi giờ) và `PATCH /api/bookings/:id/cancel` (Hủy lịch).

---

## 10. Acceptance Criteria

Mỗi tiêu chí dưới đây là điều kiện bắt buộc để nghiệm thu tính năng:

- **AC-01 (Đặt lại thành công — hủy cũ, tạo mới, giữ nguyên thông tin)**:
  Khi gửi `PATCH /api/bookings/:id/rebook` với `{ "date": "<ngày hợp lệ >= hôm nay và khác ngày gốc>" }` cho một lịch đang hoạt động và khung giờ trống ở ngày mới:
  - API trả về `200` với `{ ok: true, booking, cancelledBookingId: <oldId> }`.
  - `booking.id !== oldId`, `booking.date === <newDate>`, và các trường `roomId`, `roomName`, `owner`, `title`, `startTime`, `endTime` khớp hoàn toàn với lịch gốc.
  - Trong SQLite: dòng cũ vẫn tồn tại với `cancelled_at IS NOT NULL`; dòng mới tồn tại với `cancelled_at IS NULL`; tổng số dòng tăng thêm đúng `1` (không có dòng bị xóa).
  - `GET /api/bookings` không còn trả về dòng cũ mà trả về dòng mới; khung giờ ở ngày cũ đã trống và có thể đặt mới.
  - Trường thừa gửi kèm trong payload (như `roomId`, `title`, `startTime`, `endTime`, `owner`) không thể làm thay đổi dữ liệu của dòng mới.

- **AC-02 (Trùng giờ ở ngày mới trả `409` và giữ nguyên dòng cũ)**:
  Khi ngày mới đã có lịch khác đang hoạt động (`cancelled_at IS NULL`) cùng phòng có khoảng giờ giao nhau (trùng hoàn toàn, trùng một phần hoặc lồng nhau):
  - API trả về `409` với `{ error: "Phòng đã có người đặt trong giờ này" }`.
  - Trong SQLite: dòng gốc vẫn có `cancelled_at IS NULL`, không có dòng mới nào được thêm.

- **AC-03 (Giờ liền kề không bị coi là trùng)**:
  Khi ngày mới có lịch cùng phòng kết thúc đúng bằng `startTime` của lịch gốc (ví dụ `08:00–09:00` liền trước `09:00–10:00`) hoặc bắt đầu đúng bằng `endTime` của lịch gốc (ví dụ `10:00–11:00` liền sau `09:00–10:00`):
  - API trả về `200` và thực hiện đặt lại thành công.

- **AC-04 (Lịch đã hủy ở ngày mới không giữ chỗ & khác phòng không trùng)**:
  - Khi ngày mới có lịch cùng phòng trùng giờ nhưng lịch đó đã hủy (`cancelled_at IS NOT NULL`), đặt lại vẫn thành công (`200`).
  - Khi ngày mới có lịch đang hoạt động trùng giờ nhưng ở phòng khác, đặt lại vẫn thành công (`200`).

- **AC-05 (Từ chối lịch gốc đã hủy, chống gửi trùng trên ID cũ và lịch không tồn tại)**:
  - Khi gọi đặt lại trên một lịch đã hủy (`cancelled_at IS NOT NULL`) hoặc gọi đặt lại lần thứ hai trên `oldId` sau khi lần đầu đã thành công: API trả về `409` với `{ error: "Không thể đặt lại lịch đã bị hủy" }`, không tạo bản ghi mới.
  - Khi gọi đặt lại với `id` không tồn tại (ví dụ `99999` hoặc `0`): API trả về `404` với `{ error: "Không tìm thấy lịch đặt phòng" }`.

- **AC-06 (Từ chối ngày đã qua; cho phép ngày hôm nay khi khác ngày gốc)**:
  - Khi `date` nhỏ hơn ngày hôm nay (theo múi giờ địa phương máy chủ): API trả về `400` với `{ error: "Không thể đặt lại sang ngày đã qua" }`, dòng gốc giữ nguyên.
  - Khi `date` bằng ngày hôm nay và khác ngày gốc (ví dụ lịch gốc từ ngày hôm qua): API trả về `200` và đặt lại thành công nếu không trùng giờ.

- **AC-07 (Từ chối ngày rỗng, sai định dạng, ngày không có thật trên lịch và trùng ngày gốc)**:
  - `date` bị thiếu, rỗng (`""`), sai định dạng (`"16/12/2026"`, `"2026-12-5"`), không phải chuỗi, hoặc ngày không tồn tại trên lịch (`"2026-02-30"`, `"2026-02-29"`, `"2026-04-31"`): API trả về `400` với `{ error: "Ngày đặt lại không hợp lệ" }`, dòng gốc giữ nguyên.
  - JSON body sai cú pháp hoặc không phải object: API trả về `400` với `{ error: "Thông tin chưa hợp lệ" }`.
  - `date` trùng đúng với ngày hiện tại của lịch gốc: API trả về `400` với `{ error: "Vui lòng chọn ngày khác với ngày hiện tại của lịch" }`, dòng gốc giữ nguyên.

- **AC-08 (Hồi quy chức năng sẵn có)**:
  - Chức năng **Đổi giờ** (`PATCH /api/bookings/:id/reschedule`) vẫn hoạt động đúng (hủy dòng cũ, tạo dòng mới cùng ngày với giờ mới, từ chối trùng giờ bằng `409`).
  - Chức năng **Hủy lịch** (`PATCH /api/bookings/:id/cancel`) vẫn hoạt động đúng (ghi `cancelled_at`, ẩn khỏi `GET /api/bookings`).

- **AC-09 (Giao diện và tuân thủ `AGENTS.md`)**:
  - Danh sách lịch trong `MyBookings.jsx` vẫn trình bày bằng thẻ (không dùng `<table>`), ngày hiển thị dạng `Thứ ..., DD/MM`.
  - Nút chính dùng màu `#b3121b` và bo góc `8px`.
  - Toàn bộ nhãn nút và thông báo lỗi trên giao diện bằng tiếng Việt có dấu; mã nguồn (tên biến, hàm, tệp) dùng tiếng Anh.
  - Thao tác mở form **Đặt lại**, **Đổi giờ** và xác nhận **Hủy lịch** không xung đột trạng thái với nhau; nút **Hủy lịch** vẫn hỏi xác nhận.
  - Ứng dụng build thành công bằng `npm run build` không có lỗi.
