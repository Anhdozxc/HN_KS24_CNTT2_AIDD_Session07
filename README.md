# HN-KS24-CNTT2 – AIDD Session 07 (Ex04, Ex09, Ex10)

Repository nộp toàn bộ ba bài tập về nhà môn **AI Driven Software Development – Session 07 (Spec-Driven Development)** của lớp **HN-KS24-CNTT2**.

- **GitHub Repository:** https://github.com/Anhdozxc/HN_KS24_CNTT2_AIDD_Session07
- **Branch:** `main`
- **Môi trường yêu cầu:** Node.js `22.13+` (thực nghiệm trên `v22.17.1`, `npm 11.6.0`).
- **Báo cáo tổng kết đầy đủ:** [FINAL-REPORT.md](./FINAL-REPORT.md)

---

## Mục lục ba bài tập

| Bài | Thư mục sản phẩm | Nội dung chính | Tài liệu trọng tâm |
|---|---|---|---|
| **Ex04** | [`HN-KS24-CNTT2_AIDD_Session07_Ex04/`](./HN-KS24-CNTT2_AIDD_Session07_Ex04/) | Rà soát spec bỏ ngỏ quyết định, review độc lập ở fresh subagent context, chốt quyết định chính thức/bổ sung và hoàn thiện spec 5 phần (không viết code). | [`README.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex04/README.md) · [`initial-spec-audit.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex04/docs/initial-spec-audit.md) · [`agent-review.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex04/docs/agent-review.md) · [`decisions.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex04/docs/decisions.md) · [`booking-window.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex04/docs/specs/booking-window.md) · [`spec-validation.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex04/docs/spec-validation.md) · [`ai-log.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex04/ai-log.md) |
| **Ex09** | [`HN-KS24-CNTT2_AIDD_Session07_Ex09/`](./HN-KS24-CNTT2_AIDD_Session07_Ex09/) | Kiểm tra baseline ứng dụng gốc (phát hiện lỗi bỏ sót kiểm tra thời lượng ở `PATCH /reschedule`), cập nhật spec & plan theo yêu cầu chị Linh (Phòng Mai 4 giờ; Phòng Sen/Trúc 2 giờ; tối thiểu 15 phút; giữ nguyên lịch cũ), TDD RED -> GREEN và kiểm thử thực tế UI/API/DB. | [`README.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex09/README.md) · [`baseline-verification.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex09/docs/baseline-verification.md) · [`change-decisions.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex09/docs/change-decisions.md) · [`duration-limit.md` (spec)](./HN-KS24-CNTT2_AIDD_Session07_Ex09/docs/specs/duration-limit.md) · [`duration-limit.md` (plan)](./HN-KS24-CNTT2_AIDD_Session07_Ex09/docs/plans/duration-limit.md) · [`test-report.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex09/docs/test-report.md) · [`ai-log.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex09/ai-log.md) |
| **Ex10** | [`HN-KS24-CNTT2_AIDD_Session07_Ex10/`](./HN-KS24-CNTT2_AIDD_Session07_Ex10/) | Thực nghiệm độc lập ba cách giao cùng một tính năng **"Đặt lại"** lịch sang ngày khác trên ba bản sao giống hệt nhau (Một câu vs Lời giao dài vs Hỏi đáp & Spec-driven), chấm công bằng theo 6 tình huống khóa trước T01–T06 và kết luận dựa trên bằng chứng. | [`README.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex10/README.md) · [`evaluation-matrix.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex10/docs/evaluation-matrix.md) · [`copy-integrity.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex10/docs/copy-integrity.md) · [`test-results.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex10/docs/test-results.md) · [`comparison-report.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex10/docs/comparison-report.md) · [`conclusion.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex10/docs/conclusion.md) · [`ai-log.md`](./HN-KS24-CNTT2_AIDD_Session07_Ex10/ai-log.md) |

---

## Hướng dẫn chạy nhanh

Chỉ chạy **một ứng dụng tại một thời điểm** (tất cả đều dùng API cổng `5191` và Web Vite cổng `5190`).

### 1. Chạy ứng dụng & test Ex09
```bash
cd HN-KS24-CNTT2_AIDD_Session07_Ex09/app
npm install
npm run server
# Mở terminal thứ hai:
npm run dev
# Truy cập http://localhost:5190
```

Chạy kiểm thử tự động Ex09 (14 test, khi chưa bật server riêng trên cổng `5191`):
```bash
cd HN-KS24-CNTT2_AIDD_Session07_Ex09
node --test tests/duration-limit.test.mjs
```

### 2. Chạy từng bản sao Ex10
Thay `<variant>` bằng `01-one-sentence`, `02-detailed-prompt`, hoặc `03-spec-driven`:
```bash
cd HN-KS24-CNTT2_AIDD_Session07_Ex10/variants/<variant>/starter-booking-app
npm install
npm run server
# Mở terminal thứ hai:
npm run dev
# Truy cập http://localhost:5190
```

Chạy bộ test tự động của biến thể Spec-driven (9 test):
```bash
cd HN-KS24-CNTT2_AIDD_Session07_Ex10/variants/03-spec-driven
node --test tests/reschedule-booking.test.mjs
```

### 3. Tiện ích dữ liệu SQLite (chung cho các dự án)
- Xem toàn bộ lịch trong DB: `npm run show:bookings`
- Khôi phục dữ liệu mẫu ban đầu: tắt server, xóa tệp `server/data.db` trong thư mục dự án tương ứng rồi chạy lại `npm run server`.

---

## Tóm tắt trạng thái bàn giao

| Bài | Sản phẩm | Test/kiểm tra | Evidence | Commit | Trạng thái |
|---|---|---|---|---|---|
| **Ex04** | Spec hoàn thiện + Audit + Independent Review + Decisions + Validation | Checklist 11/11 Đạt; `git diff --no-index`; 0 tệp code ứng dụng | `spec-diff.patch`, `ex04-verification.txt` | `f9c5357` | **PASS** |
| **Ex09** | Bản sao `app/` + Spec/Plan mới + Bộ test 14 ca + Báo cáo | Baseline 4/6 (xác nhận lỗi PATCH TC3); TDD RED 8/14 -> GREEN **14/14 PASS**; 2 ca bắt buộc UI/API/DB PASS; `vite build` PASS | 5 log (`baseline`, `tdd-red`, `tdd-green`, `build`, `db-verify`) + 2 ảnh trình duyệt thật | `fad083f` | **PASS** |
| **Ex10** | 3 bản sao độc lập (SHA256 100%) + Bộ đánh giá khóa trước + Báo cáo so sánh & Kết luận | T01–T06 công bằng: Một câu **5/6** (FAIL T04 ngày quá khứ), Lời giao dài **6/6**, Theo spec **6/6** (+ 9/9 test tự động); 3/3 `vite build` PASS | 5 log (`checksums`, `eval-01..03`, `builds`) + 3 ảnh trình duyệt thật | `b683153` | **PASS** |
