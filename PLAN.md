# PLAN.md — Stand Gacha (JoJo)

## 1. Mục tiêu & Phạm vi
**Bài toán:** Web tĩnh. Khi người dùng vào trang, web hiện 1 Stand ngẫu nhiên trong vũ trụ JoJo kèm hình ảnh, kỹ năng và chỉ số. Mỗi người chỉ được random 1 lần mỗi ngày.

**In-scope:**
- Nguồn Stand: manga/anime chính truyện (Part 1–9) và tiểu thuyết/light novel chính thức (Purple Haze Feedback, Jorge Joestar, Thus Spoke Kishibe Rohan novels, Crazy Diamond's Demonic Heartbreak…).
- Dữ liệu lấy trực tiếp từ JoJo's Bizarre Encyclopedia (jojowiki.com) qua MediaWiki API lúc chạy, không lưu database.
- Hiển thị: tên Stand, hình, người dùng (Stand User), tác phẩm xuất hiện, mô tả kỹ năng, bảng chỉ số (Power, Speed, Range, Durability, Precision, Potential), link về trang wiki gốc.
- Mục **Kỹ năng** hiển thị bằng tiếng Việt cho toàn bộ danh sách Stand có thể quay, kể cả Stand trong tiểu thuyết. Dịch tiêu đề phụ, đoạn văn, danh sách và đoạn giới thiệu khi wiki thiếu mục *Abilities*. Giữ đúng tên riêng, điều kiện kích hoạt, giới hạn và con số mà nguồn nêu.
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
| **5. Việt hóa mô tả kỹ năng** | Hiển thị bản tiếng Việt ứng với đúng trang wiki của từng Stand trong mục Kỹ năng. | Xem thử hai phiên bản Killer Queen, đối chiếu mô tả với từng nguồn, rồi kiểm tra lượt quay trong ngày. | Phase 1 và 3 |

**Nghiệm thu Phase 5**

- Đối chiếu danh sách có thể quay, gồm cả Stand tiểu thuyết. Mỗi trang có mô tả nguồn đều phải có nội dung tiếng Việt khi hoạt động bình thường. Thông báo thiếu bản dịch chỉ dùng khi có sự cố.
- Mở `?stand=Killer%20Queen` và `?stand=Killer%20Queen%20(JoJolion)`. So từng bản với liên kết wiki trên thẻ Stand. Bản dịch phải khớp năng lực và giới hạn của đúng phiên bản, giữ thứ tự tiêu đề, đoạn văn và gạch đầu dòng trong tối đa 12 khối đang hiển thị.
- Với trang thiếu mục *Abilities*, đoạn giới thiệu dự phòng cũng phải bằng tiếng Việt. Nếu nguồn thiếu cả hai, mục Kỹ năng báo wiki chưa có mô tả. Nếu nguồn có nội dung nhưng bản dịch tạm thời không tải được, mục này báo lỗi bằng tiếng Việt và người đọc vẫn mở được bài gốc.
- Quay một Stand, tải lại trong ngày và mở chế độ xem thử. Hai lần đầu phải hiện cùng Stand với mô tả tiếng Việt. Xem thử một Stand khác hoặc gặp lỗi bản dịch vẫn bảo toàn kết quả trong ngày. Kiểm tra tên, hình, chỉ số và liên kết nguồn hoạt động như trước.
