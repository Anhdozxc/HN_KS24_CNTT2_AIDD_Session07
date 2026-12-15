# Biên bản rà soát đặc tả (Spec Review)

- **Tài liệu được rà soát**: `docs/specs/reschedule-booking.md` (`SPEC-REBOOK-01`)
- **Tài liệu đối chiếu**: `ex10/docs/request.md`, `starter-booking-app/AGENTS.md`, `docs/clarification-log.md`, mã nguồn `starter-booking-app/`
- **Kết quả sau chỉnh sửa**: **ĐẠT (Approved)** — đủ điều kiện chuyển sang Bước D (Lập Plan).

---

## 1. Bảng kiểm tiêu chí rà soát

| Hạng mục kiểm tra | Trạng thái | Ghi chú kiểm chứng |
|---|---|---|
| Đủ 10 phần bắt buộc theo quy trình | Đạt | Đầy đủ Mục 1 -> Mục 10: Mục tiêu, Phạm vi, Dữ liệu được giữ lại, Trạng thái booking, Quy tắc ngày, Quy tắc trùng giờ, Hành vi khi thành công, Hành vi khi thất bại, Những điều không làm, Acceptance criteria. |
| Khớp yêu cầu gốc & `clarification-log.md` | Đạt | Chuyển lịch sang ngày mới (hủy dòng cũ, tạo dòng mới), giữ nguyên phòng, người đặt, nội dung, giờ bắt đầu, giờ kết thúc. |
| Không mâu thuẫn `AGENTS.md` | Đạt | Tiếng Việt cho UI/lỗi, tiếng Anh cho mã nguồn; nút chính `#b3121b` bo góc `8px`; ngày UI `Thứ ..., DD/MM`, API/DB `YYYY-MM-DD`; trình bày dạng thẻ không dùng bảng; không xóa dòng booking; lịch đã hủy không hiện và không giữ chỗ; hủy lịch vẫn hỏi xác nhận. |
| Nhất quán giữa Backend và Frontend | Đạt | Hợp đồng JSON (`{ date }` -> `{ ok, booking, cancelledBookingId }`), quy tắc ngày địa phương và quy tắc thông điệp khớp giữa Mục 2, 5, 7, 8. |
| Bao phủ tình huống biên (Edge cases) | Đạt (sau cập nhật) | Đã rà soát và bổ sung 6 điểm biên chi tiết dưới đây. |
| Tính kiểm thử được (Testability) | Đạt | Toàn bộ 9 Acceptance Criteria (`AC-01` -> `AC-09`) có đầu vào, mã HTTP, cấu trúc phản hồi và bất biến SQLite đo lường được bằng test tự động. |

---

## 2. Các phát hiện khi rà soát và cập nhật đã áp dụng vào Spec

Trong quá trình phản biện bản nháp đầu của `docs/specs/reschedule-booking.md`, phát hiện **6 điểm cần làm rõ/siết chặt** và đã cập nhật trực tiếp vào Spec:

1. **Năm nhuận trong kiểm tra lịch Gregory (Mục 5.3)**
   - *Phát hiện*: Bản nháp nêu `2026-02-29` bị từ chối nhưng chưa xác nhận hành vi đối với năm nhuận hợp lệ trong tương lai.
   - *Cập nhật*: Bổ sung rõ ngày `2028-02-29` (năm nhuận hợp lệ) phải được chấp nhận, bảo đảm cài đặt kiểm tra lịch Gregory đúng tổng quát thay vì cấm cứng ngày 29/02.

2. **Nhất quán mã lỗi cho `:id = 0` so với `:id` không phải số (Mục 8.1 & AC-05)**
   - *Phát hiện*: Dòng 1 bảng lỗi ghi *"không phải số nguyên dương -> `404` `'Không tìm thấy'`"*, dễ xung đột với regex `/^\/api\/bookings\/(\d+)\/rebook$/` khi `:id = 0`.
   - *Cập nhật*: Chuẩn hóa rõ trong Bảng 8.1 và AC-05: đường dẫn không khớp chữ số -> `404 "Không tìm thấy"`; `:id` là số nhưng không có trong DB (gồm `0` và `99999`) -> `404 "Không tìm thấy lịch đặt phòng"`.

3. **Chống gửi trùng / gọi lại trên cùng ID cũ (Mục 4 & AC-05)**
   - *Phát hiện*: Chưa nêu tường minh trường hợp bấm đúp hoặc retry yêu cầu thứ hai trên cùng `oldId` ngay sau khi yêu cầu đầu đã chuyển lịch thành công.
   - *Cập nhật*: Bổ sung rõ yêu cầu lần 2 trên `oldId` bị từ chối bằng `409 "Không thể đặt lại lịch đã bị hủy"`, ngăn tạo bản sao lịch; đồng thời phía UI vô hiệu hóa (`disabled`) input và các nút trong form Đặt lại khi đang gửi request.

4. **Hành vi hiển thị nút chính trên thẻ khi mở form Đặt lại (Mục 2.2)**
   - *Phát hiện*: Chưa chỉ rõ nút **Đặt lại** trên đầu thẻ dùng lớp `.btn-primary` hay `.btn-secondary` và có ẩn nhóm nút hành động đầu thẻ khi form Đặt lại đang mở hay không.
   - *Cập nhật*: Quy định rõ nút **Đặt lại** ở đầu thẻ dùng `.btn-primary` (`#b3121b`, bo góc `8px`); khi bấm mở form Đặt lại thì ẩn nhóm nút đầu thẻ (giống **Đổi giờ**), đóng mọi trạng thái đang mở khác, giúp tại mọi thời điểm mỗi thẻ chỉ hiển thị đúng một nút hành động chính, sạch sẽ và nhất quán.

5. **Thứ tự kiểm tra fail-fast trước transaction (Mục 8.1)**
   - *Phát hiện*: Cần làm rõ nguyên tắc ưu tiên khi một request vừa có `date` không hợp lệ vừa trỏ vào lịch đã hủy hoặc không tồn tại.
   - *Cập nhật*: Khẳng định rõ nguyên tắc **fail-fast**: kiểm tra JSON, định dạng ngày, lịch Gregory và ngày quá khứ trước khi mở transaction DB; sau đó mới kiểm tra tồn tại ID, trạng thái `cancelled_at`, trùng ngày gốc và trùng giờ bên trong transaction.

6. **Quy ước dấu chấm câu trong thông báo lỗi API vs UI (Mục 8.1)**
   - *Phát hiện*: Thông báo lỗi Backend không có dấu chấm cuối trong khi thông báo validate sớm của Frontend trong `MyBookings.jsx` có dấu chấm cuối.
   - *Cập nhật*: Ghi chú tường minh quy ước này để đồng bộ hoàn toàn với mã nguồn hiện có ở cả hai tầng.

---

## 3. Kết luận rà soát

- Không còn yêu cầu mơ hồ hay xung đột nội tại trong `docs/specs/reschedule-booking.md`.
- Không có bất kỳ chỉnh sửa mã nguồn ứng dụng nào ở Bước B và Bước C.
- Phê duyệt đặc tả `SPEC-REBOOK-01` để chuyển sang **Bước D – Lập Plan** (`docs/plan.md`).
