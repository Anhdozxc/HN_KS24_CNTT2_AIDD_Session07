# HN-KS24-CNTT2 – AIDD Session 07 – Ex09: Yêu cầu đổi giữa chừng

## Mục tiêu bài tập
1. Kiểm tra baseline ứng dụng gốc (`ex09/app/`) theo spec cũ trước khi sửa bất kỳ dòng spec hay code nào.
2. Cập nhật spec theo yêu cầu mới của chị Linh (Phòng Mai tối đa 4 giờ; Phòng Sen và Phòng Trúc giữ tối đa 2 giờ; tối thiểu 15 phút; không đụng vào các lịch đã đặt trước).
3. Lập plan mới và viết bộ test (TDD RED) trước khi sửa code.
4. Triển khai giới hạn theo từng phòng tại backend cho cả đặt mới và đổi giờ, sửa lỗi baseline bỏ quên kiểm tra thời lượng ở `PATCH /reschedule`, chạy kiểm thử tự động, kiểm thử trực tiếp UI/API/DB và build.

## Cấu trúc thư mục

| Đường dẫn | Mô tả |
|---|---|
| `app/` | Bản sao ứng dụng độc lập của Ex09 đã cập nhật `server/duration.js` và `server/index.js`. |
| `tests/duration-limit.test.mjs` | Bộ 14 test tự động (`node --test`) gồm unit test, integration test, kiểm tra lịch cũ và regression. |
| `docs/baseline-verification.md` | Báo cáo kiểm tra baseline theo spec cũ (xác nhận lỗi TC3 ở API `PATCH /reschedule`). |
| `docs/change-decisions.md` | Bảng so sánh quy tắc trước/sau và phân tách yêu cầu của chị Linh với quyết định bổ sung. |
| `docs/specs/duration-limit.md` | Spec mới sau khi cập nhật theo yêu cầu đổi giữa chừng. |
| `docs/plans/duration-limit.md` | Plan triển khai mới trước khi viết code. |
| `docs/test-report.md` | Báo cáo TDD RED -> GREEN, kết quả 2 trường hợp bắt buộc trên UI/API/DB và kết quả build. |
| `ai-log.md` | Nhật ký giao việc đúng mẫu `templates/ai-log.md`. |
| `evidence/` | Log chạy thật (`baseline-api-check.txt`, `tdd-red.txt`, `tdd-green.txt`, `build-output.txt`, `mandatory-cases-db-verify.txt`) và ảnh chụp trình duyệt thật (`ui-phong-mai-4h-success.png`, `ui-phong-sen-2h01m-rejected.png`). |

## Hướng dẫn chạy và kiểm thử

```bash
cd HN-KS24-CNTT2_AIDD_Session07_Ex09/app
npm install
npm run server
# Terminal khác:
npm run dev
```

Chạy bộ test tự động (khi chưa bật server riêng trên cổng `5191`):

```bash
cd HN-KS24-CNTT2_AIDD_Session07_Ex09
node --test tests/duration-limit.test.mjs
```

Chạy kiểm tra build:

```bash
cd HN-KS24-CNTT2_AIDD_Session07_Ex09/app
npm run build
```
