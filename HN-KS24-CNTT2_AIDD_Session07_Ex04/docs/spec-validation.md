# Kiểm Chứng Spec Sau Khi Sửa (Spec Validation & Diff) – Ex04

- **Lớp:** HN-KS24-CNTT2
- **Spec hoàn thiện:** `docs/specs/booking-window.md`
- **Nguồn đối chiếu:** `ex04/docs/team-answers.md` và `docs/decisions.md`

## 1. Checklist đối chiếu toàn bộ điều đã chốt

| STT | Điều đã chốt | Vị trí trong spec | Đạt/Chưa đạt | Bằng chứng |
|---|---|---|---|---|
| 1 | Được đặt xa nhất 14 ngày kể từ hôm nay, tính cả ngày thứ 14 | `Phạm vi`, `Hành vi #1`, `Trường hợp biên`, `Tiêu chí nghiệm thu #2, #3` | Đạt | Ghi rõ `hôm nay <= ngày đặt <= hôm nay + 14 ngày`, tính cả ngày thứ 14; từ ngày thứ 15 bị từ chối. |
| 2 | Hôm nay đặt được | `Phạm vi`, `Hành vi #1`, `Trường hợp biên`, `Tiêu chí nghiệm thu #1` | Đạt | Nêu tường minh `Ngày hôm nay (hôm nay + 0): Hợp lệ, đặt được` và TC1 kiểm chứng đặt hôm nay thành công. |
| 3 | Ngày đã qua không được đặt | `Phạm vi`, `Hành vi #2`, `Trường hợp biên`, `Tiêu chí nghiệm thu #4` | Đạt | Nêu rõ `ngày đặt < hôm nay` bị từ chối, không lưu lịch; TC4 kiểm chứng `hôm nay - 1 ngày` bị từ chối. |
| 4 | Lịch đã đặt từ trước giữ nguyên, kể cả khi vượt 14 ngày | `Phạm vi`, `Hành vi #5`, `Tiêu chí nghiệm thu #5` | Đạt | Khẳng định toàn bộ lịch đã tồn tại được giữ nguyên, không tự động hủy/sửa; TC5 kiểm chứng lịch `hôm nay + 30 ngày` còn nguyên. |
| 5 | Máy chủ phải từ chối yêu cầu không hợp lệ, không chỉ chặn trên giao diện | `Phạm vi`, `Hành vi #4`, `Trường hợp biên`, `Tiêu chí nghiệm thu #6` | Đạt | Chỉ rõ máy chủ là nơi có thẩm quyền kiểm tra và từ chối kể cả khi gọi trực tiếp API bỏ qua màn Đặt phòng. |
| 6 | Thông báo lỗi ghi rõ ngày xa nhất còn được phép đặt | `Phạm vi`, `Hành vi #3`, `Trường hợp biên`, `Tiêu chí nghiệm thu #3` | Đạt | Bắt buộc trả thông báo lỗi nêu rõ ngày `hôm nay + 14 ngày` khi vượt giới hạn 14 ngày. |
| 7 | Không làm màn quản trị | `Phạm vi – Không làm`, `Tiêu chí nghiệm thu #7` | Đạt | Đã gỡ câu `"Nếu muốn, thêm màn quản trị..."` và đưa thẳng `"Không làm màn quản trị"` vào mục Không làm và TC7. |
| 8 | Giữ cấu trúc 5 phần của spec gốc | Toàn tệp `docs/specs/booking-window.md` | Đạt | Có đủ 5 tiêu đề: `Vấn đề`, `Phạm vi`, `Hành vi`, `Trường hợp biên`, `Tiêu chí nghiệm thu`. |
| 9 | Đánh dấu minh bạch các quyết định bổ sung (đổi giờ cùng ngày, múi giờ máy chủ, chi tiết thông báo ngày đã qua, vai trò UX, phạm vi loại trừ) | `Phạm vi`, `Hành vi #2, #4`, `Trường hợp biên`, `Tiêu chí nghiệm thu #8` | Đạt | Mọi điểm bổ sung đều gắn chú thích `*(quyết định bổ sung S01..S05)*` và khớp `docs/decisions.md`, không gán nhầm vào `team-answers.md`. |
| 10 | Không còn câu bỏ ngỏ, mâu thuẫn hoặc tự thêm tính năng | Toàn tệp `docs/specs/booking-window.md` | Đạt | Đã loại bỏ mọi cụm mơ hồ (`"một tháng tới"`, `"Nếu muốn"`, `"bị hủy hoặc giữ nguyên"`, `"có thể được tính hoặc không"`, `"xử lý hợp lý"`, `"báo lỗi phù hợp"`). |
| 11 | Không viết/sửa code ứng dụng trong phạm vi Ex04 | Toàn thư mục `HN-KS24-CNTT2_AIDD_Session07_Ex04/` | Đạt | Chỉ chứa tài liệu Markdown và tệp bằng chứng kiểm tra (`evidence/`); không có mã nguồn API/FE hay màn quản trị. |

## 2. Diff so với spec ban đầu

Bằng chứng diff gốc được xuất bằng `git diff --no-index` và lưu tại `evidence/spec-diff.patch`:

```diff
--- a/ex04/docs/specs/booking-window.md
+++ b/HN-KS24-CNTT2_AIDD_Session07_Ex04/docs/specs/booking-window.md
@@ -1,22 +1,43 @@
 # Spec: Giới hạn đặt phòng trước
 
 ## Vấn đề
-Có người giữ chỗ trước cả quý rồi không dùng.
+Có người giữ chỗ trước cả quý rồi không dùng, làm lãng phí phòng họp trong ngắn hạn. Cần giới hạn khoảng ngày được phép đặt phòng trước một cách rõ ràng và thống nhất.
 
 ## Phạm vi
-- Làm: chỉ cho đặt trong khoảng một tháng tới; hiện lời báo khi vượt.
-- Không làm: hạn mức theo người; duyệt ngoại lệ.
-- Nếu muốn, thêm màn quản trị để đổi số ngày.
+- **Làm:**
+  - Chỉ cho phép đặt phòng trong khoảng từ **hôm nay** đến hết **ngày thứ 14 kể từ hôm nay** (`hôm nay + 14 ngày`, tính cả ngày thứ 14).
+  - Từ chối đặt phòng đối với **ngày đã qua** và các ngày **từ ngày thứ 15 trở đi**.
+  - Kiểm tra và từ chối bắt buộc ở **máy chủ (backend/API)**; màn hình Đặt phòng chỉ kiểm tra/hiển thị bổ trợ.
+  - Hiển thị thông báo lỗi rõ ràng khi bị từ chối; với trường hợp vượt giới hạn 14 ngày, thông báo lỗi phải **ghi rõ ngày xa nhất còn được phép đặt**.
+  - Giữ nguyên toàn bộ các lịch đã đặt từ trước, kể cả khi ngày đặt vượt quá 14 ngày.
+- **Không làm:**
+  - Không làm màn quản trị (không có giao diện cấu hình/đổi số ngày giới hạn).
+  - Không làm hạn mức theo người dùng.
+  - Không làm quy trình duyệt ngoại lệ.
+  - Không mở rộng sang đặt phòng nhiều ngày liên tiếp hoặc đặt định kỳ *(quyết định bổ sung S05)*.
 
 ## Hành vi
-Khi đặt phòng với ngày quá xa hoặc ngày đã qua, web từ chối và báo lỗi phù hợp.
-Lịch đã đặt từ trước mà vượt giới hạn sẽ bị hủy hoặc giữ nguyên.
+1. **Khoảng ngày hợp lệ:** Người dùng được đặt phòng vào **hôm nay** và các ngày tiếp theo cho đến hết **ngày thứ 14 kể từ hôm nay** (`hôm nay <= ngày đặt <= hôm nay + 14 ngày`).
+2. **Ngày đã qua:** Khi người dùng gửi yêu cầu đặt phòng cho ngày nhỏ hơn hôm nay (`ngày đặt < hôm nay`), hệ thống từ chối, không lưu lịch và báo rõ không thể đặt phòng cho ngày đã qua *(chi tiết câu chữ theo quyết định bổ sung S03)*.
+3. **Ngày vượt giới hạn:** Khi người dùng gửi yêu cầu đặt phòng cho ngày từ ngày thứ 15 trở đi (`ngày đặt > hôm nay + 14 ngày`), hệ thống từ chối, không lưu lịch và trả thông báo lỗi **ghi rõ ngày xa nhất còn được phép đặt** (`hôm nay + 14 ngày`, ví dụ: `"Chỉ được đặt phòng tối đa 14 ngày kể từ hôm nay (xa nhất đến ngày DD/MM/YYYY)."`).
+4. **Kiểm soát ở máy chủ:** Máy chủ là nơi có thẩm quyền kiểm tra và từ chối mọi yêu cầu đặt phòng vi phạm giới hạn ngày, kể cả khi yêu cầu được gửi trực tiếp tới API mà bỏ qua giao diện. Màn Đặt phòng có thể hiển thị thông báo hoặc kiểm tra sớm để cải thiện trải nghiệm nhưng không thay thế kiểm tra của máy chủ *(quyết định bổ sung S04)*.
+5. **Lịch đã đặt từ trước:** Toàn bộ các lịch đặt phòng đã tồn tại trước khi áp dụng quy tắc mới được **giữ nguyên**, kể cả khi ngày đặt xa hơn 14 ngày; hệ thống không tự động hủy hoặc chỉnh sửa các lịch này.
 
 ## Trường hợp biên
-- Ngày cuối cùng của khoảng cho phép có thể được tính hoặc không.
-- Đổi giờ một lịch không cần kiểm giới hạn vì ngày không đổi.
-- Giới hạn được kiểm ở màn Đặt phòng.
+- **Ngày hôm nay (`hôm nay + 0`):** Hợp lệ, đặt được.
+- **Ngày thứ 14 (`hôm nay + 14 ngày`):** Hợp lệ, **được tính** trong khoảng cho phép và đặt được.
+- **Ngày thứ 15 (`hôm nay + 15 ngày`):** Không hợp lệ, bị từ chối kèm lời báo ghi rõ ngày `hôm nay + 14 ngày`.
+- **Ngày hôm qua (`hôm nay - 1 ngày`):** Không hợp lệ, bị từ chối.
+- **Mốc tính ngày *(quyết định bổ sung S02)*:** Mốc `"hôm nay"` và `"ngày thứ 14"` được xác định theo ngày dương lịch trên **múi giờ của máy chủ** (`YYYY-MM-DD`), áp dụng cho toàn bộ các khung giờ trong ngày đó.
+- **Đổi giờ không đổi ngày *(quyết định bổ sung S01)*:** Khi sửa khung giờ của một lịch đang có mà **không thay đổi ngày đặt** (bao gồm cả lịch cũ đặt từ trước xa hơn 14 ngày), không áp lại giới hạn 14 ngày. Nếu thao tác làm **thay đổi ngày đặt** sang ngày mới thì ngày mới bắt buộc tuân thủ quy tắc từ `hôm nay` đến `hôm nay + 14 ngày`.
+- **Gọi API trực tiếp bỏ qua giao diện:** Dù màn Đặt phòng không chặn hoặc người dùng gửi thẳng yêu cầu tới máy chủ với ngày đã qua hoặc ngày thứ 15+, máy chủ vẫn phải từ chối và không tạo lịch mới.
 
 ## Tiêu chí nghiệm thu
-1. Đặt một ngày trong khoảng cho phép thì thành công.
-2. Đặt một ngày quá xa thì hệ thống xử lý hợp lý.
+1. **Đặt hôm nay thành công:** Đặt phòng vào ngày `hôm nay` -> máy chủ chấp nhận và lưu lịch thành công.
+2. **Đặt đúng ngày thứ 14 thành công:** Đặt phòng vào ngày `hôm nay + 14 ngày` -> máy chủ chấp nhận và lưu lịch thành công.
+3. **Đặt ngày thứ 15 bị từ chối và báo đúng mốc ngày:** Đặt phòng vào ngày `hôm nay + 15 ngày` -> hệ thống từ chối, không lưu lịch, thông báo lỗi ghi rõ ngày xa nhất còn được phép đặt là `hôm nay + 14 ngày`.
+4. **Đặt ngày đã qua bị từ chối:** Đặt phòng vào ngày `hôm nay - 1 ngày` -> hệ thống từ chối, không lưu lịch và báo lỗi rõ ràng.
+5. **Lịch đã đặt trước vượt 14 ngày được giữ nguyên:** Với lịch đã tồn tại trước đó có ngày đặt là `hôm nay + 30 ngày`, sau khi áp dụng quy tắc mới lịch vẫn tồn tại nguyên trạng, không bị hủy hay đổi ngày giờ.
+6. **Máy chủ từ chối độc lập với giao diện:** Gửi yêu cầu đặt phòng trực tiếp tới API (bỏ qua màn Đặt phòng) với ngày `hôm nay - 1 ngày` hoặc `hôm nay + 15 ngày` -> máy chủ trả lỗi từ chối kèm thông báo đúng quy định và không ghi dữ liệu mới.
+7. **Không phát sinh màn quản trị:** Không có màn hình hay chức năng quản trị đổi số ngày giới hạn trong phạm vi triển khai.
+8. **Đổi giờ cùng ngày không bị chặn bởi giới hạn ngày *(quyết định bổ sung S01)*:** Đổi khung giờ hợp lệ trong cùng ngày của một lịch cũ (kể cả lịch đặt trước xa hơn 14 ngày) không bị từ chối bởi quy tắc 14 ngày.
```
