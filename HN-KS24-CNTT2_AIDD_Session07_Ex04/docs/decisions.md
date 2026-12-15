# Bảng Chốt Quyết Định Nghiệp Vụ (Decisions) – Ex04

- **Lớp:** HN-KS24-CNTT2
- **Tài liệu nguồn chính thức:** `ex04/docs/team-answers.md`

Tài liệu này tách bạch rõ hai nhóm quyết định:
1. **Quyết định chính thức** lấy trực tiếp từ `ex04/docs/team-answers.md`.
2. **Quyết định bổ sung** do người hoàn thiện spec tự chốt nhất quán cho các tình huống chưa được `team-answers.md` nêu rõ (không gán là quyết định đã có của team).

---

## 1. Quyết định chính thức từ `ex04/docs/team-answers.md`

| Mã | Quyết định chính thức | Căn cứ nguồn |
|---|---|---|
| D01 | Chỉ cho phép đặt phòng xa nhất **14 ngày kể từ hôm nay**, **tính cả ngày thứ 14** (`hôm nay` đến `hôm nay + 14 ngày`). Từ ngày thứ 15 trở đi bị từ chối. | `ex04/docs/team-answers.md` dòng 3 |
| D02 | **Hôm nay đặt được.** | `ex04/docs/team-answers.md` dòng 4 |
| D03 | **Ngày đã qua không được đặt.** | `ex04/docs/team-answers.md` dòng 4 |
| D04 | **Lịch đã đặt từ trước được giữ nguyên**, kể cả khi ngày đặt xa hơn 14 ngày. Không tự động hủy hay sửa lịch cũ. | `ex04/docs/team-answers.md` dòng 5 |
| D05 | **Máy chủ phải kiểm tra và từ chối** yêu cầu không hợp lệ, không chỉ chặn trên màn hình giao diện. | `ex04/docs/team-answers.md` dòng 6 |
| D06 | **Thông báo lỗi khi vượt giới hạn phải ghi rõ ngày xa nhất còn được phép đặt** (tức `hôm nay + 14 ngày`). | `ex04/docs/team-answers.md` dòng 7 |
| D07 | **Không làm màn quản trị** (không làm giao diện cấu hình/đổi số ngày giới hạn). | `ex04/docs/team-answers.md` dòng 8 |

---

## 2. Quyết định bổ sung (tự chốt nhất quán, chưa có trong `team-answers.md`)

> Các mục dưới đây là **quyết định bổ sung** để đóng kín các điểm biên mà reviewer phát hiện, giúp bản spec không còn câu bỏ ngỏ. Không được hiểu nhầm là nội dung nguyên văn của `team-answers.md`.

| Mã | Tình huống chưa nêu rõ | Quyết định bổ sung | Lý do nhất quán |
|---|---|---|---|
| S01 | **Đổi giờ của một lịch đã có khi ngày không đổi** (kể cả lịch cũ đã đặt từ trước có ngày > 14 ngày) | **Không áp đặt lại giới hạn 14 ngày** khi thao tác chỉ đổi khung giờ trong cùng ngày đã đặt (với điều kiện ngày đó không bị đổi sang ngày đã qua hoặc ngày vượt hạn). Ngược lại, nếu hệ thống có thao tác **đổi ngày** sang một ngày mới thì ngày mới bắt buộc phải nằm trong khoảng từ hôm nay đến `hôm nay + 14 ngày`. | Nhất quán với D04 (giữ nguyên lịch đã đặt trước) và đúng phạm vi giới hạn *ngày đặt phòng trước*, tránh khóa người dùng không sửa được giờ của lịch cũ hợp lệ đã được giữ nguyên. |
| S02 | **Mốc tính `"hôm nay"` và múi giờ** | Ngày `"hôm nay"` và mốc `hôm nay + 14 ngày` được tính theo **ngày dương lịch theo múi giờ máy chủ** (tính theo ngày `YYYY-MM-DD`, không tính theo giờ phút trong ngày khi xét biên ngày; mọi khung giờ trong ngày thứ 14 đều hợp lệ về mặt giới hạn ngày). | Đảm bảo D05 (máy chủ là nguồn chân lý duy nhất) và tránh sai lệch 1 ngày khi đồng hồ trình duyệt người dùng bị lệch múi giờ. |
| S03 | **Thông báo lỗi khi đặt ngày đã qua và định dạng ngày hiển thị** | Khi đặt ngày vượt quá 14 ngày: thông báo lỗi bắt buộc ghi rõ ngày xa nhất còn đặt được theo định dạng dễ đọc nhất quán với ứng dụng (ví dụ `DD/MM/YYYY`, kèm thông điệp rõ ràng như `"Chỉ được đặt phòng tối đa trước 14 ngày (đến hết ngày DD/MM/YYYY)."`). Khi đặt ngày đã qua: từ chối và báo rõ `"Không thể đặt phòng cho ngày đã qua."` (có thể kèm khoảng ngày hợp lệ từ hôm nay đến `hôm nay + 14 ngày`). | Cụ thể hóa D03 và D06 để dev và QA có tiêu chuẩn kiểm thử rõ ràng cho cả hai nhánh lỗi. |
| S04 | **Vai trò kiểm tra trên màn Đặt phòng (UI)** | Màn hình Đặt phòng có thể hỗ trợ hiển thị giới hạn ngày hoặc kiểm tra sớm để người dùng biết ngay, nhưng **không thay thế** việc kiểm tra tại máy chủ. | Làm rõ quan hệ FE/BE theo D05 mà không mở rộng thêm tính năng phức tạp. |
| S05 | **Giữ nguyên các mục Không làm sẵn có từ spec gốc** | Giữ `"hạn mức theo người; duyệt ngoại lệ"` bên cạnh `"màn quản trị"` trong mục `Không làm`; đồng thời ghi rõ spec áp dụng cho lượt đặt phòng theo từng ngày đơn lẻ (không mở rộng sang đặt định kỳ/nhiều ngày liên tiếp). | Khóa chặt phạm vi, tránh phình tính năng khi triển khai. |
