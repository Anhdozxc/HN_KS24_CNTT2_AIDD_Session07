# Kiểm tra Spec ban đầu (Initial Spec Audit) – Ex04

- **Lớp:** HN-KS24-CNTT2
- **Tài liệu đối chiếu:**
  - Spec gốc: `ex04/docs/specs/booking-window.md`
  - Nguồn quyết định chính thức: `ex04/docs/team-answers.md`
- **Thời điểm thực hiện:** Thực hiện độc lập trước lượt agent reviewer.

## 1. Bảng phát hiện lỗi trong spec ban đầu

| STT | Câu trong spec | Loại (bỏ ngỏ / tự thêm / đổi điều đã chốt / thiếu) | Chốt lại thế nào |
|---|---|---|---|
| 1 | `- Làm: chỉ cho đặt trong khoảng một tháng tới; hiện lời báo khi vượt.` (Mục Phạm vi) | Đổi điều đã chốt; Thiếu | Đổi "một tháng tới" thành **tối đa 14 ngày kể từ hôm nay, tính cả ngày thứ 14** (từ hôm nay đến `hôm nay + 14 ngày`). Ghi rõ lời báo lỗi phải **nêu cụ thể ngày xa nhất còn được phép đặt**. |
| 2 | `- Không làm: hạn mức theo người; duyệt ngoại lệ.` (Mục Phạm vi) | Thiếu | Giữ hai nội dung không làm hiện có và **bổ sung bắt buộc**: không làm màn quản trị cấu hình số ngày. |
| 3 | `- Nếu muốn, thêm màn quản trị để đổi số ngày.` (Mục Phạm vi) | Tự thêm; Đổi điều đã chốt; Bỏ ngỏ | **Xóa khỏi phần làm** và đưa vào phần Không làm theo quyết định đã chốt: **"Không làm màn quản trị."** |
| 4 | `Khi đặt phòng với ngày quá xa hoặc ngày đã qua, web từ chối và báo lỗi phù hợp.` (Mục Hành vi) | Bỏ ngỏ; Thiếu | Làm rõ: (a) **Hôm nay đặt được**; ngày đã qua và ngày từ thứ 15 trở đi bị từ chối; (b) Không dùng cụm mơ hồ "báo lỗi phù hợp" — thông báo lỗi khi vượt giới hạn phải **ghi rõ ngày xa nhất còn được phép đặt**; (c) Không chỉ nói chung "web từ chối", phải khẳng định **máy chủ bắt buộc kiểm tra và từ chối**, giao diện chỉ hỗ trợ hiển thị/chặn sớm. |
| 5 | `Lịch đã đặt từ trước mà vượt giới hạn sẽ bị hủy hoặc giữ nguyên.` (Mục Hành vi) | Bỏ ngỏ | Chốt dứt khoát theo `team-answers.md`: **Lịch đã đặt từ trước được giữ nguyên, kể cả khi ngày đặt xa hơn 14 ngày.** Không tự động hủy hay sửa. |
| 6 | `- Ngày cuối cùng của khoảng cho phép có thể được tính hoặc không.` (Mục Trường hợp biên) | Bỏ ngỏ | Chốt dứt khoát: **Tính cả ngày thứ 14** kể từ hôm nay (`hôm nay + 14 ngày` đặt được; từ `hôm nay + 15 ngày` trở đi bị từ chối). |
| 7 | `- Đổi giờ một lịch không cần kiểm giới hạn vì ngày không đổi.` (Mục Trường hợp biên) | Tự thêm (chưa được chốt trong `team-answers.md`) | `team-answers.md` không đề cập trực tiếp tình huống đổi giờ. Không giữ như mặc định không có căn cứ; cần đưa vào **quyết định bổ sung** (ghi rõ nguồn là bổ sung): cho phép đổi giờ cùng ngày mà không áp lại giới hạn 14 ngày để nhất quán với quy tắc giữ nguyên lịch đã đặt từ trước và phạm vi chỉ giới hạn ngày đặt, miễn không đổi ngày sang ngày vượt hạn hoặc ngày đã qua. |
| 8 | `- Giới hạn được kiểm ở màn Đặt phòng.` (Mục Trường hợp biên) | Thiếu; Đổi điều đã chốt | Sửa thành: **Kiểm tra bắt buộc ở phía máy chủ (API)** với mọi yêu cầu đặt phòng, không phụ thuộc màn hình; giao diện màn Đặt phòng có thể kiểm sớm để báo nhanh cho người dùng nhưng máy chủ mới là nơi thực thi quyết định cuối cùng. |
| 9 | `1. Đặt một ngày trong khoảng cho phép thì thành công.` (Mục Tiêu chí nghiệm thu) | Thiếu | Chi tiết hóa thành các mốc biên kiểm thử được: đặt vào **hôm nay** thành công; đặt vào **ngày thứ 14** (`hôm nay + 14 ngày`) thành công. |
| 10 | `2. Đặt một ngày quá xa thì hệ thống xử lý hợp lý.` (Mục Tiêu chí nghiệm thu) | Bỏ ngỏ; Thiếu | Thay cụm mơ hồ "xử lý hợp lý" bằng kết quả kiểm chứng được: đặt vào **ngày thứ 15 trở đi** bị từ chối, không lưu lịch, trả lời báo **ghi rõ ngày xa nhất còn được phép đặt**. Đồng thời bổ sung các tiêu chí nghiệm thu bị thiếu: từ chối **ngày đã qua**, **giữ nguyên lịch cũ vượt 14 ngày**, và **máy chủ từ chối** khi gọi API trực tiếp bỏ qua giao diện. |

## 2. Phân biệt nội dung ĐÚNG trong spec ban đầu

Không phải toàn bộ spec gốc đều sai. Những nội dung sau đây là **đúng và cần giữ lại**:

1. **Mục Vấn đề:** `"Có người giữ chỗ trước cả quý rồi không dùng."` — phản ánh đúng lý do nghiệp vụ cần giới hạn khoảng ngày đặt trước.
2. **Mục Phạm vi – Không làm (một phần):** `"hạn mức theo người; duyệt ngoại lệ"` — đúng định hướng giữ phạm vi gọn, không mâu thuẫn với `team-answers.md` (chỉ cần bổ sung thêm "màn quản trị").
3. **Mục Hành vi (một phần):** Từ chối đặt phòng đối với **ngày đã qua** — phù hợp với câu `"Ngày đã qua thì không."` trong `team-answers.md`.
4. **Cấu trúc 5 phần của spec:** `Vấn đề`, `Phạm vi`, `Hành vi`, `Trường hợp biên`, `Tiêu chí nghiệm thu` — đầy đủ khung tài liệu cần giữ nguyên khi viết lại.

## 3. Đối chiếu đủ 8 điểm bắt buộc

| Điểm cần đối chiếu | Trạng thái trong spec gốc | Kết luận đối chiếu với `team-answers.md` |
|---|---|---|
| 1. Giới hạn 1 tháng hay 14 ngày | Ghi "một tháng tới" | **Sai / Đổi điều đã chốt** — phải là **14 ngày kể từ hôm nay**. |
| 2. Ngày thứ 14 có được tính không | Ghi "có thể được tính hoặc không" | **Bỏ ngỏ** — đã chốt **tính cả ngày thứ 14**. |
| 3. Hôm nay và ngày đã qua | Chỉ nhắc từ chối "ngày đã qua"; không nêu rõ hôm nay đặt được | **Thiếu** khẳng định rõ **hôm nay đặt được**; phần từ chối ngày đã qua là **đúng**. |
| 4. Lịch đã đặt trước vượt giới hạn | Ghi "bị hủy hoặc giữ nguyên" | **Bỏ ngỏ** — đã chốt **giữ nguyên**, kể cả xa hơn 14 ngày. |
| 5. Kiểm tra tại frontend và backend | Chỉ ghi "web từ chối" và "kiểm ở màn Đặt phòng" | **Thiếu / Đổi điều đã chốt** — bắt buộc **máy chủ từ chối**, không chỉ chặn trên màn hình. |
| 6. Nội dung thông báo lỗi | Ghi chung "hiện lời báo khi vượt", "báo lỗi phù hợp" | **Bỏ ngỏ / Thiếu** — phải **ghi rõ ngày xa nhất còn đặt được**. |
| 7. Màn quản trị | Ghi "Nếu muốn, thêm màn quản trị để đổi số ngày" | **Tự thêm / Đổi điều đã chốt / Bỏ ngỏ** — đã chốt **không làm màn quản trị**. |
| 8. Đổi giờ khi ngày không đổi | Ghi "không cần kiểm giới hạn vì ngày không đổi" | **Tự thêm (chưa có trong `team-answers.md`)** — cần tách riêng thành **quyết định bổ sung** và giải thích lý do nhất quán. |
