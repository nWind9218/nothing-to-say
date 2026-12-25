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

## Chèo hai mạn và khởi động máy

Trong bản game, [máy trạng thái](../../src/characters/actions.mjs) chọn hành động và mạn. [Bộ chuyển động](play/scene.mjs) đặt khớp tay, cán và dây theo bảy đường cong lấy mẫu từ Blender. Các đường cong chỉ điều khiển hình ảnh. Luật tính lực dây và nấc khởi động nằm trong [starter.mjs](../../src/characters/starter.mjs).

Cảnh kiểm tra có 396 khung ở 60 hình/giây. Đối chiếu mốc 27 và 68 cho hai mạn, 113 khi gãy, 160 và 202 cho bàn tay, 249 khi hụt lực, 279–360 cho bốn cú giật. Mặt nước phẳng trong cảnh là mốc đo độ ngập. Sóng và dòng chảy của bản chơi do Babylon dựng.

Để dựng lại từ thư mục gốc với Blender 4.5, dùng các lệnh dưới đây. Muốn giữ đường cong tự chỉnh, mở `dist/Nothing-to-Say-Timing.blend`, sửa các kênh trên đối tượng `Nhịp • Motion controls` rồi lưu. Thay `--factory-startup` trong **cả hai** lệnh Blender bằng đường dẫn tệp đó. Tệp `Nothing-to-Say-Actions.blend` chứa chuyển động đã dựng và được tạo lại ở lệnh Blender thứ hai.

```powershell
New-Item -ItemType Directory -Force dist | Out-Null
blender -b --factory-startup -P art/characters/motion/action_curves.py
node art/characters/motion/action_review.mjs
blender -b --factory-startup -P art/characters/motion/action_curves.py -P art/characters/motion/action_review.py
node --test scripts/characters/test-game-motion.mjs
```

Giữ các đường dẫn này khi dựng lại. Xem [tài liệu nhân vật](../../docs/characters.md) và [cấu trúc bản web](../../docs/game.md).
