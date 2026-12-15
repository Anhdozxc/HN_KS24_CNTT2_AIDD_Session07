# Kiểm Chứng Toàn Vẹn Ba Bản Sao Độc Lập (Copy Integrity) – Ex10

- **Lớp:** HN-KS24-CNTT2
- **Thời điểm xác minh trước thực nghiệm:** `2026-12-15T03:57:52.996Z` (`2026-12-15 10:57:52 +07:00`)
- **Bằng chứng gốc:** `evidence/copy-integrity-checksums.txt`

## 1. Xác nhận tính độc lập và đồng nhất ban đầu

| Bản sao | Đường dẫn | Số tệp nguồn | Khớp SHA256 100% với `starter-booking-app` | `.git` lồng nhau | Cơ sở dữ liệu độc lập |
|---|---|---:|---|---:|---|
| Nguồn gốc | `starter-booking-app/` | 14 | Tham chiếu | 0 | Không dùng cho thực nghiệm |
| Bản 1 (Một câu) | `variants/01-one-sentence/starter-booking-app/` | 14 | **Đúng (14/14 tệp khớp)** | 0 | `variants/01-one-sentence/starter-booking-app/server/data.db` |
| Bản 2 (Lời giao dài) | `variants/02-detailed-prompt/starter-booking-app/` | 14 | **Đúng (14/14 tệp khớp)** | 0 | `variants/02-detailed-prompt/starter-booking-app/server/data.db` |
| Bản 3 (Theo spec) | `variants/03-spec-driven/starter-booking-app/` | 14 | **Đúng (14/14 tệp khớp)** | 0 | `variants/03-spec-driven/starter-booking-app/server/data.db` |

- Không có tệp `server/data.db` nào dùng chung giữa ba bản sao.
- Mỗi bản sao được cài đặt `node_modules/` độc lập trước khi bắt đầu thực nghiệm và bị loại trừ khỏi Git qua `.gitignore`.
- Mỗi lượt thực nghiệm được giao cho một **fresh subagent context độc lập** với phạm vi bị khóa chặt vào đúng thư mục bản sao của phương pháp đó.

## 2. Bảng SHA256 Manifest (14 tệp giống hệt nhau ở nguồn và cả 3 bản sao)

| Đường dẫn tương đối | SHA256 |
|---|---|
| `.gitignore` | `F9DDB728293CBB54B96EC9475B96DEE18E380E3C07C349D10B202959979D02E9` |
| `AGENTS.md` | `A9621A3C99B4DCA6D1B3E281F410E2F3B0ABF8462EECE6E8E13AACA6995D450B` |
| `index.html` | `903787087CD239657B9ABBBC227B4440A3F716607383E3834F7D65AC0E9EE74F` |
| `package-lock.json` | `26A04B3633D5451C8E9698E0BC8524780045311AA35B540CF510AC9997AD634C` |
| `package.json` | `FDF8097E8102B49B942414C3BA44A59935D31B813526B7650959BBB321D05A41` |
| `server/db.js` | `BD18D342C53CC98D151CBF1D4B5233CA77A5FF2F98B63798CA36C4FDD1997BC6` |
| `server/index.js` | `1C4724144A581984B08D5F52938FA0EFD8152F1BAD63DEBD378FB0311B3C0029` |
| `server/show-bookings.js` | `CEF952D20AC95DBC9CAF0B64B99AB6F0438156201A6953BF2D86A5CF3136A898` |
| `src/BookingForm.jsx` | `0948EE69D24180BA94B033BC4EEF24D688655E15A3FF7944586B5F5936F04CD1` |
| `src/main.jsx` | `CA108C0E856129B94013A0018B9EF723CE5D2A061356993F5E8CE127FACD7BF37` |
| `src/MyBookings.jsx` | `26F38D08F1F9D6CE21227E2B8BB7FD39547D6DFD6A6D27C94AEA563F08147CA4` |
| `src/Rooms.jsx` | `276B5C3088A292E86DA6DEA8C3F4F95C69965CEE9340086FE057B9E0BCC9A76A` |
| `src/styles.css` | `06A78770AD99139970B90C3EB5B12FF6DE48968678D10493E3AA546F6A4C5023` |
| `vite.config.js` | `8DE035C681CD220EBE300C632D55BE799EEB25C07D7616DB61C8031AA74D80F3` |
