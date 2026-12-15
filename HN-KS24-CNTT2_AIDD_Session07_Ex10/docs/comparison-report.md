# Báo Cáo So Sánh Ba Phương Pháp Giao Việc (Comparison Report) – Ex10

- **Lớp:** HN-KS24-CNTT2
- **Môi trường tách biệt thực nghiệm:** Ba lượt thực nghiệm được chạy tuần tự trên **3 fresh subagent context độc lập** (`ex10_variant_worker`), không chia sẻ lịch sử hội thoại, không đọc `docs/evaluation-matrix.md` và không được phép đọc/sửa hai bản sao còn lại:
  - Phương pháp 1 (Một câu): conversationId `2f5dcbda-ca3b-4f5e-8b95-a0e1483f7686`
  - Phương pháp 2 (Lời giao dài tự viết): conversationId `3c7016ce-659e-4deb-821d-6c3214568b24`
  - Phương pháp 3 (Hỏi đáp, spec rồi làm): conversationId `21cd47d2-42be-4341-b647-b540ac23bee0`
- **Ghi chú trung thực về ngữ cảnh:** Trong phiên làm việc tự động của Antigravity, đây là ba fresh subagent context tách biệt hoàn toàn (mỗi agent nhận riêng prompt, phạm vi thư mục và lịch sử trống) thay vì người dùng mở thủ công ba cửa sổ chat riêng trên UI.

---

## 1. So sánh thời gian thực hiện

> **Nguyên tắc trung thực:** Thời gian phiên thực thi của agent được đo trực tiếp bằng mốc UTC timestamp lúc gửi lời giao và lúc nhận thông báo hoàn tất. Phần thời gian suy nghĩ/soạn lời giao của người thực hiện không có đồng hồ bấm giờ tách riêng nên ghi rõ là **chưa đo riêng bằng timestamp**, chỉ ghi nhận định tính khối lượng công sức thực tế đã bỏ ra.

| Hạng mục thời gian | Phương pháp 1: Một câu | Phương pháp 2: Lời giao dài | Phương pháp 3: Hỏi đáp, spec rồi làm |
|---|---|---|---|
| **Thời gian chuẩn bị của người giao** | Gần như bằng 0 (chỉ dán 1 câu yêu cầu) — *chưa đo riêng* | Trung bình (phải đọc trước code nền, liệt kê đủ 10 gạch đầu dòng yêu cầu và edge case vào 1 prompt dài) — *chưa đo riêng* | Trung bình–Cao ở bước giao khung quy trình, nhưng phần hỏi đáp/spec/review/plan do agent phối hợp tạo thành tài liệu rõ để rà soát — *chưa đo riêng* |
| **Mốc bắt đầu -> kết thúc phiên agent (đo thực tế)** | `03:58:58Z` -> `04:03:51Z` | `04:04:23Z` -> `04:11:30Z` | `04:11:54Z` -> `04:20:00Z` |
| **Thời gian thực thi phiên agent (đo thực tế)** | **4 phút 53 giây** (`293s`) | **7 phút 07 giây** (`427s`) | **8 phút 06 giây** (`486s`) |
| **Thời gian kiểm tra & sửa lỗi phát sinh sau đánh giá** | Cần thêm 1 vòng kiểm tra sâu mới phát hiện lỗi **T04 (cho phép đặt lại sang ngày quá khứ)** và sẽ phải tốn thêm công sửa cả backend lẫn `min` trên UI | Bộ T01–T06 đạt **6/6 PASS** ngay, nhưng vì không có bộ test lưu lại trong dự án nên người kiểm vẫn phải chạy bộ test ngoài hoặc tự viết test hồi quy | Bộ T01–T06 đạt **6/6 PASS** ngay; có sẵn bộ 9 test tự động (`tests/reschedule-booking.test.mjs`) và log RED/GREEN để kiểm chứng lại trong ~1 giây |
| **Tổng thời gian thực thi đo được (không tính thời gian chuẩn bị chưa bấm giờ)** | **4 phút 53 giây** (+ công sửa T04 nếu đưa vào production) | **7 phút 07 giây** | **8 phút 06 giây** |

---

## 2. So sánh những gì agent tự thêm, suy đoán và quyết định kỹ thuật

| Nhóm phân loại | Phương pháp 1: Một câu (`01-one-sentence`) | Phương pháp 2: Lời giao dài (`02-detailed-prompt`) | Phương pháp 3: Theo spec (`03-spec-driven`) |
|---|---|---|---|
| **Tính năng / yếu tố UI ngoài yêu cầu gốc** | - Thêm banner thông báo xanh `.notice-text` sau khi đặt lại.<br>- Tự động điền sẵn ngày mặc định là `booking.date + 1 ngày` (không kiểm tra ngày quá khứ).<br>- Hiện thêm tóm tắt `"Giữ nguyên: ... · Chuyển sang ..."` ngay trong form. | - Thêm dòng xem trước riêng `.booking-rebook-preview` (`"Ngày đã chọn: Thứ ..., DD/MM"`).<br>- Thêm banner `.notice-text` kèm viền trái đỏ.<br>- Tự điền sẵn ngày gợi ý hợp lệ (`getDefaultRebookDate`). | - Thêm dòng tóm tắt `"Giữ nguyên: ..."` và thông báo xanh `.success-text` (`"Đã đặt lại lịch sang ..."`) — **nhưng đã được ghi rõ trong `docs/specs/reschedule-booking.md` và `docs/plan.md` trước khi code**. |
| **Giải pháp kỹ thuật cần thiết** | - Hàm `isValidIsoDate` kiểm tra ngày thật trên lịch (`2026-02-30`).<br>- Giao dịch `BEGIN / COMMIT / ROLLBACK`.<br>- Nút chính `.btn-primary` `#b3121b` bo góc `8px`, giữ nguyên `reschedule` và `cancel`. | - `BEGIN IMMEDIATE` chống race condition tốt hơn `BEGIN`.<br>- `getServerTodayIso()` + `isValidIsoDate()`.<br>- `noValidate` trên form để hiển thị lỗi tiếng Việt nhất quán thay vì tooltip mặc định của trình duyệt. | - `BEGIN IMMEDIATE` kèm cờ `inTransaction` kiểm soát rollback chặt chẽ.<br>- `getTodayIsoDate()` + `isValidIsoDate()`.<br>- Bỏ qua mọi trường thừa ngoài `date` trong request body (chống client sửa lén `roomId`/`startTime`).<br>- Trả thêm `cancelledBookingId` trong response `200` hỗ trợ đối chiếu/audit.<br>- Bộ test tự động `node:test` lưu lâu dài. |
| **Những hành vi tự suy đoán (không có trong prompt / nguồn)** | - **Tự thêm luật chặn trùng ngày hiện tại** (`date === existing.date` -> `400`), không được ghi nhận ở đâu.<br>- **Bỏ sót hoàn toàn quy tắc ngày đã qua (T04 FAIL)** vì không tự suy ra việc phải chặn `date < today`.<br>- Chọn `PATCH /api/bookings/:id/rebook` trả `200`; gộp lịch đã hủy với không tồn tại thành `404`. | - **Tự thêm luật chặn trùng ngày hiện tại** (`date === existing.date` -> `400`) dù prompt chi tiết không yêu cầu.<br>- **Chọn HTTP `POST /api/bookings/:id/rebook` (`201`)** thay vì `PATCH` như `cancel`/`reschedule` sẵn có trong `server/index.js`.<br>- Gộp lịch đã hủy với không tồn tại thành `404`. | - Mọi điểm chưa có trong `request.md` (như chặn ngày quá khứ, chặn trùng ngày gốc, tách `409` cho lịch đã hủy với `404` không tồn tại, cho phép đặt sang ngày hôm nay) **đều được phân loại minh bạch thành "Quyết định bổ sung" trong `clarification-log.md`** và rà soát tại `spec-review.md` trước khi triển khai, không bị ẩn trong code. |

---

## 3. So sánh khả năng người khác đọc và tiếp nhận (Handover & Maintainability)

| Tiêu chí tiếp nhận | Phương pháp 1: Một câu | Phương pháp 2: Lời giao dài | Phương pháp 3: Theo spec |
|---|---|---|---|
| **1. Dễ hiểu** | **Trung bình:** Code ngắn nhất (`server/index.js` 180 dòng, `MyBookings.jsx` 368 dòng), dễ đọc nhanh nếu chỉ xem code, nhưng không có tài liệu giải thích bối cảnh. | **Trung bình–Khá:** Code rõ (`server/index.js` 216 dòng, `MyBookings.jsx` 419 dòng), thông báo lỗi chi tiết hơn bản 1, nhưng toàn bộ tri thức yêu cầu nằm trong lịch sử prompt chứ không nằm trong repo. | **Rất tốt:** Code gọn (`server/index.js` 207 dòng, `MyBookings.jsx` 385 dòng) đi kèm bộ tài liệu mạch lạc từ câu hỏi làm rõ -> spec -> review -> plan. |
| **2. Dễ kiểm tra** | **Thấp:** Không có tệp test lưu lại; người mới phải tự đoán danh sách ca biên và dễ bỏ sót lỗ hổng ngày quá khứ (T04). | **Trung bình:** Đạt 6/6 khi chạy test ngoài, nhưng không để lại bộ test tự động nào trong thư mục dự án nên khó chạy lại regression khi sửa về sau. | **Rất tốt:** Có sẵn `tests/reschedule-booking.test.mjs` chạy lại bằng 1 lệnh `node --test`, kèm log đối chiếu `tdd-red.txt` và `tdd-green.txt`. |
| **3. Dễ tiếp tục phát triển** | **Thấp–Trung bình:** Không rõ vì sao `date === existing.date` bị chặn hay có được phép đặt ngày quá khứ không; dễ sửa chệch ý định ban đầu. | **Trung bình:** Hành vi hiện tại đầy đủ, nhưng người tiếp quản vẫn phải đọc từng dòng `server/index.js` để suy ngược lại đặc tả nghiệp vụ; chọn `POST` hơi lệch quy ước `PATCH` của các thao tác đổi trạng thái khác. | **Rất tốt:** Chỉ cần đọc `docs/specs/reschedule-booking.md` và `docs/plan.md` để biết ngay hợp đồng API, ranh giới "Không làm" và chạy lại bộ test sau khi sửa. |
| **4. Dễ truy ra quyết định** | **Rất thấp:** Không có tài liệu quyết định; không phân biệt được đâu là yêu cầu lễ tân, đâu là điều agent tự đoán. | **Thấp:** Quyết định chỉ tồn tại trong prompt giao việc lúc chạy (nếu không lưu nhật ký ngoài thì thất lạc), các luật agent tự thêm như `date === existing.date` không có dấu vết giải thích. | **Rất tốt:** `docs/clarification-log.md` tách rõ 3 nhóm (có nguồn / suy luận / quyết định bổ sung) và `docs/spec-review.md` lưu rõ 6 điểm đã siết chặt. |
| **5. Dễ xác định phạm vi** | **Thấp:** Không có mục "Không làm"; chỉ biết phạm vi thông qua việc đọc diff code. | **Trung bình:** Prompt ban đầu khóa phạm vi khá tốt, nhưng không có tài liệu phạm vi lưu trong mã nguồn của biến thể. | **Rất tốt:** Spec có mục `Phạm vi` và `Những điều không làm` rõ ràng, khớp 100% với code đã triển khai. |

## 4. Tóm tắt số liệu định lượng

| Chỉ số | Phương pháp 1 (Một câu) | Phương pháp 2 (Lời giao dài) | Phương pháp 3 (Theo spec) |
|---|---:|---:|---:|
| Điểm bộ tiêu chí khóa trước (T01–T06) | **5 / 6** (FAIL T04) | **6 / 6** | **6 / 6** |
| Thời gian agent thực thi (đo thực tế) | **293 giây** (4p53s) | **427 giây** (7p07s) | **486 giây** (8p06s) |
| Số tệp mã nguồn ứng dụng sửa | 3 (`index.js`, `MyBookings.jsx`, `styles.css`) | 3 (`index.js`, `MyBookings.jsx`, `styles.css`) | 3 (`index.js`, `MyBookings.jsx`, `styles.css`) |
| Số tệp tài liệu & test bàn giao trong biến thể | **0** | **0** | **8** (4 tài liệu thiết kế + 1 bộ test + 3 log xác minh) |
| Build (`vite build`) | PASS (`2.16s`) | PASS (`1.83s`) | PASS (`2.44s`) |
