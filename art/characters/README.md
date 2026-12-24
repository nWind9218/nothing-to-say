# Tài nguyên nhân vật

Chạy các lệnh dưới đây từ thư mục gốc của dự án. Bản chơi dùng GLB trong [export/glb](export/glb/) và mã trong [play](play/). Git thường chứa đủ dữ liệu để chạy game.

## Cộng tác

Làm theo [hướng dẫn cập nhật và tạo nhánh](../../README.md#cộng-tác-từ-bản-đã-clone). Nguồn Blender và phim mẫu đi kèm bản clone. Thư mục review/ đã chứa đủ 69 tệp của Vo-xuong.zip. Git lưu gói ZIP trong [bốn phần](review/Vo-xuong.parts/). `npm ci` tự ghép lại tại `art/characters/review/Vo-xuong.zip` và kiểm tra SHA-256. Nếu đã có ZIP khác, đổi tên bản cũ rồi chạy `npm run art:restore`. Khi cập nhật ZIP nguồn, chạy `npm run art:pack` và commit cả thư mục các phần.

| Vị trí | Nội dung |
| --- | --- |
| `Trio.blend`, `Trio-Motion.blend` | Bộ ba nhân vật và hoạt ảnh |
| `River-360.blend`, `Thu-may.blend` | Cảnh xuồng trên sông và thử máy |
| [review](review/) | Video, GIF, ảnh đối chiếu |
| [motion](motion/) | Mã dựng hoạt ảnh và cảnh |
| [export](export/README.md) | Quy trình xuất GLB cho Babylon.js |

Giữ các đường dẫn này khi dựng lại. Xem [tài liệu nhân vật](../../docs/characters.md) và [cấu trúc bản web](../../docs/game.md).
