---
name: nothing-to-say
description: Tra cứu đặc tả và duy trì lịch sử phát triển của Nothing to Say, game lái xuồng hai người. Dùng khi thiết kế, triển khai, kiểm thử, sửa tài liệu, commit hoặc push thay đổi của dự án.
---

# Nothing to Say

## Tra cứu cơ chế

1. Mở [danh mục nguồn](../../../docs/README.md) trước. Kiểm tra trạng thái của từng nguồn ngay trước khi dùng.
2. Dùng mục **Đặc tả kỹ thuật game lái thuyền 2 người** cho cơ chế điều khiển, vật lý và quy tắc nền. Dùng mục **Thuật ngữ game lái xuồng** để hiểu thuật ngữ, xem ví dụ và đối chiếu mô phỏng. Với thiết kế bản đồ, lộ trình 6 màn, thông số sông, Combo Domino và cơ chế Seed/Checkpoint Respawn, dùng nhóm tài liệu **Map v0.9 Final** (`docs/map/`) và bộ sinh `src/map/levels.js` đã đăng ký `active` trong danh mục.
3. Khi hai nguồn khác nhau, đọc mục liên quan trong đặc tả trước. Kiểm tra xem thông số trong sổ tay có được ghi là giá trị để chơi thử, hay quyết định trong đặc tả còn chờ duyệt. Ghi rõ điểm chưa chốt nếu nó ảnh hưởng đến phần việc đang làm. Nếu nguồn active không mở được hoặc chưa đủ chi tiết, báo rõ khoảng trống và xin quyết định khi công việc phụ thuộc vào đó.
4. Bỏ qua mọi nguồn `deprecated` khi tra cứu, thiết kế, triển khai và kiểm thử. Dùng thông tin lưu trong danh mục và changelog để truy vết thay đổi.

## Cập nhật nguồn khi triển khai thay đổi

- Khi chủ dự án đánh dấu một nguồn đã hết hiệu lực, cập nhật trạng thái của nguồn thành `deprecated` trong [danh mục nguồn](../../../docs/README.md).
- Khi một triển khai mới đã được áp dụng và kiểm chứng khiến tài liệu hiện tại hết giá trị sử dụng, tự động đánh dấu nguồn đó là `deprecated` trong cùng thay đổi. Dẫn tới tài liệu thay thế phản ánh hành vi đã kiểm chứng và đăng ký tài liệu đó là `active`. Với artifact chứa nhiều cơ chế, giữ phần còn hiệu lực bằng mục riêng theo phần hoặc bản kế nhiệm trước khi ngừng dùng toàn bộ nguồn. Một chênh lệch chưa rõ là lỗi triển khai hay thay đổi chủ đích cần được làm rõ trước khi cập nhật trạng thái.
- Giữ lại mục đã ngừng dùng để truy vết. Ghi ngày, phần bị thay thế, lý do và đường dẫn tới nguồn kế nhiệm nếu đã có.

## Ghi changelog trước khi commit và push

- Trước mỗi commit thay đổi dự án, thêm hoặc cập nhật mục tương ứng trong [changelogs.md](../../../changelogs.md) và đưa thay đổi đó vào cùng commit. Áp dụng cho mã game, asset, tài liệu và cấu hình. Ghi cụ thể những gì thay đổi theo diff chuẩn bị commit.
- Trước khi push, đối chiếu các commit sắp đẩy với changelog. Nếu còn thay đổi chưa được ghi nhận trong một commit đã có, bổ sung mục còn thiếu bằng một commit trước khi push.
- Ghi thay đổi đang phát triển dưới mục **Chưa phát hành**. Khi có phiên bản phát triển hoặc bản phát hành được xác nhận, thêm tên phiên bản và ngày nếu đã biết. Ghi rõ đây là mốc đặc tả hay bản game.
