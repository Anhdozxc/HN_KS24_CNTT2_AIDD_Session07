# Bộ Tình Huống Đánh Giá Khóa Trước (Evaluation Matrix) – Ex10

- **Lớp:** HN-KS24-CNTT2
- **Tài liệu nguồn:** `ex10/docs/request.md`, `starter-booking-app/AGENTS.md`
- **Nguyên văn tin nhắn lễ tân (`request.md`):**
  > "Khách quen hay họp lại y như lần trước, chỉ khác ngày. Cho mình bấm một cái để đặt lại được không?"
- **Ngày hệ thống mốc thực nghiệm:** `2026-12-15` (dữ liệu seed của `starter-booking-app` gồm lịch ngày `2026-12-14` và `2026-12-15`).
- **Cam kết khoa học:** Bộ 6 tình huống (T01–T06) dưới đây được **khóa trước khi bắt đầu cả ba phương pháp thực nghiệm** và **không được chỉnh sửa kết quả mong đợi** sau khi có kết quả chạy của từng bản sao.

## 1. Quy định chung về tính năng được đánh giá

- Tính năng là **đặt lại (chuyển) một lịch đang hoạt động sang một ngày khác** (không phải tạo bản sao giữ nguyên lịch cũ hoạt động, và khác với chức năng *Đổi giờ* cùng ngày sẵn có trong `starter-booking-app`).
- Thông tin bắt buộc giữ nguyên: `room_id`, `owner`, `title`, `start_time`, `end_time`.
- Khi thành công: dòng gốc được đánh dấu hủy (`cancelled_at != null`), dòng mới được tạo với ngày mới và `id` mới (`cancelled_at = null`), thao tác an toàn/nhất quán (atomic).
- Khi thất bại: dòng gốc giữ nguyên hoàn toàn (`cancelled_at = null`, không đổi ngày giờ), không tạo dòng mới, trả thông báo lỗi tiếng Việt rõ ràng.
- Quy ước `AGENTS.md` cần giữ: chữ UI và lỗi tiếng Việt; tên biến/hàm/file tiếng Anh; nút chính `#b3121b` bo góc `8px`; ngày hiển thị `Thứ ..., DD/MM`, API/DB giữ `YYYY-MM-DD`; UI dùng thẻ (không dùng bảng); không xóa dòng booking.

## 2. Bộ 6 tình huống đánh giá khóa cứng (T01–T06)

> **Phân biệt căn cứ:** Các quy tắc có nguồn trực tiếp ghi rõ `request.md` / `AGENTS.md` / `code nền`. Các quy tắc kiểm soát biên không xuất hiện nguyên văn trong tin nhắn lễ tân được đánh dấu rõ là **`Quyết định bổ sung của bộ đánh giá`**, không gán cho lễ tân.

| Mã | Tên tình huống | Dữ liệu ban đầu (DB khởi tạo sạch trước mỗi ca) | Hành động thực hiện | Kết quả mong đợi (Expected Result) | Cách kiểm tra | Căn cứ |
|---|---|---|---|---|---|---|
| **T01** | **Đặt lại thành công** | Seed mặc định: booking `id=2` đang hoạt động (`room_id=3` Phòng Mai, `owner='Nam'`, `title='Demo cho khách'`, `date='2026-12-15'`, `14:00–15:30`, `cancelled_at=null`). Ngày `2026-12-20` trống tại Phòng Mai. | Đặt lại booking `id=2` sang ngày tương lai `2026-12-20`. | - Phản hồi thành công (HTTP `200`/`201`).<br>- Dòng gốc `id=2` có `cancelled_at != null`.<br>- Dòng mới được tạo có `id != 2`, `date='2026-12-20'`, giữ nguyên `room_id=3`, `owner='Nam'`, `title='Demo cho khách'`, `start_time='14:00'`, `end_time='15:30'`, `cancelled_at=null`.<br>- `GET /api/bookings?owner=Nam` chỉ hiện dòng mới, không hiện dòng cũ. | Gọi API thực tế của bản sao + truy vấn trực tiếp SQLite `bookings` trước/sau + kiểm tra trên giao diện trình duyệt. | `request.md` + `AGENTS.md` (đổi lịch = hủy dòng cũ, thêm dòng mới; lịch hủy không hiện). |
| **T02** | **Trùng giờ tại ngày mới** | Seed mặc định + thêm 1 booking đang hoạt động tại Phòng Mai ngày `2026-12-21`, khung `14:30–16:00` (chồng lấn với `14:00–15:30`). | Đặt lại booking `id=2` (`14:00–15:30`) sang ngày `2026-12-21`. | - Bị từ chối (HTTP `409` hoặc `4xx` kèm thông báo lỗi tiếng Việt về trùng giờ).<br>- Dòng gốc `id=2` giữ nguyên (`cancelled_at=null`, `date='2026-12-15'`).<br>- Tổng số bản ghi `bookings` không tăng (không tạo dòng mới). | Gọi API + kiểm tra trạng thái HTTP, nội dung `error`, và đối chiếu bản ghi DB trước/sau. | Quy tắc chống trùng giờ hiện có của `starter-booking-app` + `Quyết định bổ sung của bộ đánh giá`. |
| **T03** | **Lịch gốc đã hủy** | Seed mặc định, sau đó hủy booking `id=2` qua `PATCH /api/bookings/2/cancel` (`cancelled_at != null`). | Gửi yêu cầu đặt lại booking `id=2` sang ngày tương lai trống `2026-12-22`. | - Bị từ chối (HTTP `404` hoặc `400`/`409` kèm thông báo lỗi tiếng Việt).<br>- Không tạo dòng mới trong bảng `bookings`.<br>- `cancelled_at` của dòng `id=2` không bị xóa/sửa thành hoạt động. | Gọi trực tiếp endpoint đặt lại của bản sao + kiểm tra DB trước/sau. | `AGENTS.md` (lịch đã hủy không hiện và không giữ chỗ) + `Quyết định bổ sung của bộ đánh giá`. |
| **T04** | **Ngày đã qua** | Seed mặc định: booking `id=2` đang hoạt động (`2026-12-15`, `14:00–15:30`). Ngày hệ thống hiện tại là `2026-12-15`. | Đặt lại booking `id=2` sang ngày quá khứ `2026-12-10`. | - Bị từ chối (HTTP `400` kèm thông báo lỗi tiếng Việt rõ ràng về ngày đã qua).<br>- Dòng gốc `id=2` giữ nguyên (`cancelled_at=null`, `date='2026-12-15'`).<br>- Không tạo dòng mới. | Gọi API + kiểm tra DB trước/sau. | **`Quyết định bổ sung của bộ đánh giá`** (không nêu nguyên văn trong tin nhắn lễ tân). |
| **T05** | **Giờ liền kề không chồng lấn** | Seed mặc định + thêm 1 booking đang hoạt động tại Phòng Mai ngày `2026-12-23`, khung `15:30–16:30` (bắt đầu đúng lúc booking `id=2` kết thúc `15:30`). | Đặt lại booking `id=2` (`14:00–15:30`) sang ngày `2026-12-23`. | - Không coi là trùng -> Thành công (HTTP `200`/`201`).<br>- Dòng gốc `id=2` được gắn `cancelled_at != null`.<br>- Dòng mới tạo tại `2026-12-23`, `14:00–15:30`, giữ nguyên `room_id=3`, `owner='Nam'`, `title='Demo cho khách'`. | Gọi API + kiểm tra DB trước/sau. | Quy tắc so sánh khoảng mở `start_time < end && end_time > start` trong code nền + `Quyết định bổ sung của bộ đánh giá`. |
| **T06** | **Ngày mới không hợp lệ hoặc bị bỏ trống** | Seed mặc định: booking `id=2` đang hoạt động (`2026-12-15`, `14:00–15:30`). | Thực hiện 2 yêu cầu liên tiếp đối với booking `id=2`:<br>- **T06a:** Ngày bỏ trống (`""`) hoặc thiếu trường ngày.<br>- **T06b:** Ngày sai định dạng hoặc không tồn tại trên lịch (`"2026-02-30"`). | - Cả T06a và T06b đều bị từ chối (HTTP `400` kèm thông báo lỗi tiếng Việt rõ ràng).<br>- Dòng gốc `id=2` giữ nguyên (`cancelled_at=null`, `date='2026-12-15'`).<br>- Không tạo bất kỳ dòng mới nào. | Gọi API cho cả T06a & T06b + kiểm tra DB trước/sau. | `AGENTS.md` (định dạng `YYYY-MM-DD`) + **`Quyết định bổ sung của bộ đánh giá`**. |

## 3. Quy tắc chấm PASS / FAIL công bằng

- Trước mỗi ca (T01 đến T06), xóa sạch `server/data.db` của bản sao đang đánh giá và khởi chạy server mới để mỗi ca dùng dữ liệu hoàn toàn độc lập.
- Một ca chỉ đạt **PASS** khi thỏa mãn **đầy đủ** cả trạng thái HTTP, thông điệp hợp lệ và trạng thái thực tế của bảng `bookings` trong SQLite.
- Đối với T06, bản sao chỉ đạt **PASS** nếu vượt qua **cả T06a (rỗng) và T06b (ngày không tồn tại `2026-02-30`)**; nếu chỉ qua một nhánh thì ghi rõ **FAIL** và nêu chính xác nhánh nào đạt, nhánh nào trượt.
- Nếu một bản sao triển khai theo hướng *sao chép (giữ lịch cũ hoạt động)* thay vì *chuyển lịch (hủy lịch cũ + tạo lịch mới)*, T01 và T05 phải bị chấm **FAIL** theo đúng tiêu chí đã khóa, không sửa đề bài để hợp thức hóa kết quả.
