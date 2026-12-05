# Stand Gacha (JoJo)

## Trạng thái các Phase

- Phase 1 — Random Stand cơ bản đã PASS AC.
- Phase 2 — Chỉ số Stand đã PASS AC.
- Phase 3 — Giới hạn một lượt mỗi ngày đã PASS AC.
- Phase 4 — Đã triển khai giao diện JoJo, bố cục responsive, trạng thái tải/lỗi và ghi nguồn. Chưa có xác nhận nghiệm thu triển khai hosting trong hồ sơ Phase này.
- Phase 5 — Việt hóa kỹ năng đã PASS AC ngày 06/12/2026 trên commit `6398688`. Đã kiểm tra 240 Stand, 1.683 khối kỹ năng và 240 đoạn giới thiệu dự phòng.

## Stack & Lệnh chạy

- Web tĩnh dùng HTML, CSS và JavaScript ES modules. Không có bước cài dependency hoặc build.
- Tại thư mục gốc, chạy `python -m http.server 8000` và mở http://localhost:8000/.
- Kiểm thử bằng trình duyệt. Dùng `?stand=<tên trang wiki>` để xem thử, `?noimage=1` để giả lập thiếu hình. Xóa khóa `standGacha.daily` trong hồ sơ kiểm thử để tạo lượt mới.
- Khi phát hành, phục vụ cả `data/abilities-vi/` cùng HTML, CSS và JavaScript.

## Bản đồ file/thư mục chính

- `index.html` và `css/style.css` định nghĩa thẻ Stand, bảng chỉ số, thông báo lượt ngày và giao diện responsive.
- `js/api.js` lấy danh sách, HTML và liên kết bài wiki. `js/parse.js` trích tên, hình, chủ nhân, chỉ số, kỹ năng và đoạn mở đầu.
- `js/abilities-vi.js` tra bản dịch trong `data/abilities-vi/`. README tại đây ghi nguồn, giấy phép và cách cập nhật.
- `js/daily.js` quản lý bản ghi theo ngày. `js/app.js` điều phối lượt mới, tải lại, xem thử, đếm ngược và hiển thị kết quả.
- `PLAN.md` ghi kế hoạch tổng. `PHASE-5.md` chứa tiêu chí nghiệm thu Việt hóa.

## Thư viện & Quyết định kỹ thuật quan trọng

- Trình duyệt gọi MediaWiki API của jojowiki.com với `origin=*` và thời hạn chờ 15 giây. Danh sách lấy từ Part 3–9, Thus Spoke Kishibe Rohan và các danh mục light novel, lọc theo Stand Infobox và loại trang dịch.
- HTML từ wiki được đọc bằng DOMParser. Văn bản hiển thị bằng textContent, hình tải từ wiki. Bảng chỉ số hỗ trợ nhiều bộ, tab lồng, ký hiệu đặc biệt và dữ liệu thiếu.
- Kỹ năng giữ thứ tự tối đa 12 khối từ mục Abilities, gồm cả khung kỹ thuật. Khi mục này trống, ứng dụng dùng đoạn mở đầu.
- Bản dịch tĩnh khớp tên trang MediaWiki đầy đủ và nguyên văn từng khối. Hai bản Killer Queen dùng hai bộ bản dịch riêng. Mỗi lượt chỉ tải tệp JSON chứa nhóm tên đang xem.
- localStorage lưu một bản ghi phiên bản 1 theo ngày của thiết bị, gồm ngày, tên trang và tác phẩm. Lượt đã lưu tải lại đúng bài. Xem thử và lỗi tải bản dịch giữ nguyên bản ghi.
- Hai tab quay cùng lúc ưu tiên kết quả đã lưu. Khi bộ nhớ bị chặn, ứng dụng cảnh báo và cho quay lại. Khi bài đã lưu bị xóa, ứng dụng chọn lại Stand.

## Mock tạm / Nợ kỹ thuật / Điểm lệch `PLAN.md`

- Dữ liệu chạy thật phụ thuộc CORS, API và cấu trúc HTML của JoJo Wiki. Khi wiki đổi nguyên văn hoặc thêm trang Stand, cần cập nhật tệp dịch. Trong thời gian đó, mục Kỹ năng báo lỗi tiếng Việt và dẫn đến bài gốc.
- Cơ chế giới hạn lượt dựa vào giờ máy và localStorage. Đổi ngày hoặc xóa dữ liệu thiết bị có thể tạo lượt mới.
- Tham số `?stand=` yêu cầu tên trang chính xác. Tab chỉ số con chưa nhớ lựa chọn khi đổi tab cha.
