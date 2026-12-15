# Đối chiếu Review Độc Lập (Independent Agent Review) – Ex04

- **Lớp:** HN-KS24-CNTT2
- **Ngữ cảnh thực hiện reviewer độc lập:** Khởi tạo một **fresh subagent context** (`research` agent, read-only, conversationId `66e42875-807c-4c06-977e-1ca6aa2a2ffa`). Reviewer chỉ được cấp đường dẫn tới đúng hai tệp nguồn (`ex04/docs/specs/booking-window.md` và `ex04/docs/team-answers.md`), **không** được đọc `docs/initial-spec-audit.md`.
- **Ghi chú trung thực về môi trường:** Trong phiên làm việc tự động của Antigravity, lượt review được tách bằng fresh subagent context độc lập (prompt riêng, lịch sử hội thoại trống, không chia sẻ kết quả audit ban đầu) thay vì người dùng mở thủ công một tab hội thoại mới trên UI.

## 1. Bảng đối chiếu kiểm tra ban đầu và kết quả reviewer độc lập

| STT | Phát hiện ban đầu | Kết quả reviewer | Phân loại | Lý do |
|---|---|---|---|---|
| 1 | Dòng 7: `"một tháng tới"` đổi điều đã chốt (phải là 14 ngày) và thiếu nội dung lời báo lỗi. | Phát hiện giống nhau (tách thành lỗi #1 và #2: đổi 14 ngày thành 1 tháng; thiếu/bỏ ngỏ lời báo lỗi ghi ngày xa nhất). | **Xác nhận** | Cả hai lượt đều đối chiếu đúng với `team-answers.md` dòng 3 và dòng 7. |
| 2 | Dòng 8: `"Không làm: hạn mức theo người; duyệt ngoại lệ."` đúng một phần nhưng thiếu `"không làm màn quản trị"`. | Xác nhận thiếu `"màn quản trị"` (#3), đồng thời gắn thêm nhãn `tự thêm` cho `"hạn mức theo người; duyệt ngoại lệ"` và gợi ý có thể lược bỏ nếu chưa xác nhận lại. | **Xác nhận (thiếu) / Báo hơi chặt ở phần loại trừ** | Thiếu `"màn quản trị"` là hoàn toàn chính xác. Tuy nhiên `"hạn mức theo người; duyệt ngoại lệ"` là mục *loại trừ phạm vi (Non-goals)* giúp chặn phình phạm vi chứ không tự thêm tính năng, nên giữ lại là hợp lý hơn. |
| 3 | Dòng 9: `"Nếu muốn, thêm màn quản trị để đổi số ngày."` là tự thêm, đổi điều đã chốt và bỏ ngỏ. | Phát hiện giống hệt (#4: `đổi điều đã chốt`, `tự thêm`, `bỏ ngỏ`, đề xuất xóa dòng 9 và chuyển vào mục `Không làm`). | **Xác nhận** | Trái ngược trực tiếp với `team-answers.md` dòng 8 (`"Không làm màn quản trị."`). |
| 4 | Dòng 12: `"web từ chối và báo lỗi phù hợp"` thiếu kiểm tra máy chủ, bỏ ngỏ lời báo lỗi, thiếu khẳng định hôm nay đặt được. | Phát hiện giống nhau (#5 và #12: `"web từ chối"` mơ hồ, `"báo lỗi phù hợp"` bỏ ngỏ, thiếu mốc `> 14 ngày` và thiếu `"Hôm nay đặt được"`). | **Xác nhận** | Khớp trực tiếp với `team-answers.md` dòng 4, 6, 7. |
| 5 | Dòng 13: `"bị hủy hoặc giữ nguyên"` là bỏ ngỏ quyết định đã chốt. | Phát hiện giống hệt (#6: `bỏ ngỏ`, `đổi điều đã chốt`; đề xuất sửa thành giữ nguyên kể cả xa hơn 14 ngày). | **Xác nhận** | `team-answers.md` dòng 5 đã chốt giữ nguyên lịch cũ. |
| 6 | Dòng 16: `"Ngày cuối cùng ... có thể được tính hoặc không"` là bỏ ngỏ biên ngày thứ 14. | Phát hiện giống hệt (#7: `bỏ ngỏ`, `đổi điều đã chốt`; chỉ rõ nguy cơ lỗi lệch 1 ngày off-by-one). | **Xác nhận** | `team-answers.md` dòng 3 chốt rõ **tính cả** ngày thứ 14. |
| 7 | Dòng 17: `"Đổi giờ một lịch không cần kiểm giới hạn..."` là tự thêm (không có trong `team-answers.md`), cần chuyển sang quyết định bổ sung nhất quán. | Xác nhận đây là `tự thêm` (#8) vì `team-answers.md` không đề cập; tuy nhiên đề xuất **gỡ bỏ hoàn toàn** và để thành câu hỏi mở. | **Xác nhận (phát hiện) / Lệch hướng xử lý** | Phát hiện `tự thêm` là đúng. Tuy nhiên để spec hoàn thiện không còn điểm bỏ ngỏ, hướng đúng cho Ex04 là tự chốt nhất quán và ghi rõ là **quyết định bổ sung** trong `docs/decisions.md` thay vì để trống. |
| 8 | Dòng 18: `"Giới hạn được kiểm ở màn Đặt phòng"` thiếu và làm lệch yêu cầu máy chủ phải từ chối. | Phát hiện giống hệt (#9: `đổi điều đã chốt`, `thiếu`; yêu cầu máy chủ bắt buộc kiểm tra và từ chối). | **Xác nhận** | Khớp `team-answers.md` dòng 6. |
| 9 | Dòng 21–22: Tiêu chí nghiệm thu 1 thiếu mốc biên (`hôm nay`, `ngày 14`), tiêu chí 2 bỏ ngỏ (`"xử lý hợp lý"`), thiếu tiêu chí cho ngày đã qua, lịch cũ và từ chối tại máy chủ. | Phát hiện đầy đủ tương đương (#10, #11, #12). | **Xác nhận** | Cả hai lượt đều chỉ ra bộ tiêu chí nghiệm thu gốc không đủ khả năng kiểm thử. |
| 10 | *(Không nêu rõ ở lượt ban đầu)* Múi giờ và định nghĩa mốc `"hôm nay"` quanh 00:00 (theo máy chủ hay trình duyệt). | Reviewer phát hiện thêm tại mục 3 (các điểm `team-answers.md` chưa nói rõ). | **Agent tìm thêm** | Rất hữu ích trong thực tế: nếu không chốt tính `"hôm nay"` theo múi giờ máy chủ thì client/server dễ lệch 1 ngày quanh mốc nửa đêm. |
| 11 | *(Không nêu rõ ở lượt ban đầu)* Phân tách thông báo lỗi cho "ngày đã qua" với "vượt 14 ngày" và định dạng ngày hiển thị trong lời báo. | Reviewer phát hiện thêm tại mục 3. | **Agent tìm thêm** | Giúp spec tránh mơ hồ khi dev cài đặt thông báo lỗi cho hai trường hợp khác nhau. |
| 12 | *(Không nêu rõ ở lượt ban đầu)* Trường hợp đổi **ngày** của lịch cũ (khác với đổi **giờ** cùng ngày) và giả định không áp dụng đặt nhiều ngày/định kỳ. | Reviewer phát hiện thêm tại mục 3. | **Agent tìm thêm** | Làm rõ ranh giới giữa đổi giờ cùng ngày và đổi sang ngày khác (nếu đổi sang ngày mới thì vẫn phải kiểm tra giới hạn 14 ngày). |
| 13 | *(Không nêu rõ ở lượt ban đầu)* Chi tiết UX trên màn hình Đặt phòng (khóa date picker hay vẫn cho chọn rồi báo lỗi). | Reviewer phát hiện thêm tại mục 3. | **Agent tìm thêm** | Hỗ trợ tách bạch trách nhiệm backend (bắt buộc chặn) và frontend (hỗ trợ UX). |

## 2. Tổng hợp phân loại kết quả reviewer

- **Những vấn đề ban đầu được xác nhận:** 9/9 nhóm lỗi cốt lõi (STT 1–9 trong bảng trên) đều được reviewer độc lập phát hiện trùng khớp với kiểm tra ban đầu.
- **Agent tìm thêm được:** 4 điểm biên/ngữ cảnh còn mở mà `team-answers.md` chưa đề cập rõ:
  1. Múi giờ chuẩn để tính mốc `"hôm nay"` (máy chủ vs trình duyệt).
  2. Định dạng ngày và thông báo lỗi riêng cho trường hợp `"ngày đã qua"` so với `"vượt 14 ngày"`.
  3. Phân biệt trường hợp đổi **ngày** của lịch cũ với đổi **giờ** cùng ngày, cùng giả định phạm vi một lượt đặt trong 1 ngày.
  4. Cách thể hiện trên màn hình Đặt phòng (hỗ trợ UX tách biệt với quyền chặn cuối cùng ở máy chủ).
- **Agent bỏ sót:** **Không bỏ sót** bất kỳ lỗi cốt lõi nào trong 8 điểm đối chiếu bắt buộc của đề bài và 10 phát hiện của kiểm tra ban đầu.
- **Agent báo nhầm / đề xuất cần hiệu chỉnh:**
  1. Gắn nhãn `tự thêm` và đề xuất có thể lược bỏ `"hạn mức theo người; duyệt ngoại lệ"` trong mục `Không làm` — thực chất đây là giới hạn phạm vi hợp lý giúp tránh làm thừa, nên giữ lại.
  2. Đề xuất gỡ bỏ hoàn toàn quy tắc đổi giờ cùng ngày để chờ hỏi lại — trong ngữ cảnh Ex04 cần bàn giao spec chốt rõ, điểm này cần được chốt thành **quyết định bổ sung** thay vì bỏ trống.

## 3. Tóm tắt nguyên văn kết quả reviewer trả về

- Tổng cộng reviewer lập 12 dòng phát hiện lỗi (`đổi điều đã chốt`: 6, `bỏ ngỏ`: 7, `tự thêm`: 3, `thiếu`: 8), 6 điểm đúng nên giữ lại (khung 5 phần, mục Vấn đề, chặn ngày đã qua, có lời báo khi vượt, ý cốt lõi TC1, tách mục Không làm) và 6 điểm chưa rõ trong `team-answers.md`.
- Chi tiết nhật ký câu giao và đối chiếu được ghi nhận đồng bộ trong `ai-log.md`.
