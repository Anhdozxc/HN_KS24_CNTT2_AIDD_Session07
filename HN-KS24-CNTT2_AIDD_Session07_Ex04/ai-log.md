# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào |
|---|---|---|---|
| 1 | `Bạn là Independent Spec Reviewer làm việc ở một ngữ cảnh hoàn toàn mới. Nhiệm vụ của bạn: 1. Chỉ đọc đúng hai tệp nguồn sau (không đọc bất kỳ tệp nào khác trong workspace): - D:\ADV-k24 [AI Driven Software Development]\LESSON07\ex04\docs\specs\booking-window.md - D:\ADV-k24 [AI Driven Software Development]\LESSON07\ex04\docs\team-answers.md 2. Đối chiếu từng câu, từng mục của booking-window.md với team-answers.md. 3. Liệt kê đầy đủ: - Mọi lỗi tìm thấy theo 4 loại: bỏ ngỏ, tự thêm, đổi điều đã chốt, thiếu (trích nguyên văn câu trong spec, phân loại, nêu rõ lý do và đề xuất sửa). - Các điểm trong spec đang đúng và nên giữ lại. - Các điểm mà team-answers.md chưa nói rõ (nếu có) và nhận xét xem spec gốc đang tự đoán hay bỏ ngỏ. Trả về báo cáo ngắn gọn, rõ ràng bằng tiếng Việt có dấu, có bảng tổng hợp các phát hiện. Không chỉnh sửa bất kỳ tệp nào.` | Trả về bảng 12 phát hiện lỗi phân loại chi tiết (`đổi điều đã chốt`: 6, `bỏ ngỏ`: 7, `tự thêm`: 3, `thiếu`: 8), 6 điểm đúng nên giữ lại và bảng 6 điểm chưa rõ trong `team-answers.md` (gồm múi giờ máy chủ, lời báo lỗi ngày đã qua, đổi ngày vs đổi giờ, UX màn Đặt phòng, phạm vi đặt nhiều ngày). Được chạy qua fresh subagent context độc lập (`research`, conversationId `66e42875-807c-4c06-977e-1ca6aa2a2ffa`). | Đối chiếu từng dòng kết quả reviewer với `docs/initial-spec-audit.md` và hai tệp nguồn gốc (`ex04/docs/specs/booking-window.md`, `ex04/docs/team-answers.md`); ghi bảng so sánh xác nhận / tìm thêm / bỏ sót / hiệu chỉnh trong `docs/agent-review.md`, sau đó chạy `git diff --no-index` kiểm tra spec cuối với spec gốc. |

## 2. Quyết định đã chốt

| Tình huống | Bạn chọn | Lý do |
|---|---|---|
| Giới hạn số ngày đặt trước & ngày thứ 14 *(chính thức – `team-answers.md`)* | Xa nhất 14 ngày kể từ hôm nay, tính cả ngày thứ 14 (`hôm nay` đến `hôm nay + 14 ngày`). | Khớp tuyệt đối `team-answers.md` dòng 3, loại bỏ mốc sai "một tháng" và câu bỏ ngỏ biên ngày 14. |
| Hôm nay và ngày đã qua *(chính thức – `team-answers.md`)* | Hôm nay đặt được; ngày đã qua bị từ chối. | Khớp `team-answers.md` dòng 4. |
| Lịch đã đặt từ trước vượt 14 ngày *(chính thức – `team-answers.md`)* | Giữ nguyên toàn bộ, không tự động hủy hay sửa. | Khớp `team-answers.md` dòng 5, đóng câu bỏ ngỏ `"bị hủy hoặc giữ nguyên"`. |
| Nơi kiểm tra giới hạn *(chính thức – `team-answers.md`)* | Máy chủ bắt buộc kiểm tra và từ chối; màn Đặt phòng chỉ kiểm tra/hiển thị bổ trợ. | Khớp `team-answers.md` dòng 6, tránh lỗ hổng khi bỏ qua giao diện. |
| Nội dung thông báo lỗi khi vượt hạn *(chính thức – `team-answers.md`)* | Bắt buộc ghi rõ ngày xa nhất còn đặt được (`hôm nay + 14 ngày`). | Khớp `team-answers.md` dòng 7, thay thế cụm mơ hồ `"báo lỗi phù hợp"`. |
| Màn quản trị đổi số ngày *(chính thức – `team-answers.md`)* | Không làm màn quản trị; đưa thẳng vào mục `Không làm`. | Khớp `team-answers.md` dòng 8, loại bỏ tính năng tự thêm `"Nếu muốn, thêm màn quản trị..."`. |
| Đổi giờ của lịch đã đặt khi không đổi ngày *(quyết định bổ sung S01)* | Không áp lại giới hạn 14 ngày khi chỉ đổi giờ cùng ngày; nếu đổi sang ngày khác thì ngày mới bắt buộc tuân thủ giới hạn 14 ngày. | `team-answers.md` chưa nói rõ. Chốt theo hướng này để nhất quán với quyết định giữ nguyên lịch đã đặt trước và đúng phạm vi giới hạn ngày đặt. |
| Mốc tính `"hôm nay"` và múi giờ *(quyết định bổ sung S02)* | Tính theo ngày dương lịch (`YYYY-MM-DD`) theo múi giờ máy chủ. | Đảm bảo máy chủ là nguồn quyết định thống nhất, tránh lệch 1 ngày quanh mốc 00:00 do đồng hồ trình duyệt. |
| Thông báo lỗi ngày đã qua và giữ mục Không làm hiện có *(quyết định bổ sung S03, S05)* | Báo rõ không thể đặt cho ngày đã qua; giữ `"hạn mức theo người; duyệt ngoại lệ"` trong mục Không làm và ghi rõ không mở rộng sang đặt nhiều ngày/định kỳ. | Đủ tiêu chuẩn kiểm thử và chặn phình phạm vi khi triển khai. |

## 3. Một chỗ agent làm lệch, làm thiếu hoặc tự đoán

- Lệch gì: Ở lượt review độc lập, agent reviewer đề xuất hai xử lý chưa thật phù hợp với yêu cầu chốt spec hoàn chỉnh của Ex04: (1) gắn nhãn `tự thêm` và gợi ý có thể lược bỏ `"hạn mức theo người; duyệt ngoại lệ"` trong mục `Không làm`, dù đây là câu khóa phạm vi giúp tránh phình tính năng chứ không tự thêm yêu cầu; (2) đề xuất gỡ bỏ hoàn toàn quy tắc đổi giờ cùng ngày để để ngỏ chờ hỏi lại team, thay vì chốt nhất quán và gắn nhãn rõ là quyết định bổ sung.
- Phát hiện bằng cách nào: Đối chiếu trực tiếp từng dòng báo cáo của reviewer (`66e42875-807c-4c06-977e-1ca6aa2a2ffa`) với `ex04/docs/team-answers.md`, `docs/initial-spec-audit.md` và yêu cầu hoàn thiện spec không còn câu bỏ ngỏ của Ex04.
- Đã xử lý và kiểm lại ra sao: Giữ lại `"hạn mức theo người; duyệt ngoại lệ"` cùng `"màn quản trị"` trong mục `Không làm`; chốt rõ quy tắc đổi giờ cùng ngày (và phân biệt với đổi ngày) dưới dạng quyết định bổ sung `S01` trong `docs/decisions.md` và chú thích minh bạch ngay trong `docs/specs/booking-window.md`. Đã kiểm lại toàn bộ spec cuối bằng checklist 11 mục và `git diff --no-index` tại `docs/spec-validation.md`.
