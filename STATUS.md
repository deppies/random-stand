# STATUS.md — Stand Gacha (JoJo)

## Trạng thái các Phase
- Phase 1 — Random Stand cơ bản: **Đã xong** (QA PASS AC, 2 vòng)
- Phase 2 — Chỉ số Stand: Chưa làm
- Phase 3 — Giới hạn 1 lần/ngày: Chưa làm
- Phase 4 — Hoàn thiện & Deploy: Chưa làm

## Stack & Lệnh chạy
- Web tĩnh HTML + CSS + JavaScript thuần (ES modules), không framework, không build, không package.
- Cài: không cần. Build: không có.
- Chạy local: `py -m http.server 8000` tại thư mục gốc → http://localhost:8000/ (cần HTTP, không mở file://).
- Test: thủ công trên trình duyệt; tham số kiểm thử `?stand=<Tên trang wiki>` (chỉ nhận Stand có trong danh sách), `?noimage=1` (giả lập thiếu hình).
- Deploy (Phase 4): copy nguyên thư mục lên GitHub Pages / Netlify / Vercel, không cần cấu hình build.

## Bản đồ file/thư mục chính
- `index.html` — khung trang: 3 khối loading / error (nút Thử lại) / result.
- `css/style.css` — bố cục tối giản (giao diện JoJo để Phase 4).
- `js/api.js` — gọi MediaWiki API, lấy + lọc danh sách Stand, lấy HTML trang, tạo link wiki.
- `js/parse.js` — trích tên, hình, Stand User, kỹ năng từ HTML đã render; `cleanText` dọn cú pháp wiki sót.
- `js/app.js` — chọn ngẫu nhiên, điều phối trạng thái, render, chống lượt tải cũ ghi đè.
- `.claude/launch.json` — cấu hình preview server local.
- `PLAN.md` — kế hoạch tổng.

## Thư viện & Quyết định kỹ thuật quan trọng
- Không thư viện ngoài.
- Nguồn dữ liệu: **JoJo's Bizarre Encyclopedia** `https://jojowiki.com/api.php`, gọi trực tiếp từ trình duyệt với `origin=*` (CORS ẩn danh), `formatversion=2`, timeout 15s.
- Lấy danh sách Stand (≈18 request song song, mỗi lần mở trang):
  - Danh mục chính: `Category:Part 3 Stands` … `Part 9 Stands`, `Thus Spoke Kishibe Rohan Stands`.
  - Novel: `Category:Light Novel Stands` + toàn bộ danh mục con lấy động (Purple Haze Feedback, JORGE JOESTAR, The Book, Golden Heart Golden Ring, El Aleph, Lonesome Tim, Synchronicity in Morioh, JoJo's Bizarre Adventure (Novel)).
  - Lọc: chỉ namespace 0 ∩ trang dùng `Template:Stand Infobox` (`list=embeddedin`) − trang dịch dạng `/xx`. Loại được trang danh sách, sandbox, nhân vật xếp nhầm.
  - Kết quả hiện tại: 240 Stand. Nhãn "Tác phẩm" lấy từ danh mục nguồn.
- Stand kiểm AC3: **Purple Haze Distortion** (Purple Haze Feedback), **Blue Thunder** (JORGE JOESTAR).
- Chi tiết Stand: `action=parse&prop=text` (HTML đã render) → `DOMParser`; đọc portable infobox (`data-source="image"`, `"user"`); kỹ năng = mục h2 "Abilities" (tối đa 12 khối), không có thì lấy đoạn mở đầu.
- Render chỉ bằng `textContent` (không chèn HTML wiki) → không XSS. Hình hotlink từ `static.jojowiki.com`, `referrerpolicy=no-referrer`, lỗi tải → ô "Không có hình".
- Trường thiếu hiển thị "Không rõ". Danh sách Stand cache trong bộ nhớ phiên (không lưu thiết bị).

## Mock tạm / Nợ kỹ thuật / Điểm lệch `PLAN.md`
- **Lệch PLAN.md (đã duyệt):** dùng jojowiki.com thay JoJo Fandom Wiki vì jojo.fandom.com chặn mọi request API bằng Cloudflare bot check (HTTP 403, không có header CORS).
- Rủi ro CORS: nếu jojowiki.com bật chặn bot/đổi CORS, app hỏng toàn bộ; chưa có nguồn dự phòng.
- Rủi ro cấu trúc wiki: phụ thuộc tên danh mục, `Template:Stand Infobox`, class `portable-infobox`/`data-source`, heading "Abilities". Wiki đổi thì cần cập nhật `api.js`/`parse.js`.
- Tốc độ: mỗi lần mở trang ≈18 request danh sách + 1 parse (≈2–3s). Có thể cache danh sách khi làm Phase 3.
- Crazy Diamond's Demonic Heartbreak: wiki không có danh mục Stand riêng; Crazy Diamond đã có qua Part 4.
- Part 1–2 không có Stand (không có danh mục).
- Stand thiếu User thật trên wiki: Les Feuilles, Light Rod Stand → hiển thị "Không rõ".
- Chưa có Stand nào thiếu hình thật; AC6 kiểm bằng `?noimage=1`.
- `[NGOÀI AC]` hoãn: `?stand=` so khớp chính xác, không chuẩn hóa `_`/chữ hoa-thường như MediaWiki.
- Chưa có git: máy chưa cài git, dự án chưa có mốc commit.
