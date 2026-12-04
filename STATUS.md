# STATUS.md — Stand Gacha (JoJo)

## Trạng thái các Phase
- Phase 1 — Random Stand cơ bản: **Đã xong** (QA PASS AC)
- Phase 2 — Chỉ số Stand: **Đã xong** (QA PASS AC)
- Phase 3 — Giới hạn 1 lần/ngày: Chưa làm
- Phase 4 — Hoàn thiện & Deploy: Chưa làm

## Stack & Lệnh chạy
- Web tĩnh HTML + CSS + JavaScript thuần (ES modules), không framework, không build, không package.
- Cài: không cần. Build: không có.
- Chạy local: `py -m http.server 8000` tại thư mục gốc → http://localhost:8000/ (cần HTTP, không mở file://).
- http.server không chặn cache: sau khi sửa JS phải Ctrl+Shift+R / DevTools "Disable cache".
- Test: thủ công trên trình duyệt; `?stand=<Tên trang wiki>` (chỉ nhận Stand có trong danh sách), `?noimage=1` (giả lập thiếu hình).
- Deploy (Phase 4): copy nguyên thư mục lên GitHub Pages / Netlify / Vercel, không cần cấu hình build.

## Bản đồ file/thư mục chính
- `index.html` — khung trang: 3 khối loading / error (nút Thử lại) / result (tên, hình, User, tác phẩm, Chỉ số, Kỹ năng, nguồn).
- `css/style.css` — bố cục tối giản + bảng/tab chỉ số (giao diện JoJo để Phase 4).
- `js/api.js` — gọi MediaWiki API, lấy + lọc danh sách Stand, lấy HTML trang, tạo link wiki.
- `js/parse.js` — trích tên, hình, Stand User, kỹ năng, chỉ số (`findStats`, `classifyStat`) từ HTML đã render; `cleanText` dọn cú pháp wiki sót.
- `js/app.js` — chọn ngẫu nhiên, điều phối trạng thái, render (kể cả `renderStats` bảng + tab), chống lượt tải cũ ghi đè.
- `.claude/launch.json` — cấu hình preview server local.
- `PLAN.md` — kế hoạch tổng.

## Thư viện & Quyết định kỹ thuật quan trọng
- Không thư viện ngoài.
- Nguồn: **JoJo's Bizarre Encyclopedia** `https://jojowiki.com/api.php`, gọi từ trình duyệt với `origin=*`, `formatversion=2`, timeout 15s.
- Danh sách Stand (19 request mỗi lần mở trang + 1 `action=parse` = 20 request/lượt):
  - Danh mục `Part 3 Stands` … `Part 9 Stands`, `Thus Spoke Kishibe Rohan Stands`, `Light Novel Stands` + danh mục con lấy động.
  - Lọc: namespace 0 ∩ trang dùng `Template:Stand Infobox` − trang dịch `/xx`. Hiện 240 Stand.
- Chi tiết Stand: `action=parse&prop=text` → `DOMParser`; đọc portable infobox (`data-source="image"`, `"user"`); kỹ năng = mục h2 "Abilities" (tối đa 12 khối), không có thì lấy đoạn mở đầu.
- Chỉ số (Phase 2), cùng request parse, không gọi thêm API:
  - Nguồn chính: biểu đồ `.stats-chart` trong `[data-source="stats"]` của infobox chính; cặp `.stats-chart-label`/`.stats-chart-value`; ghi chú `.stats-chart-note`.
  - Nhiều bộ: nhãn lấy từ tab `.jw-tabs` (lồng nhau được, vd Echoes ACT3 → Part 4/Part 5) → render tab lồng, mặc định bộ đầu.
  - Ký hiệu đặc biệt đọc cả chữ hiện + tên trong popup ẩn: `∞`, `∅`(Null), `?`, `※`, `◎`(Complete). Phân loại: grade/infinite/null/unknown/note/complete/text.
  - Dự phòng khi không có biểu đồ: ô chữ `td[data-source=destpower|speed|range|stamina|precision|potential]` → bộ "một phần" (6 Stand chỉ có Range).
  - Không có gì → "Wiki chưa có chỉ số cho Stand này." (không vẽ bảng rỗng).
  - Hiển thị dạng bảng: giá trị gốc + nghĩa tiếng Việt (A Rất tốt … E Rất kém); ô thiếu "— Wiki không ghi". Durability ghi kèm "(wiki: Stamina)".
  - Khảo sát 04/12/2026: 147 đủ 6 chỉ số, 87 không có, 6 chỉ có Range, 6 nhiều bộ.
- Render chỉ bằng `textContent` (không chèn HTML wiki) → không XSS. Hình hotlink `static.jojowiki.com`, `referrerpolicy=no-referrer`, lỗi tải → "Không có hình".
- Trường thiếu hiển thị "Không rõ". Danh sách Stand cache trong bộ nhớ phiên (không lưu thiết bị).

## Mock tạm / Nợ kỹ thuật / Điểm lệch `PLAN.md`
- **Lệch PLAN.md (đã duyệt):** dùng jojowiki.com thay JoJo Fandom Wiki (Fandom chặn API bằng Cloudflare, 403, không CORS).
- Rủi ro CORS: jojowiki.com đổi CORS/chặn bot thì app hỏng toàn bộ; chưa có nguồn dự phòng.
- Rủi ro cấu trúc wiki: phụ thuộc tên danh mục, `Template:Stand Infobox`, class `portable-infobox`/`data-source`, heading "Abilities", class `stats-chart*`/`jw-tabs`. Wiki đổi thì cập nhật `api.js`/`parse.js`.
- Tốc độ: mỗi lần mở trang 20 request (≈2–3s). Có thể cache danh sách khi làm Phase 3.
- Crazy Diamond's Demonic Heartbreak: không có danh mục Stand riêng; Crazy Diamond đã có qua Part 4. Part 1–2 không có Stand.
- Stand thiếu User thật: Les Feuilles, Light Rod Stand → "Không rõ". Chưa có Stand thiếu hình thật (kiểm bằng `?noimage=1`).
- `[NGOÀI AC]` hoãn: `?stand=` so khớp chính xác, không chuẩn hóa `_`/hoa-thường như MediaWiki.
- `[NGOÀI AC]` hoãn: Stand trùng tên infobox (vd "Heaven's Door (The JOJOLands)", "Killer Queen (JoJolion)" đều hiện tên gốc) → dễ nhầm chỉ số; cân nhắc hiện tên trang khi trùng.
- `[NGOÀI AC]` hoãn: tab con chỉ số không nhớ lựa chọn khi quay lại tab cha (Echoes ACT3 về Part 4).
- Ghi chú biểu đồ không bắt đầu bằng ※ vẫn hiện như wiki (vd Killer Queen (JoJolion): "JOJOVELLER").
