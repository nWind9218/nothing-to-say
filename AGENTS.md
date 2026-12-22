# Nothing to Say

Các agent làm việc với dự án này phải đọc [skill nothing-to-say](.agents/skills/nothing-to-say/SKILL.md) trước khi thiết kế, triển khai, kiểm thử hoặc sửa tài liệu game.

Tra trạng thái nguồn tại [docs/README.md](docs/README.md) trước khi mở tài liệu. Chỉ dùng các nguồn `active` làm căn cứ. Ghi thay đổi sản phẩm và việc ngừng sử dụng nguồn vào [changelogs.md](changelogs.md).

Mỗi commit thay đổi dự án phải bao gồm mục ghi nhận tương ứng trong `changelogs.md`. Trước khi push, kiểm tra các commit sắp đẩy đều đã được ghi nhận. Áp dụng quy trình trong skill cho cả công việc chỉ liên quan đến Git.

Khi làm việc với Cloudflare, dùng CLI `cf` nếu dự án không có tệp cấu hình Wrangler. Nếu dự án có cấu hình Wrangler, dùng Wrangler.
