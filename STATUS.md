# STATUS.md — Stand Gacha (JoJo)

## Trạng thái các Phase
- Phase 1 — Random Stand cơ bản: **Đã xong** (QA PASS AC)
- Phase 2 — Chỉ số Stand: **Đã xong** (QA PASS AC)
- Phase 3 — Giới hạn 1 lần/ngày: **Đã xong** (QA PASS AC)
- Phase 4 — Hoàn thiện & Deploy: Chưa làm

## Stack & Lệnh chạy
- Web tĩnh HTML + CSS + JavaScript thuần (ES modules), không framework, không build, không package.
- Cài: không cần. Build: không có.
- Chạy local: `py -m http.server 8000` tại thư mục gốc → http://localhost:8000/ (cần HTTP, không mở file://).
- http.server không chặn cache: sau khi sửa JS phải Ctrl+Shift+R / DevTools "Disable cache".
- Test thủ công trên trình duyệt: `?stand=<Tên trang wiki>` (xem thử, không lưu, không tính lượt; chỉ nhận Stand có trong danh sách), `?noimage=1` (giả lập thiếu hình). Làm lại "lần đầu trong ngày": xóa khóa localStorage `standGacha.daily`.
- Deploy (Phase 4): copy nguyên thư mục lên GitHub Pages / Netlify / Vercel, không cần cấu hình build.

## Bản đồ file/thư mục chính
- `index.html` — khung trang: khối `#daily` (Stand hôm nay / đếm ngược / lượt mới / xem thử / cảnh báo chặn lưu), loading, error (Thử lại), result (tên, hình, User, tác phẩm, Chỉ số, Kỹ năng, nguồn).
- `css/style.css` — bố cục tối giản, bảng/tab chỉ số, khối `#daily` (giao diện JoJo để Phase 4).
- `js/api.js` — gọi MediaWiki API, lấy + lọc danh sách Stand, lấy HTML trang, tạo link wiki; `WikiError.code` = mã lỗi API.
- `js/parse.js` — trích tên, hình, Stand User, kỹ năng, chỉ số (`findStats`, `classifyStat`); `cleanText`.
- `js/daily.js` — lưu/đọc/xóa bản ghi ngày (`readToday`, `saveToday`, `clearToday`), `dayKey`, `msUntilNextDay`, dò localStorage bị chặn.
- `js/app.js` — `load()` 3 chế độ (preview / saved / new), render, khối thông báo + đếm ngược (`setBanner`, `tick`), chống lượt tải cũ ghi đè.
- `.claude/launch.json` — cấu hình preview server local. `PLAN.md` — kế hoạch tổng.

## Thư viện & Quyết định kỹ thuật quan trọng
- Không thư viện ngoài.
- Nguồn: **JoJo's Bizarre Encyclopedia** `https://jojowiki.com/api.php`, gọi từ trình duyệt với `origin=*`, `formatversion=2`, timeout 15s.
- Danh sách Stand (19 request + 1 `action=parse` = 20 request khi random mới):
  - Danh mục `Part 3 Stands` … `Part 9 Stands`, `Thus Spoke Kishibe Rohan Stands`, `Light Novel Stands` + danh mục con lấy động.
  - Lọc: namespace 0 ∩ trang dùng `Template:Stand Infobox` − trang dịch `/xx`. Khoảng 240 Stand. Cache trong bộ nhớ phiên.
- Chi tiết Stand: `action=parse&prop=text` → `DOMParser`; portable infobox (`data-source="image"`, `"user"`); kỹ năng = mục h2 "Abilities" (tối đa 12 khối), không có thì lấy đoạn mở đầu.
- Chỉ số (Phase 2), cùng request parse:
  - `.stats-chart` trong `[data-source="stats"]`; nhãn/giá trị `.stats-chart-label`/`-value`; ghi chú `.stats-chart-note`.
  - Nhiều bộ từ tab `.jw-tabs` (lồng nhau được) → tab lồng, mặc định bộ đầu.
  - Ký hiệu `∞`, `∅`, `?`, `※`, `◎`; loại grade/infinite/null/unknown/note/complete/text.
  - Dự phòng: ô chữ `td[data-source=destpower|speed|…]` → bộ "một phần". Không có gì → "Wiki chưa có chỉ số cho Stand này."
  - Bảng: giá trị gốc + nghĩa tiếng Việt; ô thiếu "— Wiki không ghi"; Durability kèm "(wiki: Stamina)".
- Giới hạn ngày (Phase 3):
  - localStorage khóa `standGacha.daily` = `{v:1, date:"YYYY-MM-DD" (giờ máy), title, works}`; 1 bản ghi duy nhất, ghi đè.
  - Chỉ lưu tên + tác phẩm; vào lại trong ngày tải lại chi tiết bằng 1 request parse (không tải danh sách).
  - Bản ghi hợp lệ chỉ khi `date` == ngày hiện tại; sai định dạng/hỏng/khác ngày → coi như chưa random.
  - Chỉ lưu sau khi Stand tải xong; lỗi trước đó không tiêu lượt. Lỗi mạng khi vào lại → Thử lại ra đúng Stand đã lưu.
  - Trang đã lưu không còn trên wiki (`missingtitle`/`invalidtitle`) → xóa bản ghi, random lại.
  - Hai tab cùng random lần đầu: tab xong sau dùng Stand tab kia đã lưu, không ghi đè.
  - `tick()` mỗi giây: đếm ngược tới 00:00; ngày máy khác ngày bản ghi → báo lượt mới + nút "Nhận Stand mới".
  - localStorage bị chặn (ném lỗi khi truy cập/ghi) → random mỗi lần, hiện cảnh báo; ẩn danh vẫn lưu được thì giới hạn chạy trong phiên ẩn danh (đã duyệt).
  - `?stand=` lỗi mạng giữ tham số (Thử lại = xem thử lại); tên không có trong danh sách → bỏ tham số, Thử lại về lượt hôm nay.
- Render chỉ bằng `textContent` (không chèn HTML wiki). Hình hotlink `static.jojowiki.com`, `referrerpolicy=no-referrer`, lỗi tải → "Không có hình". Trường thiếu → "Không rõ".

## Mock tạm / Nợ kỹ thuật / Điểm lệch `PLAN.md`
- **Lệch PLAN.md (đã duyệt):** dùng jojowiki.com thay JoJo Fandom Wiki (Fandom chặn API bằng Cloudflare, 403, không CORS).
- Rủi ro CORS: jojowiki.com đổi CORS/chặn bot thì app hỏng toàn bộ; chưa có nguồn dự phòng.
- Rủi ro cấu trúc wiki: phụ thuộc tên danh mục, `Template:Stand Infobox`, `portable-infobox`/`data-source`, heading "Abilities", `stats-chart*`/`jw-tabs`.
- Crazy Diamond's Demonic Heartbreak: không có danh mục riêng; Crazy Diamond đã có qua Part 4. Part 1–2 không có Stand.
- Stand thiếu User thật: Les Feuilles, Light Rod Stand → "Không rõ". Chưa có Stand thiếu hình thật (kiểm bằng `?noimage=1`).
- `[NGOÀI AC]` chấp nhận: chỉnh giờ máy qua lại giữa các ngày thì random thêm lượt (đúng yêu cầu "khác ngày, kể cả lùi giờ máy, được random mới"; chống gian lận ngoài phạm vi).
- `[NGOÀI AC]` hoãn: `?stand=` so khớp chính xác, không chuẩn hóa `_`/hoa-thường như MediaWiki.
- `[NGOÀI AC]` hoãn: Stand trùng tên infobox (vd "Killer Queen (JoJolion)" hiện tên gốc) → dễ nhầm chỉ số.
- `[NGOÀI AC]` hoãn: tab con chỉ số không nhớ lựa chọn khi quay lại tab cha.
- Ghi chú biểu đồ không bắt đầu bằng ※ vẫn hiện như wiki (vd "JOJOVELLER").
