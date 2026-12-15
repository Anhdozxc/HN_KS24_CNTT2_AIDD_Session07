# Báo Cáo Tổng Kết Hoàn Thiện – AIDD Session 07 (HN-KS24-CNTT2)

- **Lớp:** `HN-KS24-CNTT2`
- **Repository GitHub:** https://github.com/Anhdozxc/HN_KS24_CNTT2_AIDD_Session07
- **Branch:** `main`
- **Ngày hoàn tất:** `2026-12-15`

## 1. Bảng tổng hợp kết quả kiểm tra tổng thể

| Bài | Sản phẩm | Test/kiểm tra | Evidence | Commit | Trạng thái |
|---|---|---|---|---|---|
| **Ex04** | `HN-KS24-CNTT2_AIDD_Session07_Ex04/` (`initial-spec-audit.md`, `agent-review.md`, `decisions.md`, `specs/booking-window.md`, `spec-validation.md`, `README.md`, `ai-log.md`) | Checklist đối chiếu 11/11 Đạt; xác nhận 0 tệp code ứng dụng; tài liệu nguồn `ex04/` còn nguyên SHA256 | `evidence/spec-diff.patch`, `evidence/ex04-verification.txt` (không tạo ảnh giả do Ex04 không có UI/code) | `f9c535793e6af3a9323bc96155424f5621e8e86b` (`docs(session07-ex04): audit and finalize booking-window spec`) | **PASS** |
| **Ex09** | `HN-KS24-CNTT2_AIDD_Session07_Ex09/` (`app/`, `tests/duration-limit.test.mjs`, `baseline-verification.md`, `change-decisions.md`, `specs/duration-limit.md`, `plans/duration-limit.md`, `test-report.md`, `README.md`, `ai-log.md`) | Baseline: TC1–TC2 Đạt, **TC3 & TC3-EXTRA Không đạt** (lỗi gốc bỏ sót `checkDuration` ở `PATCH /reschedule`); TDD RED 8/14 -> GREEN **14/14 PASS**; 2 kịch bản bắt buộc (Phòng Mai 4h đặt mới PASS; Phòng Sen 2h01m đổi giờ bị từ chối & lịch cũ còn nguyên PASS); `vite build` PASS (`1.37s`) | `evidence/baseline-api-check.txt`, `tdd-red.txt`, `tdd-green.txt`, `build-output.txt`, `mandatory-cases-db-verify.txt`, `ui-phong-mai-4h-success.png`, `ui-phong-sen-2h01m-rejected.png` | `fad083fd13bc0237680d1b21e4df8ef6aae106e2` (`feat(session07-ex09): apply room-specific duration limits`) | **PASS** |
| **Ex10** | `HN-KS24-CNTT2_AIDD_Session07_Ex10/` (`evaluation-matrix.md`, `copy-integrity.md`, `test-results.md`, `comparison-report.md`, `conclusion.md`, `variants/01..03/`, `README.md`, `ai-log.md`) | Kiểm tra toàn vẹn SHA256 14/14 tệp ở cả 3 bản sao; Đánh giá công bằng T01–T06: **01-one-sentence = 5/6 PASS (FAIL T04 ngày đã qua)**, **02-detailed-prompt = 6/6 PASS**, **03-spec-driven = 6/6 PASS** (+ 9/9 test `node:test` RED 1/9 -> GREEN 9/9); 3/3 `vite build` PASS; 3/3 kiểm tra UI trình duyệt thật PASS | `evidence/copy-integrity-checksums.txt`, `eval-01-one-sentence.txt`, `eval-02-detailed-prompt.txt`, `eval-03-spec-driven.txt`, `builds-all-variants.txt`, `ui-01-one-sentence.png`, `ui-02-detailed-prompt.png`, `ui-03-spec-driven.png` | `b68315304c3d5794b8ac34fde1b6a4d801cd7df3` (`feat(session07-ex10): compare three rescheduling approaches`) | **PASS** |

## 2. Kiểm tra vệ sinh & toàn vẹn Repository

| Hạng mục kiểm tra tổng thể | Kết quả | Chi tiết xác minh |
|---|---|---|
| Một Git repository duy nhất tại gốc `LESSON07`, không có `.git` lồng nhau | **PASS** | Quét đệ quy toàn thư mục: chỉ có đúng `1` thư mục `.git` tại gốc `LESSON07`. |
| Ba thư mục sản phẩm đúng quy ước tên lớp `HN-KS24-CNTT2` | **PASS** | `HN-KS24-CNTT2_AIDD_Session07_Ex04/`, `Ex09/`, `Ex10/` đều đủ `README.md`, `ai-log.md` (đúng mẫu `templates/ai-log.md`), `evidence/`. |
| Tài nguyên nguồn không bị sửa đổi | **PASS** | SHA256 của `ex04/docs/team-answers.md`, `ex04/docs/specs/booking-window.md`, `starter-booking-app/server/index.js` giữ nguyên 100%; các thư mục nguồn ngân hàng bài tập (`ex01`–`ex14`, `starter-booking-app`, `templates`) được loại trừ khỏi Git qua `.gitignore` và bảo toàn nguyên trạng tại máy cục bộ. |
| Không lọt secrets, `node_modules/`, `dist/`, `.db`, `.env` lên GitHub | **PASS** | Quét toàn bộ 108 tệp đang theo dõi trong Git: `0` đường dẫn bị cấm, `0` mẫu khóa bí mật/token. |
| Chạy lại toàn bộ test tự động ở bước tổng kiểm | **PASS** | `Ex09`: `14/14 pass, 0 fail`; `Ex10 (03-spec-driven)`: `9/9 pass, 0 fail`. |
| Xác minh commit & tệp trực tiếp trên GitHub (`origin main`) | **PASS** | Xác minh từng commit qua GitHub REST API (`commits/main`) khớp SHA cục bộ và đủ số tệp. |

## 3. Ghi chú trung thực về giới hạn môi trường

1. **Tài nguyên ZIP gốc:** Khi bắt đầu phiên làm việc, nội dung ngân hàng bài tập (`ex01`–`ex14`, `starter-booking-app`, `templates`, `README.md`) đã được giải nén sẵn trực tiếp tại `D:\ADV-k24 [AI Driven Software Development]\LESSON07`, không có tệp `homework-session-07-bank.zip` trong thư mục làm việc hay thư mục cha. Không tạo giả tệp ZIP và bảo toàn nguyên vẹn toàn bộ các thư mục nguồn.
2. **Tách biệt ngữ cảnh hội thoại mới:** Các lượt kiểm tra độc lập (reviewer Ex04 và 3 biến thể Ex10) được thực hiện bằng **fresh subagent context độc lập** của Antigravity (prompt riêng, lịch sử trống, khóa phạm vi thư mục chặt chẽ) thay vì thao tác người dùng mở thủ công các cửa sổ hội thoại mới.
3. **Đo thời gian thực nghiệm Ex10:** Thời gian chạy của 3 agent (`293s`, `427s`, `486s`) được đo trực tiếp bằng UTC timestamp thực tế; thời gian chuẩn bị/suy nghĩ của người giao không có đồng hồ tách riêng nên ghi rõ "chưa đo riêng", không bịa số liệu.
4. **Kết quả FAIL thực tế ở Ex10 – Phương pháp 1 (T04):** Được giữ nguyên trạng để bảo đảm tính trung thực của thực nghiệm so sánh, không chỉnh sửa lại code bản sao 1 hay thay đổi tiêu chí `evaluation-matrix.md`.
