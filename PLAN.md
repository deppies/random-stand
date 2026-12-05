# PLAN.md — Stand Gacha (JoJo)

## 1. Mục tiêu & Phạm vi
**Bài toán:** Web tĩnh. Khi người dùng vào trang, web hiện 1 Stand ngẫu nhiên trong vũ trụ JoJo kèm hình ảnh, kỹ năng và chỉ số. Mỗi người chỉ được random 1 lần mỗi ngày.

**In-scope:**
- Nguồn Stand: manga/anime chính truyện (Part 1–9) và tiểu thuyết/light novel chính thức (Purple Haze Feedback, Jorge Joestar, Thus Spoke Kishibe Rohan novels, Crazy Diamond's Demonic Heartbreak…).
- Dữ liệu lấy trực tiếp từ JoJo's Bizarre Encyclopedia (jojowiki.com) qua MediaWiki API lúc chạy, không lưu database.
- Hiển thị: tên Stand, hình, người dùng (Stand User), tác phẩm xuất hiện, mô tả kỹ năng, bảng chỉ số (Power, Speed, Range, Durability, Precision, Potential), link về trang wiki gốc.
- Giới hạn 1 lần/ngày/thiết bị. Trong ngày, vào lại trang vẫn thấy đúng Stand đã random. Ngày tự reset lúc 00:00 theo giờ máy người dùng.

**Out-of-scope:**
- Fanfic do fan tự viết, Stand tự sáng tác, tài khoản/đăng nhập.
- Chống gian lận giới hạn ngày ở mức server. Người dùng xóa dữ liệu trình duyệt thì được random lại; chấp nhận điều này.
- Đa ngôn ngữ, lưu lịch sử nhiều ngày, chia sẻ mạng xã hội.

## 2. Ràng buộc cấp cao
- Web tĩnh, không backend, deploy được lên host miễn phí (GitHub Pages / Vercel / Netlify…).
- Gọi API wiki trực tiếp từ trình duyệt, nên phải hoạt động được với CORS của jojowiki.com.
- Hình ảnh lấy từ wiki, không tải về lưu lại. Luôn ghi nguồn và có link về trang wiki.
- Wiki thiếu hoặc lỗi dữ liệu (không có hình, không có chỉ số, API lỗi) thì trang không được trắng/vỡ.

## 3. Bản đồ Phase
| Phase | Nội dung | Demo được | Phụ thuộc |
|---|---|---|---|
| **1. Random Stand cơ bản** | Lấy danh sách Stand hợp lệ (gồm cả Stand trong novel) từ wiki, chọn ngẫu nhiên 1, hiện tên, hình, Stand User, tác phẩm, kỹ năng, link wiki. Loại trang không phải Stand. | Mở trang → thấy 1 Stand thật, F5 → Stand khác | — |
| **2. Chỉ số Stand** | Hiển thị 6 chỉ số A–E (dạng bảng hoặc biểu đồ). Chỉ số thiếu/vô hạn/không xác định hiển thị hợp lý. | Stand có chỉ số hiện đủ, Stand thiếu chỉ số không vỡ layout | Phase 1 |
| **3. Giới hạn 1 lần/ngày** | Lưu kết quả trong ngày trên thiết bị. Vào lại trong ngày → hiện đúng Stand cũ. Có thông báo/đếm ngược tới lượt random tiếp. Sang ngày mới → được random mới. | Random, F5 → vẫn Stand cũ; đổi ngày máy → Stand mới | Phase 1, 2 |
| **4. Hoàn thiện & Deploy** | Giao diện phong cách JoJo, responsive mobile, trạng thái loading/lỗi/thử lại, ghi nguồn wiki, deploy lên host miễn phí. | Truy cập link public trên điện thoại và máy tính đều chạy | Phase 1–3 |