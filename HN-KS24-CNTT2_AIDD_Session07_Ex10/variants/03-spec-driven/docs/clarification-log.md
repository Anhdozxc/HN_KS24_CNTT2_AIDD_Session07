# Nhật ký khảo sát và làm rõ yêu cầu — Tính năng "Đặt lại" lịch phòng họp

## 1. Phạm vi khảo sát hiện trạng

Đã đọc đầy đủ tài liệu yêu cầu, quy ước dự án và toàn bộ mã nguồn hiện có trong `starter-booking-app/`:

- **Yêu cầu gốc**: `ex10/docs/request.md`
  > "Khách quen hay họp lại y như lần trước, chỉ khác ngày. Cho mình bấm một cái để đặt lại được không?"
- **Quy ước dự án**: `starter-booking-app/AGENTS.md`
  - Chữ giao diện và lời báo lỗi bằng tiếng Việt; tên biến, hàm, tệp bằng tiếng Anh.
  - Nút chính màu `#b3121b`, bo góc `8px`.
  - Ngày hiển thị dạng `Thứ Hai, 14/12`; dữ liệu API và cơ sở dữ liệu giữ `YYYY-MM-DD`.
  - Danh sách phòng và lịch trình bày bằng thẻ, không dùng bảng.
  - Không xóa dòng lịch đặt: hủy thì ghi `cancelled_at`; đổi lịch thì hủy dòng cũ và thêm dòng mới.
  - Lịch đã hủy không hiện và không giữ chỗ.
  - Hủy lịch phải hỏi xác nhận.
  - Chưa được yêu cầu thì không commit.
- **Backend hiện có** (`server/db.js`, `server/index.js`, `server/show-bookings.js`):
  - SQLite qua `node:sqlite` (`DatabaseSync`), bảng `rooms(id, name, capacity)` và `bookings(id, room_id, owner, title, date, start_time, end_time, cancelled_at)`.
  - Dữ liệu mẫu khởi tạo gồm 3 phòng (`Phòng Sen`, `Phòng Trúc`, `Phòng Mai`) và 3 lịch (`Nam` ngày `2026-12-14` 09:00–10:00, `Nam` ngày `2026-12-15` 14:00–15:30, `Hà` ngày `2026-12-14` 13:30–14:30).
  - HTTP server thuần `node:http` cổng `5191` với các endpoint:
    - `GET /api/rooms`
    - `GET /api/bookings` (hỗ trợ `?owner=...`, chỉ trả bản ghi `cancelled_at IS NULL`, sắp theo `date ASC, start_time ASC`)
    - `POST /api/bookings`
    - `PATCH /api/bookings/:id/cancel`
    - `PATCH /api/bookings/:id/reschedule` (chức năng **Đổi giờ** trong cùng ngày: nhận `{ startTime, endTime }`, hủy dòng cũ và thêm dòng mới trong transaction SQLite, trả về `{ ok: true, booking }`)
  - Quy tắc kiểm tra trùng giờ hiện tại: `room_id = ? AND date = ? AND cancelled_at IS NULL AND start_time < ? AND end_time > ?` (kèm `id != ?` khi đổi giờ).
- **Frontend hiện có** (`src/main.jsx`, `src/Rooms.jsx`, `src/BookingForm.jsx`, `src/MyBookings.jsx`, `src/styles.css`):
  - React 19 + Vite (cổng `5190`, proxy `/api` sang `http://localhost:5191`).
  - Màn hình `MyBookings.jsx` tải `GET /api/bookings?owner=Nam`, hiển thị từng lịch dưới dạng thẻ (`article.booking-card`) với ngày định dạng `Thứ ..., DD/MM`, hiện có 2 thao tác: **Đổi giờ** (mở form nội tuyến ngay trong thẻ) và **Hủy lịch** (mở bước xác nhận `Chắc chắn hủy` / `Giữ lại`).
  - Lưu ý CSS: `src/styles.css` đặt quy tắc `form button { background: var(--primary); ... }` và ghi đè lại riêng `.booking-edit-form .btn-secondary`, nên form nội tuyến mới trong thẻ cần tái sử dụng đúng cấu trúc lớp CSS này để nút phụ giữ màu trắng đúng thiết kế.

---

## 2. Phân tách nguồn thông tin

### 2.1. Điều có nguồn trực tiếp
Các yêu cầu nêu rõ trong `request.md` và mô tả bài toán:
1. Người dùng (lễ tân / người đặt) cần thao tác nhanh ("bấm một cái") từ một lịch đã có để đặt lại sang một ngày khác.
2. Thông tin cuộc họp được giữ nguyên như lịch cũ, chỉ thay đổi ngày: giữ nguyên phòng, người đặt, nội dung, giờ bắt đầu và giờ kết thúc.
3. Nghiệp vụ đặt lại được chốt là **chuyển lịch cũ sang ngày mới** (không phải nhân bản thành hai lịch song song).

### 2.2. Điều suy luận từ kiến trúc và `AGENTS.md`
Các ràng buộc rút trực tiếp từ `AGENTS.md` và mã nguồn hiện có:
1. **Không xóa bản ghi lịch**: Khi chuyển lịch sang ngày mới phải ghi `cancelled_at` (ISO-8601) vào dòng lịch cũ và chèn một dòng lịch mới với ngày mới, tương tự mô hình đã triển khai ở `PATCH /api/bookings/:id/reschedule`.
2. **Lịch đã hủy không hiện và không giữ chỗ**: Sau khi đặt lại thành công, dòng cũ có `cancelled_at` sẽ tự động ẩn khỏi `GET /api/bookings` và giải phóng khung giờ ở ngày cũ; đồng thời các lịch đã hủy ở ngày mới không được tính là trùng giờ.
3. **Tính nguyên tử dữ liệu**: Giống `PATCH /api/bookings/:id/reschedule`, thao tác hủy dòng cũ và tạo dòng mới phải nằm trong transaction SQLite; nếu có lỗi hoặc trùng giờ phải giữ nguyên dòng cũ.
4. **Định dạng ngày**: API và SQLite dùng chuỗi `YYYY-MM-DD`; giao diện người dùng hiển thị `Thứ ..., DD/MM`.
5. **Quy ước ngôn ngữ & giao diện**: Nhãn UI và thông báo lỗi dùng tiếng Việt có dấu; mã nguồn (tên tệp, biến, hàm, endpoint) dùng tiếng Anh; nút chính màu `#b3121b` bo góc `8px`; trình bày danh sách bằng thẻ, không dùng bảng.
6. **Không ảnh hưởng tính năng sẵn có**: Phải bảo toàn hoàn toàn chức năng **Đổi giờ** (`PATCH /api/bookings/:id/reschedule`), **Hủy lịch** (`PATCH /api/bookings/:id/cancel`, có hỏi xác nhận), tạo lịch mới (`POST /api/bookings`) và xem phòng (`GET /api/rooms`).

### 2.3. Giả định / Quyết định bổ sung
Các chi tiết chưa được ghi trong `request.md` hay `AGENTS.md`, cần quyết định tường minh trước khi viết Spec:
1. **Endpoint API riêng**: Dùng `PATCH /api/bookings/:id/rebook` với body `{ "date": "YYYY-MM-DD" }`, thay vì trộn vào `PATCH /api/bookings/:id/reschedule`, nhằm tách bạch hợp đồng API và tránh hồi quy chức năng Đổi giờ.
2. **Xác định ngày "hôm nay" theo múi giờ địa phương máy chủ**: Sử dụng ngày địa phương (`local YYYY-MM-DD`) của tiến trình server để chặn ngày đã qua, tránh lỗi lệch ngày do UTC vào khung 00:00–06:59 giờ Việt Nam.
3. **Xử lý ngày hôm nay**: Cho phép đặt lại sang ngày hôm nay (`date >= today`) ở mức kiểm tra theo ngày (không chặn theo giờ đã trôi qua trong ngày hiện tại).
4. **Xử lý trùng ngày gốc**: Từ chối đặt lại nếu `date === existing.date` (trả `400`), vì yêu cầu là chuyển sang *một ngày khác* và tránh phát sinh bản ghi hủy thừa.
5. **Xử lý lịch gốc ở ngày đã qua**: Cho phép đặt lại lịch gốc còn hiệu lực (`cancelled_at IS NULL`) kể cả khi ngày của lịch gốc nằm trong quá khứ (ví dụ lịch mẫu `2026-12-14`), miễn ngày mới hợp lệ và `>= hôm nay`.
6. **Phân biệt mã lỗi nguồn không tồn tại và nguồn đã hủy**: Trả `404` khi không tìm thấy `:id` trong bảng `bookings`; trả `409` khi bản ghi tồn tại nhưng đã có `cancelled_at`.
7. **Bỏ qua trường thừa trong payload API**: Backend chỉ đọc `date` từ body và luôn sao chép `room_id`, `owner`, `title`, `start_time`, `end_time` từ bản ghi gốc trong SQLite để chống ghi đè dữ liệu trái phép.
8. **Ngày gợi ý mặc định trên UI**: Khi mở form Đặt lại trong `MyBookings.jsx`, điền sẵn ngày hợp lệ tiếp theo (`ngày gốc + 1` nếu lịch gốc `>= hôm nay`, hoặc `hôm nay` nếu lịch gốc `< hôm nay`) để người dùng có thể xác nhận nhanh với ít thao tác nhất, nhưng vẫn tự do đổi sang bất kỳ ngày hợp lệ nào khác.

---

## 3. Danh sách câu hỏi làm rõ, phương án và phương án chốt

| STT | Điểm chưa rõ | Câu hỏi làm rõ | Các phương án xem xét | Phương án chốt & lý do |
|---|---|---|---|---|
| 1 | Bản chất "Đặt lại" | "Đặt lại" là **chuyển lịch** (hủy dòng cũ, tạo dòng mới) hay **tạo bản sao** (giữ nguyên dòng cũ và tạo thêm dòng mới)? | **A.** Chuyển lịch: ghi `cancelled_at` dòng cũ, chèn dòng mới.<br>**B.** Tạo bản sao: giữ nguyên dòng cũ, chèn thêm dòng mới. | **Chốt A** — Khớp trực tiếp với mô tả yêu cầu bài toán và nguyên tắc `AGENTS.md` (*"đổi lịch thì hủy dòng cũ và thêm dòng mới"*). |
| 2 | Dữ liệu giữ lại | Ngoài ngày mới, người dùng có được đổi phòng, giờ, tiêu đề hay người đặt ngay khi bấm "Đặt lại" không? | **A.** Chỉ chọn ngày mới; giữ nguyên phòng, người đặt, nội dung, giờ bắt đầu, giờ kết thúc.<br>**B.** Mở form cho sửa toàn bộ các trường. | **Chốt A** — Đúng tinh thần *"họp lại y như lần trước, chỉ khác ngày"*, giữ chặt phạm vi; nhu cầu đổi giờ đã có nút **Đổi giờ**. |
| 3 | Ngày đã qua | Nếu người dùng chọn ngày trong quá khứ (nhỏ hơn ngày hôm nay) thì xử lý thế nào? | **A.** Từ chối ở cả UI (`min`) và API (trả `400`).<br>**B.** Cho phép đặt về ngày quá khứ. | **Chốt A** — Đặt lịch phòng họp sang ngày đã qua là vô nghĩa; API bắt buộc chặn `date < today` và trả lỗi tiếng Việt rõ ràng. |
| 4 | Ngày hôm nay | Có cho phép đặt lại một lịch (ví dụ từ hôm qua hoặc tuần sau) sang đúng **hôm nay** không? | **A.** Cho phép mọi `date >= today` (kiểm tra ở cấp ngày).<br>**B.** Chỉ cho phép từ ngày mai (`date > today`) hoặc kiểm tra thêm giờ hiện tại. | **Chốt A** — "Ngày đã qua" nghĩa là `< hôm nay`; cho phép đặt sang hôm nay phục vụ đúng tình huống khách muốn dời cuộc họp vào ngay trong ngày. |
| 5 | Ngày trống / sai định dạng / không tồn tại trên lịch | Khi `date` rỗng, không phải `YYYY-MM-DD` hoặc là ngày ảo như `2026-02-30` thì hệ thống làm gì? | **A.** Kiểm tra regex `^\d{4}-\d{2}-\d{2}$` và kiểm chứng lại đối tượng `Date` không bị tràn tháng/ngày; nếu sai trả `400` và không chạm DB.<br>**B.** Chỉ dựa vào `<input type="date">` trên trình duyệt. | **Chốt A** — Không thể tin dữ liệu từ client; JS `new Date('2026-02-30')` tự tràn sang `2026-03-02` nên bắt buộc kiểm tra đối chiếu năm/tháng/ngày ở backend. |
| 6 | Trùng ngày hiện tại của lịch gốc | Nếu chọn ngày mới đúng bằng `date` hiện tại của lịch gốc thì sao? | **A.** Từ chối với `400` (*"Vui lòng chọn ngày khác với ngày hiện tại của lịch"*).<br>**B.** Cho phép hủy và tạo lại dòng giống hệt. | **Chốt A** — Tránh tạo bản ghi hủy/tạo rác vô nghĩa và khớp đúng nghiệp vụ *"sang một ngày khác"*. |
| 7 | Lịch gốc đã bị hủy hoặc không tồn tại | Nếu gọi đặt lại trên lịch đã hủy (`cancelled_at IS NOT NULL`) hoặc `id` không tồn tại thì sao? | **A.** Không tồn tại `id` -> `404`; đã hủy -> `409` (từ chối rõ ràng, không tạo bản ghi mới).<br>**B.** Cho phép đặt lại từ lịch đã hủy. | **Chốt A** — Tuân thủ *"Lịch đã hủy không hiện và không giữ chỗ"*, đảm bảo tính toàn vẹn trạng thái và phản hồi lý do lỗi chính xác. |
| 8 | Lịch gốc nằm ở ngày trong quá khứ (chưa hủy) | Lịch mẫu của `Nam` có lịch ngày `2026-12-14` (hôm qua) vẫn chưa hủy. Có cho phép đặt lại lịch đó sang ngày mới `>= hôm nay` không? | **A.** Cho phép đặt lại mọi lịch chưa bị hủy sang ngày mới hợp lệ `>= hôm nay`.<br>**B.** Chặn đặt lại lịch gốc có ngày quá khứ. | **Chốt A** — Đúng kịch bản thực tế của lễ tân (*"khách quen hay họp lại y như lần trước"*) và phù hợp với dữ liệu mẫu hiện có trong `db.js`. |
| 9 | Trùng giờ vs giờ liền kề | Ở ngày mới, quy tắc xác định trùng giờ được tính như thế nào? Giờ liền kề (ví dụ `09:00–10:00` và `10:00–11:00`) có bị chặn không? | **A.** Dùng nửa khoảng `[start_time, end_time)`: trùng khi `other.start_time < end_time AND other.end_time > start_time` trên cùng phòng, cùng ngày, `cancelled_at IS NULL`. Giờ liền kề không trùng. Khi trùng trả `409` và giữ nguyên lịch gốc.<br>**B.** Chặn cả giờ liền kề (`<=` và `>=`). | **Chốt A** — Nhất quán tuyệt đối với `POST /api/bookings` và `PATCH /api/bookings/:id/reschedule` đang có trong `server/index.js`. |
| 10 | Múi giờ máy chủ | So sánh ngày hiện tại (`today`) dùng UTC hay ngày địa phương máy chủ? | **A.** Ngày địa phương máy chủ (`getFullYear/getMonth/getDate` định dạng `YYYY-MM-DD`).<br>**B.** Dùng `new Date().toISOString().slice(0, 10)` (UTC). | **Chốt A** — Tránh sai lệch 1 ngày khi máy chủ chạy ở múi giờ Việt Nam (UTC+7) vào buổi sáng sớm; `cancelled_at` vẫn dùng `toISOString()` như hệ thống hiện tại. |
| 11 | Vai trò UI so với API | Validation đặt ở UI hay API? | **A.** API là nguồn chân lý (validate đầy đủ mọi quy tắc và đảm bảo transaction); UI hỗ trợ kiểm tra sớm (`min`, thông báo nội tuyến, vô hiệu hóa nút khi đang gửi) để trải nghiệm mượt mà.<br>**B.** Chỉ validate ở UI. | **Chốt A** — Bảo vệ dữ liệu toàn vẹn ngay cả khi gọi trực tiếp API bằng công cụ khác hoặc nhiều yêu cầu đồng thời. |
| 12 | Tác động đến "Đổi giờ" và "Hủy lịch" | Có gộp endpoint "Đặt lại" vào `PATCH /api/bookings/:id/reschedule` hay tách riêng? | **A.** Giữ nguyên `PATCH /api/bookings/:id/reschedule` (Đổi giờ) và `PATCH /api/bookings/:id/cancel` (Hủy lịch); tạo endpoint riêng `PATCH /api/bookings/:id/rebook`.<br>**B.** Mở rộng `PATCH /api/bookings/:id/reschedule` nhận thêm `date`. | **Chốt A** — Giảm tối đa rủi ro hồi quy cho chức năng Đổi giờ hiện hữu, mã nguồn rõ trách nhiệm và dễ kiểm thử độc lập. |

---

## 4. Kết luận bước A

Mọi điểm mơ hồ trong tin nhắn lễ tân đã được phân tích, phân tách rõ nguồn và chốt phương án thống nhất, không mâu thuẫn với `AGENTS.md` và kiến trúc hiện tại. Sẵn sàng chuyển sang **Bước B – Viết Spec** tại `docs/specs/reschedule-booking.md`.
