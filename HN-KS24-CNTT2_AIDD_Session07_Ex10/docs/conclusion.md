# Kết Luận Thực Nghiệm (Conclusion) – Ex10

- **Lớp:** HN-KS24-CNTT2
- **Cơ sở kết luận:** Kết quả thực nghiệm độc lập trên 3 bản sao giống hệt nhau (`docs/copy-integrity.md`), chấm công bằng theo 6 tình huống khóa trước (`docs/evaluation-matrix.md`, `docs/test-results.md`) và bảng so sánh định lượng (`docs/comparison-report.md`).

---

## Trả lời 7 câu hỏi cốt lõi dựa trên bằng chứng

### 1. Phương pháp nào cho kết quả thực tế tốt nhất?
- **Về kết quả chức năng thuần túy trên 6 tình huống T01–T06:** **Phương pháp 2 (Lời giao dài)** và **Phương pháp 3 (Theo spec)** **đạt ngang nhau (`6/6 PASS`)**, vượt Phương pháp 1 (`5/6 PASS`, trượt T04 ngày đã qua). Cả ba đều build sạch và chạy mượt trên trình duyệt thật.
- **Về chất lượng tổng thể của sản phẩm kỹ thuật (chức năng + độ rõ hợp đồng API + bộ test lưu giữ + truy vết quyết định):** **Phương pháp 3 (Theo spec)** nhỉnh hơn nhờ tách rõ mã lỗi `409` cho lịch đã hủy với `404` không tồn tại, giữ thống nhất động từ HTTP `PATCH`, và bàn giao kèm bộ 9 test tự động (`tests/reschedule-booking.test.mjs`) đã kiểm chứng RED -> GREEN.
- *Nhận xét khách quan:* Thực nghiệm chứng minh **spec-driven không phải là cách duy nhất để đạt 6/6 chức năng** — một lời giao dài viết kỹ bởi người hiểu rõ hệ thống cũng đạt đủ 6/6 ca kiểm thử tương đương với thời gian ngắn hơn.

### 2. Phương pháp nào ít tốn công nhất?
- **Nếu chỉ tính đến lúc ra bản chạy thử đầu tiên (prototype):** **Phương pháp 1 (Một câu)** ít tốn công nhất — gần như không mất công soạn yêu cầu và agent chỉ chạy **4 phút 53 giây** (`293s`), đã hoàn thành 5/6 tình huống và giao diện dùng được ngay.
- **Nếu tính công để đạt đủ 6/6 ca đúng nghiệp vụ mà chưa cần tài liệu bàn giao:** **Phương pháp 2 (Lời giao dài)** tốn ít thời gian thực thi hơn Phương pháp 3 (**7 phút 07 giây** so với **8 phút 06 giây**) và không tốn công duyệt bộ tài liệu đặc tả 4 tệp.
- Tuy nhiên, Phương pháp 1 có "chi phí ẩn" ở khâu kiểm thử và sửa lỗi (phát sinh thêm vòng sửa T04 ngày quá khứ khi đưa vào dùng thật).

### 3. Phương pháp nào kiểm soát phạm vi tốt nhất?
- **Phương pháp 3 (Hỏi đáp, spec rồi làm)** kiểm soát phạm vi tốt nhất. Mọi quyết định không có trong tin nhắn lễ tân (như chặn ngày quá khứ, chặn trùng ngày gốc, tách mã lỗi `409`/`404`, phạm vi "Không làm") đều được viết thành văn bản và rà soát ở `clarification-log.md`, `reschedule-booking.md`, `spec-review.md` trước khi viết bất kỳ dòng code nào.
- Ở Phương pháp 1 và 2, agent đều **tự suy đoán ngầm** thêm quy tắc chặn trùng ngày hiện tại (`date === existing.date`) và tự chọn các chi tiết hợp đồng API (Phương pháp 2 thậm chí tự chọn `POST` + `201` khác quy ước `PATCH` của ứng dụng), chỉ phát hiện ra khi đọc kỹ từng dòng code.

### 4. Phương pháp nào dễ bàn giao nhất?
- **Phương pháp 3 (Hỏi đáp, spec rồi làm)** dễ bàn giao vượt trội nhất. Thư mục `variants/03-spec-driven/` chứa đủ 8 tệp tài liệu, kế hoạch, kiểm thử tự động và bằng chứng RED -> GREEN; người mới vào dự án chỉ mất vài phút đọc spec và chạy `node --test` là nắm trọn nghiệp vụ lẫn phạm vi.
- Phương pháp 1 và 2 để lại **0 tệp tài liệu và 0 tệp test** trong biến thể của mình; toàn bộ tri thức nghiệp vụ bị chôn trong code hoặc nằm rải rác trong lịch sử chat.

### 5. Khi nào nên dùng "Một câu"?
- Khi cần **dựng nhanh bản mẫu (prototype/spike)** để xem thử luồng giao diện hoặc kiểm chứng ý tưởng trong vài phút.
- Khi bài toán cực nhỏ, ít trường hợp biên, quy tắc đã quá hiển nhiên trong codebase hiện tại và chấp nhận người phát triển sẽ tự kiểm tra, bổ sung biên ở bước sau.
- Không nên dùng trực tiếp cho tính năng có ràng buộc nghiệp vụ/dữ liệu nhạy cảm nếu không có bước review biên phía sau (như bằng chứng T04 đã trượt trong thực nghiệm này).

### 6. Khi nào nên dùng "Lời giao dài tự viết"?
- Khi **người giao việc đã hiểu rõ mã nguồn và đã chốt sẵn trong đầu toàn bộ yêu cầu biên** (như trong thực nghiệm này, khi prompt nêu rõ đủ 10 điểm kiểm soát thì kết quả đạt `6/6 PASS` chỉ trong `7p07s`).
- Phù hợp cho các task phạm vi vừa, làm nhanh trong cùng một nhóm nhỏ hoặc sửa tính năng ít cần bàn giao chéo, nơi chi phí viết đầy đủ 4 tài liệu spec/review/plan là dư thừa.
- *Lưu ý cải thiện:* Nếu dùng lời giao dài cho sản phẩm thực tế, nên luôn yêu cầu thêm **"lưu lại bộ test tự động trong thư mục `tests/`"** để không mất lợi thế hồi quy.

### 7. Khi nào nên "Hỏi đáp, viết spec rồi mới làm"?
- Khi yêu cầu đầu vào **mơ hồ, ngắn gọn hoặc nhiều cách hiểu** (như tin nhắn 2 câu của lễ tân: dễ nhầm giữa *sao chép lịch* và *chuyển lịch*, chưa rõ quy tắc ngày quá khứ, lịch đã hủy, trùng ngày gốc).
- Khi tính năng **đụng tới tính toàn vẹn dữ liệu/giao dịch**, có nhiều bên liên quan, cần **bàn giao cho người khác bảo trì lâu dài** hoặc cần **truy vết rành mạch đâu là yêu cầu gốc, đâu là giả định/quyết định bổ sung**.
- Chấp nhận đầu tư thêm thời gian ban đầu (~1–3 phút trong thực nghiệm nhỏ này, hoặc nhiều hơn ở dự án lớn) để đổi lấy độ an toàn phạm vi, bộ test bền vững và chi phí bàn giao thấp.
