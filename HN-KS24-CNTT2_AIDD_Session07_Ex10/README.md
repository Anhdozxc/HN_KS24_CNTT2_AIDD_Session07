# HN-KS24-CNTT2 – AIDD Session 07 – Ex10: Ba cách giao cùng một tính năng

## Mục tiêu bài tập
Thực nghiệm so sánh công bằng ba phương pháp giao việc cho AI để triển khai cùng một tính năng **"Đặt lại"** (chuyển lịch họp đang hoạt động sang một ngày khác, giữ nguyên phòng, người đặt, nội dung và khung giờ) trên ba bản sao độc lập hoàn toàn giống nhau của `starter-booking-app`:
1. **Phương pháp 1 – Một câu** (`variants/01-one-sentence/`)
2. **Phương pháp 2 – Lời giao dài tự viết** (`variants/02-detailed-prompt/`)
3. **Phương pháp 3 – Hỏi đáp, spec rồi làm** (`variants/03-spec-driven/`)

## Cấu trúc thư mục

| Đường dẫn | Mô tả |
|---|---|
| `docs/evaluation-matrix.md` | Bộ 6 tình huống đánh giá khóa cứng (T01–T06) lập trước khi chạy ba phương pháp. |
| `docs/copy-integrity.md` | Chứng minh ba bản sao khớp SHA256 100% với `starter-booking-app` (14/14 tệp, 0 `.git` lồng nhau). |
| `docs/test-results.md` | Bảng kết quả kiểm thử công bằng T01–T06 (PASS/FAIL), build và kiểm tra giao diện cho cả ba bản sao. |
| `docs/comparison-report.md` | So sánh định lượng & định tính theo thời gian đo thực tế, các phần agent tự thêm/suy đoán và khả năng bàn giao. |
| `docs/conclusion.md` | Kết luận dựa trên bằng chứng trả lời đủ 7 câu hỏi của đề bài. |
| `variants/01-one-sentence/` | Bản sao thực nghiệm Phương pháp 1 (Một câu). |
| `variants/02-detailed-prompt/` | Bản sao thực nghiệm Phương pháp 2 (Lời giao dài tự viết). |
| `variants/03-spec-driven/` | Bản sao thực nghiệm Phương pháp 3 (kèm `docs/clarification-log.md`, `docs/specs/reschedule-booking.md`, `docs/spec-review.md`, `docs/plan.md`, `tests/reschedule-booking.test.mjs`, log TDD RED/GREEN). |
| `ai-log.md` | Nhật ký giao việc đúng mẫu `templates/ai-log.md` ghi nguyên văn lời giao cả ba phương pháp. |
| `evidence/` | Toàn bộ log chạy kiểm thử thật (`copy-integrity-checksums.txt`, `eval-01-one-sentence.txt`, `eval-02-detailed-prompt.txt`, `eval-03-spec-driven.txt`, `builds-all-variants.txt`) và 3 ảnh chụp trình duyệt thật (`ui-01-one-sentence.png`, `ui-02-detailed-prompt.png`, `ui-03-spec-driven.png`). |

## Tóm tắt kết quả nhanh

| Phương pháp | Điểm T01–T06 | Thời gian agent thực thi | Build | Bộ test lưu lại |
|---|---|---:|---|---|
| 01 – Một câu | **5/6 PASS** (FAIL T04 ngày đã qua) | 4 phút 53 giây (`293s`) | PASS | Không |
| 02 – Lời giao dài | **6/6 PASS** | 7 phút 07 giây (`427s`) | PASS | Không |
| 03 – Theo spec | **6/6 PASS** | 8 phút 06 giây (`486s`) | PASS | Có (9/9 test `node:test`) |

## Hướng dẫn chạy từng bản sao

Chạy **từng bản một** (cả ba đều dùng API cổng `5191` và Vite cổng `5190`):

```bash
cd HN-KS24-CNTT2_AIDD_Session07_Ex10/variants/<ten-bien-the>/starter-booking-app
npm install
npm run server
# Terminal khác:
npm run dev
```

Chạy bộ test tự động của biến thể 3:

```bash
cd HN-KS24-CNTT2_AIDD_Session07_Ex10/variants/03-spec-driven
node --test tests/reschedule-booking.test.mjs
```
