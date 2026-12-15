# Quyết Định Thay Đổi Yêu Cầu (Change Decisions) – Ex09

- **Lớp:** HN-KS24-CNTT2
- **Nguồn yêu cầu thay đổi:** `ex09/app/docs/change-request.md`
- **Nguyên văn tin nhắn chị Linh:**
  > "Phòng Mai hay dùng cho đào tạo, cho đặt tối đa 4 tiếng. Hai phòng kia vẫn 2 tiếng. Mấy lịch đã đặt rồi thì thôi, đừng đụng vào."

## 1. Bảng so sánh quy tắc trước và sau thay đổi

| Hạng mục | Quy tắc trước (spec cũ) | Quy tắc sau (spec mới) |
|---|---|---|
| Phòng Sen (`id=1`) | Tối thiểu 15 phút – Tối đa 2 giờ (120 phút) | Tối thiểu 15 phút – Tối đa **2 giờ** (120 phút) |
| Phòng Trúc (`id=2`) | Tối thiểu 15 phút – Tối đa 2 giờ (120 phút) | Tối thiểu 15 phút – Tối đa **2 giờ** (120 phút) |
| Phòng Mai (`id=3`) | Tối thiểu 15 phút – Tối đa 2 giờ (120 phút) | Tối thiểu 15 phút – Tối đa **4 giờ** (240 phút) |
| Áp dụng cho đặt mới (`POST /api/bookings`) | Có kiểm tra chung 15 phút – 2 giờ | Có kiểm tra theo đúng giới hạn từng phòng ở máy chủ |
| Áp dụng cho đổi giờ (`PATCH /api/bookings/:id/reschedule`) | Spec ghi có nhưng code nền bị thiếu kiểm tra | Bắt buộc kiểm tra theo đúng giới hạn từng phòng ở máy chủ trước khi thay đổi dữ liệu |
| Lịch đã đặt trước khi áp dụng quy tắc mới | Không sửa lịch cũ | Giữ nguyên hoàn toàn, không tự động hủy hay chỉnh sửa |
| Nơi thực thi có thẩm quyền | Máy chủ (chưa đầy đủ ở luồng đổi giờ) | Máy chủ (backend) bắt buộc thực thi cho cả đặt mới và đổi giờ |

## 2. Phân tách yêu cầu có nguồn và quyết định nghiệp vụ bổ sung

### A. Yêu cầu trực tiếp từ tin nhắn chị Linh và spec gốc
1. **Phòng Mai** được đặt tối đa **4 giờ** (240 phút), tối thiểu vẫn **15 phút**.
2. **Phòng Sen** và **Phòng Trúc** giữ nguyên tối đa **2 giờ** (120 phút), tối thiểu **15 phút**.
3. **Không đụng vào các lịch đã đặt rồi**: khi triển khai quy tắc mới, không tự động hủy, sửa giờ hay thay đổi dữ liệu các bản ghi booking đã tồn tại trong cơ sở dữ liệu.
4. Giới hạn tiếp tục áp dụng cho cả **đặt lịch mới** và **đổi giờ lịch** (kế thừa từ spec gốc).

### B. Quyết định nghiệp vụ bổ sung (không gán là nguyên văn của chị Linh)
1. **Khi người dùng chủ động đổi giờ một lịch cũ đã tồn tại:**
   - Thao tác đổi giờ mới do người dùng chủ động gửi lên bắt buộc được kiểm tra theo **quy tắc đang có hiệu lực của phòng tương ứng** (15 phút – 4 giờ với Phòng Mai; 15 phút – 2 giờ với Phòng Sen và Phòng Trúc).
   - Nếu thao tác đổi giờ bị từ chối vì vi phạm thời lượng (hoặc trùng giờ), **bản ghi lịch cũ, ID, ngày giờ và trạng thái hoạt động (`cancelled_at IS NULL`) phải giữ nguyên tuyệt đối**, không được hủy lịch cũ và không tạo dòng mới.
   - *Lý do:* Bảo vệ trọn vẹn ý "không đụng vào lịch đã đặt rồi" đồng thời bịt triệt để lỗ hổng lách giới hạn qua API đổi giờ đã phát hiện ở bước baseline.
2. **Xác định giới hạn phòng theo tên phòng từ cơ sở dữ liệu (`rooms`):**
   - Máy chủ tra cứu phòng từ bảng `rooms` theo `room_id` (hỗ trợ cả `roomId` dạng số và chuỗi từ form frontend). Nếu `room_id` không tồn tại, máy chủ trả lỗi `400` thay vì rơi vào lỗi cơ sở dữ liệu hoặc áp sai giới hạn.
   - Phòng không nằm trong danh sách ngoại lệ riêng sẽ dùng giới hạn mặc định là 2 giờ (120 phút).
3. **Nội dung lời báo lỗi từ máy chủ:**
   - Dưới 15 phút: `"Mỗi lịch cần dài ít nhất 15 phút"`.
   - Vượt giới hạn tối đa: nêu rõ tên phòng và giới hạn tối đa của phòng đó (ví dụ: `"Phòng Mai chỉ cho đặt tối đa 4 giờ"`, `"Phòng Sen chỉ cho đặt tối đa 2 giờ"`, `"Phòng Trúc chỉ cho đặt tối đa 2 giờ"`).
