# HN-KS24-CNTT2 – AIDD Session 07 – Ex04: Spec còn bỏ ngỏ quyết định

## Mục tiêu bài tập
Rà soát bản spec ban đầu (`ex04/docs/specs/booking-window.md`) dựa trên nguồn quyết định chính thức (`ex04/docs/team-answers.md`), thực hiện kiểm tra ban đầu độc lập, chạy lượt reviewer độc lập ở ngữ cảnh mới, đối chiếu sai khác, chốt rõ quyết định chính thức/bổ sung và hoàn thiện bản spec chuẩn xác (không viết code ứng dụng).

## Cấu trúc thư mục

| Đường dẫn | Mô tả |
|---|---|
| `docs/initial-spec-audit.md` | Bảng kiểm tra spec ban đầu trước lượt agent review (đủ 8 điểm đối chiếu và phân biệt nội dung đúng). |
| `docs/agent-review.md` | Kết quả reviewer độc lập trong fresh subagent context và bảng đối chiếu xác nhận / tìm thêm / bỏ sót / cần hiệu chỉnh. |
| `docs/decisions.md` | Bảng chốt 7 quyết định chính thức từ `team-answers.md` và 5 quyết định bổ sung tách biệt rõ nguồn. |
| `docs/specs/booking-window.md` | Bản spec hoàn thiện giữ nguyên cấu trúc 5 phần, đã loại bỏ toàn bộ điểm bỏ ngỏ và sai lệch. |
| `docs/spec-validation.md` | Checklist kiểm chứng 11 hạng mục kèm unified diff đối chiếu với spec gốc. |
| `ai-log.md` | Nhật ký giao việc theo đúng mẫu `templates/ai-log.md`. |
| `evidence/` | Bằng chứng thực tế (`spec-diff.patch`, `ex04-verification.txt`). Không có screenshot giao diện do Ex04 không chứa code/UI. |

## Kết quả tóm tắt
- Đã phát hiện đầy đủ các lỗi đổi điều đã chốt (1 tháng vs 14 ngày, kiểm ở màn hình vs máy chủ, màn quản trị), bỏ ngỏ (ngày thứ 14, lịch cũ hủy hay giữ, lời báo lỗi, "xử lý hợp lý"), tự thêm (màn quản trị, quy tắc đổi giờ chưa có trong `team-answers.md`) và thiếu (hôm nay đặt được, tiêu chí nghiệm thu chi tiết).
- Lượt reviewer độc lập xác nhận 9/9 nhóm lỗi cốt lõi và bổ sung thêm 4 góc biên thực tế (múi giờ máy chủ, lời báo lỗi ngày đã qua, phân biệt đổi ngày vs đổi giờ, tách vai trò UX/backend).
- Không có mã nguồn ứng dụng nào được tạo hoặc sửa trong phạm vi Ex04.
