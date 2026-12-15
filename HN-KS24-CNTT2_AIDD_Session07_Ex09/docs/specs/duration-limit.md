# Spec: Giới hạn thời lượng một lịch (Cập nhật theo phòng)

## Vấn đề
Có người giữ phòng cả ngày rồi chỉ dùng một tiếng. Tuy nhiên, Phòng Mai thường dùng cho đào tạo nên cần thời lượng tối đa dài hơn hai phòng còn lại, đồng thời không làm ảnh hưởng các lịch đã đặt trước đó.

## Phạm vi
- **Làm:**
  - Áp dụng giới hạn thời lượng theo từng phòng cho cả **đặt lịch mới** (`POST /api/bookings`) và **đổi giờ lịch** (`PATCH /api/bookings/:id/reschedule`):
    | Phòng | Thời lượng tối thiểu | Thời lượng tối đa |
    |---|---:|---:|
    | Phòng Sen | 15 phút | 2 giờ (120 phút) |
    | Phòng Trúc | 15 phút | 2 giờ (120 phút) |
    | Phòng Mai | 15 phút | 4 giờ (240 phút) |
  - Kiểm tra và từ chối bắt buộc tại **máy chủ (backend)** trước khi ghi hay cập nhật bất kỳ bản ghi nào; không phụ thuộc kiểm tra phía giao diện.
  - Giữ nguyên toàn bộ các lịch đã đặt từ trước khi áp dụng quy tắc mới.
- **Không làm:**
  - Hạn mức theo người dùng.
  - Tự động hủy, sửa hoặc xóa các lịch đã tồn tại trong cơ sở dữ liệu.
  - Màn hình quản trị cấu hình thời lượng từng phòng.

## Hành vi
1. **Đặt lịch mới:**
   - Máy chủ tra cứu phòng theo `roomId`, tính thời lượng `endTime - startTime`.
   - Nếu nhỏ hơn 15 phút: từ chối (HTTP `400`), không lưu lịch, báo lỗi `"Mỗi lịch cần dài ít nhất 15 phút"`.
   - Nếu lớn hơn giới hạn tối đa của phòng (4 giờ với Phòng Mai; 2 giờ với Phòng Sen, Phòng Trúc): từ chối (HTTP `400`), không lưu lịch, báo lỗi ghi rõ tên phòng và giới hạn tối đa (ví dụ `"Phòng Mai chỉ cho đặt tối đa 4 giờ"`, `"Phòng Sen chỉ cho đặt tối đa 2 giờ"`).
   - Nếu hợp lệ và không trùng lịch: tạo lịch thành công (HTTP `201`).
2. **Đổi giờ lịch:**
   - Máy chủ tìm lịch đang hoạt động (`cancelled_at IS NULL`) và phòng tương ứng.
   - Kiểm tra thời lượng mới theo đúng quy tắc của phòng **trước** khi kiểm tra/cập nhật giao dịch cơ sở dữ liệu.
   - Nếu thời lượng không hợp lệ (dưới 15 phút hoặc vượt trần của phòng): từ chối (HTTP `400`), báo rõ giới hạn; **không hủy lịch cũ, không tạo lịch mới**, giữ nguyên ID, ngày giờ và trạng thái lịch cũ.
   - Nếu hợp lệ và không trùng lịch: đánh dấu hủy lịch cũ (`cancelled_at`) và tạo lịch mới trong cùng giao dịch (HTTP `200`).
3. **Bảo toàn lịch đã đặt từ trước *(bao gồm quyết định bổ sung tại `docs/change-decisions.md`)*:**
   - Không tự động thay đổi hay hủy các lịch đã có sẵn khi triển khai quy tắc mới.
   - Nếu người dùng chủ động gửi yêu cầu đổi giờ đối với một lịch đã có, yêu cầu mới được kiểm tra theo quy tắc hiện hành của phòng; khi bị từ chối, lịch cũ vẫn giữ nguyên.

## Trường hợp biên
- Phòng Mai đặt đúng `08:00–12:00` (240 phút): **hợp lệ**.
- Phòng Mai đặt `08:00–12:01` (241 phút): **từ chối**.
- Phòng Sen và Phòng Trúc đặt đúng `09:00–11:00` (120 phút): **hợp lệ**.
- Phòng Sen và Phòng Trúc đặt hoặc đổi giờ thành `09:00–11:01` (121 phút): **từ chối**, lịch cũ còn nguyên nếu là đổi giờ.
- Mọi phòng đặt hoặc đổi giờ thành `09:00–09:15` (15 phút): **hợp lệ**.
- Mọi phòng đặt hoặc đổi giờ thành `09:00–09:14` (14 phút): **từ chối**, lịch cũ còn nguyên nếu là đổi giờ.
- Định dạng giờ không hợp lệ hoặc `endTime <= startTime` hoặc `roomId` không tồn tại: **từ chối** (HTTP `400`), không ghi dữ liệu.
- Lịch đã tồn tại trước quy tắc mới vẫn hiển thị và giữ nguyên dữ liệu trong cơ sở dữ liệu.

## Tiêu chí nghiệm thu
1. **Phòng Mai – Đặt mới 4 giờ:** Đặt Phòng Mai `08:00–12:00` (240 phút) -> thành công (HTTP `201`).
2. **Phòng Mai – Đặt mới 4 giờ 1 phút:** Đặt Phòng Mai `08:00–12:01` (241 phút) -> bị từ chối (HTTP `400`), báo rõ giới hạn 4 giờ, không tạo lịch.
3. **Phòng Sen – Đặt mới 2 giờ / 2 giờ 1 phút:** Đặt `09:00–11:00` thành công; đặt `09:00–11:01` bị từ chối (HTTP `400`), báo rõ giới hạn 2 giờ.
4. **Phòng Trúc – Giới hạn 2 giờ:** Đặt/đổi giờ 2 giờ thành công; đặt/đổi giờ 2 giờ 1 phút bị từ chối (HTTP `400`).
5. **Giới hạn tối thiểu 15 phút:** Đặt/đổi giờ 15 phút thành công; đặt/đổi giờ 14 phút bị từ chối (HTTP `400`) ở mọi phòng.
6. **Phòng Sen – Đổi giờ 2 giờ 1 phút:** Đổi giờ một lịch đang hoạt động của Phòng Sen sang thời lượng 2 giờ 1 phút -> bị từ chối (HTTP `400`), lịch cũ giữ nguyên ID, ngày giờ và `cancelled_at = null`, không tạo lịch mới.
7. **Đổi giờ hợp lệ:** Đổi giờ lịch Phòng Mai sang 4 giờ thành công; đổi giờ lịch Phòng Sen sang 2 giờ thành công; lịch cũ được gắn `cancelled_at` và tạo lịch mới.
8. **Lịch cũ giữ nguyên:** Lịch đã tồn tại từ trước không bị tự động hủy hoặc sửa đổi khi hệ thống khởi động và vận hành theo quy tắc mới.
