### NHIỆM VỤ PHASE 5: Việt hóa mô tả kỹ năng Stand

1. QUY TRÌNH BẮT BUỘC:
- Kích hoạt skill `role-coder`. Làm trên nhánh `phase-5/viet-hoa-ky-nang` của repo `deppies/random-stand`. Đọc `PLAN.md`, sau đó đọc `STATUS.md`. Phase 5 phụ thuộc Phase 1 và 3, cả hai đã PASS AC.
- Nếu có mâu thuẫn ảnh hưởng trực tiếp tới việc Việt hóa, hỏi trước khi sửa. Sau khi triển khai và tự kiểm tra, commit và push phần thay đổi lên cùng nhánh. Bàn giao cho QA theo skill, chỉ cập nhật `STATUS.md` sau khi người dùng xác nhận PASS AC.

2. MỤC TIÊU & PHẠM VI:
- Khi mở một Stand, người đọc thấy nội dung mục Kỹ năng bằng tiếng Việt tự nhiên. Áp dụng cho toàn bộ danh sách có thể quay, kể cả Stand trong tiểu thuyết và các phiên bản trùng tên hiển thị.
- Dịch tiêu đề phụ, đoạn văn, gạch đầu dòng và đoạn giới thiệu dự phòng. Giữ đúng tên riêng, điều kiện kích hoạt, giới hạn và con số trong nguồn. Giữ cấu trúc và thứ tự của tối đa 12 khối đang hiển thị.
- Giữ stack web tĩnh hiện tại. Giao diện ngoài mục Kỹ năng, cơ chế quay và triển khai hosting nằm ngoài phạm vi. Nếu cần đổi tên hoặc xóa file cốt lõi của Phase trước, hỏi trước.

3. TIÊU CHÍ NGHIỆM THU (AC):
- AC1: Đối chiếu độ phủ với danh sách Stand có thể quay. Mỗi trang có nội dung nguồn đều hiển thị được nội dung tiếng Việt khi hoạt động bình thường. Kiểm tra thực tế ít nhất một Stand trong tiểu thuyết.
- AC2: Mở `?stand=Killer%20Queen` và `?stand=Killer%20Queen%20(JoJolion)`. Đối chiếu từng bản dịch với bài wiki được liên kết trên thẻ. Mô tả phải đúng phiên bản, đúng cơ chế và giữ thứ tự các khối.
- AC3: Khi wiki thiếu mục Abilities, hiện đoạn giới thiệu bằng tiếng Việt. Khi thiếu cả hai, báo wiki chưa có mô tả. Khi nguồn có mô tả nhưng bản dịch lỗi, báo đúng tình trạng bằng tiếng Việt và vẫn mở được liên kết nguồn.
- AC-Reg: Quay một Stand, tải lại trong ngày, mở xem thử Stand khác rồi quay về trang chính. Stand hôm nay và lượt quay được bảo toàn, kể cả khi bản dịch lỗi. Tên, hình, chỉ số và liên kết wiki vẫn hoạt động.
