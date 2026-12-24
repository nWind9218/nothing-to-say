# Gói khung cảnh Rạch dừa Bến Tre · v1.0.0

Khung cảnh và 20 vật cản chủ dự án chốt ngày 2026-12-24, chạy trên dữ liệu [Map v0.10](../map/levels.js) (màn 3, s = 620–1.362 m).

![Rạch dừa Bến Tre](previews/map.jpg)

## Xem thử

Mở [demo/index.html](demo/index.html) để chạy map, [demo/obstacles.html](demo/obstacles.html) để xem từng vật cản, [demo/embed.html](demo/embed.html) là ví dụ nhúng vào game. Mở thẳng bằng Chrome được, không cần server.

## Cấu trúc

| Thư mục | Nội dung |
| :--- | :--- |
| `manifest.json` | Danh mục asset: id, đường dẫn, kích thước, số tam giác, thông số gameplay v0.9 |
| `loader.js` | Nạp mọi script đúng thứ tự |
| `core/` | `kit.js` (sông, đất, nước, ánh sáng, vật liệu), `props.js` (cây, nhà), `environment.js` (API cho game) |
| `core/boat-crew.js`, `core/preview.js`, `core/hud.css` | Chỉ dùng cho trang xem thử. Thay bằng nhân vật và HUD của game |
| `shared/` | Hàm dùng chung cho vật cản |
| `maps/rach-dua-ben-tre/` | Màu sắc, ánh sáng và cách bày cảnh của map |
| `obstacles/` | 20 vật cản, mỗi loại một file, có hoạt cảnh |
| `models/` | 39 file `.glb` tĩnh cho Blender, Unity, Godot |
| `previews/` | Ảnh xem trước |

## Nhúng vào game Babylon.js

```html
<script src="src/environment/loader.js"></script>
```

```js
const env = NTS.createEnvironment(scene, { map: 'rach-dua-ben-tre', leg: 1, camera });
env.addCaster(boatRoot);                       // xuồng có bóng đổ và phản chiếu
// mỗi khung hình
boatRoot.position.copyFrom(env.toWorld(s, y)); // (s, y) theo Map v0.10, y > 0 là bờ trái
env.update(dt, s, y);
```

- `leg` là 1, 2 hoặc 3. Ba chặng gối nhau và cùng phủ đủ 20 loại.
- Tắt một loại: `obstacles: { rain: false }`.
- Nếu trang đã nạp Babylon.js, `loader.js` dùng bản đó. Gói được thử với bản 9.40.0.
- Đổi seed bằng `MAP_DATA.buildCampaign(seed)` trước khi tạo cảnh, gán `levels` mới vào `MAP_DATA.levels`. Chưa kiểm tra bày cảnh với seed khác mặc định.
- Dùng một `Scene` cho mỗi chặng. Khi chuyển chặng, gọi `scene.dispose()` rồi tạo lại.

### Nhúng vào game hệ tay phải, nhiều màn

Bản chơi web không dùng `createEnvironment`. Nó gọi thẳng bộ dựng để nạp dần cả sáu màn, xem [`web/journey.mjs`](../../web/journey.mjs).

| Tùy chọn hoặc dữ liệu | Tác dụng |
| :--- | :--- |
| `bare` | Bỏ qua bước dựng đất và nước, game tự dựng theo ô. Tuyến sông lấy từ `river` do game đưa vào |
| `mirrored` | Lật chữ trên biển cho scene hệ tay phải. Dữ liệu sông đưa vào phải đổi dấu `y` |
| Chặng dạng `{ open: true, part, from, to, box, … }` | Bày cảnh cho một đoạn sông bất kỳ. `part` chọn phần cần dựng, xem chú thích đầu [`map.js`](maps/rach-dua-ben-tre/map.js) |
| `beat.type` | Loại vật cản của mỗi hàm hoạt cảnh, để game chạy vật chuyển động theo giờ mô phỏng |
| `metadata.drive` của vịt | Thêm `free`, `h`, `spin` để vật lý hất vịt lên và xoay |
| `metadata.down` của trâu | Đặt `true` thì trâu bỏ lượt trồi, dùng khi xuồng đang ở trên |

## Hệ trục

Trong game: mét, tay trái, mặt nước y = 0. Cục bộ của vật cản: +z xuôi dòng, +x bờ phải, +y lên. File `.glb` theo chuẩn glTF tay phải: +z xuôi dòng, −x bờ phải.

## Vật cản

| Loại | Tên | Mẫu đã chốt | File | Tam giác (glb) |
| :--- | :--- | :--- | :--- | ---: |
| `rock` | Đá ngầm | Đá cuội rêu, cò đậu | [mã](obstacles/rock.js) · [glb](models/obstacles/rock.glb) · [ảnh](previews/rock.jpg) | 9.454 |
| `gate` | Cửa gắt | Hàng đá hàn | [mã](obstacles/gate.js) · [glb](models/obstacles/gate.glb) · [ảnh](previews/gate.jpg) | 22.380 |
| `vortex` | Xoáy nước | Nét cọ tranh dân gian | [mã](obstacles/vortex.js) · [glb](models/obstacles/vortex.glb) · [ảnh](previews/vortex.jpg) | 54.156 |
| `rapid` | Ghềnh ngược | Cống đập vỡ | [mã](obstacles/rapid.js) · [glb](models/obstacles/rapid.glb) · [ảnh](previews/rapid.jpg) | 57.442 |
| `boost` | Luồng xuôi | Mũi tên nắng | [mã](obstacles/boost.js) · [glb](models/obstacles/boost.glb) · [ảnh](previews/boost.jpg) | 30.688 |
| `current` | Dòng đẩy bờ | Phao dây kéo | [mã](obstacles/current.js) · [glb](models/obstacles/current.glb) · [ảnh](previews/current.jpg) | 9.146 |
| `shoal` | Bãi cạn | Ghe chìm lấp cát | [mã](obstacles/shoal.js) · [glb](models/obstacles/shoal.glb) · [ảnh](previews/shoal.jpg) | 16.830 |
| `narrow` | Eo hẹp | Rễ đước ôm eo | [mã](obstacles/narrow.js) · [glb](models/obstacles/narrow.glb) · [ảnh](previews/narrow.jpg) | 44.424 |
| `pipe` | Ống xả | Ống chắp vá xóm chợ | [mã](obstacles/pipe.js) · [glb](models/obstacles/pipe.glb) · [ảnh](previews/pipe.jpg) | 28.968 |
| `ducks` | Đàn vịt | Mẹ trắng dắt năm con | [mã](obstacles/ducks.js) · [glb](models/obstacles/ducks.glb) · [ảnh](previews/ducks.jpg) | 82.988 |
| `buffalo` | Trâu ngầm | Bé chăn trâu thổi sáo | [mã](obstacles/buffalo.js) · [glb](models/obstacles/buffalo.glb) · [ảnh](previews/buffalo.jpg) | 48.982 |
| `log` | Gỗ trôi | Bó tràm cột dây | [mã](obstacles/log.js) · [glb](models/obstacles/log.glb) · [ảnh](previews/log.jpg) | 29.510 |
| `rain` | Mưa | Màn mưa trắng | [mã](obstacles/rain.js) · [glb](models/obstacles/rain.glb) · [ảnh](previews/rain.jpg) | 2.000 |
| `wind` | Gió xiên | Vệt gió cuộn | [mã](obstacles/wind.js) · [glb](models/obstacles/wind.glb) · [ảnh](previews/wind.jpg) | 272 |
| `waves` | Sóng | Sóng bạc đầu | [mã](obstacles/waves.js) · [glb](models/obstacles/waves.glb) · [ảnh](previews/waves.jpg) | 6.192 |
| `softGate` | Phao mềm | Vịt phao khăn rằn | [mã](obstacles/softGate.js) · [glb](models/obstacles/softGate.glb) · [ảnh](previews/softGate.jpg) | 43.808 |
| `hyacinth` | Lục bình | Cụm nhỏ rải rác | [mã](obstacles/hyacinth.js) · [glb](models/obstacles/hyacinth.glb) · [ảnh](previews/hyacinth.jpg) | 44.630 |
| `net` | Lưới cá | Lưới phơi cọc trúc | [mã](obstacles/net.js) · [glb](models/obstacles/net.glb) · [ảnh](previews/net.jpg) | 42.656 |
| `raft` | Bè chuối | Bè thân chuối | [mã](obstacles/raft.js) · [glb](models/obstacles/raft.glb) · [ảnh](previews/raft.jpg) | 16.170 |
| `rest` | Trạm nghỉ | Quán nước võng | [mã](obstacles/rest.js) · [glb](models/obstacles/rest.glb) · [ảnh](previews/rest.jpg) | 38.484 |

## Giới hạn hiện tại

- Gói chỉ có phần nhìn và hoạt cảnh. Va chạm, lực đẩy, Giận và Nhiệt do game xử lý theo `manifest.json` và [đặc tả v0.9](../../docs/map/mechanics-and-parameters.md).
- Khi dùng riêng gói này, vịt chưa né xuồng 1,2 m/s như đặc tả. Trong bản chơi web, vật lý của game điều khiển vịt.
- File `.glb` là tư thế tĩnh, chưa có hoạt cảnh. Mưa, gió, sóng, xoáy, ghềnh và luồng xuôi nên dùng bản mã.
- Các bến dựng riêng (lò kẹo dừa, núi dừa, sào chỉ xơ, bè dừa, cầu khỉ) nằm trong `map.js`, chưa có `.glb`.
- Vịt, xoáy, ghềnh có trên 50.000 tam giác khi xuất `.glb`. Nên giảm lưới nếu đưa lên điện thoại.
- Đo trên Intel Arc tích hợp, 1280 × 720: 60 khung/giây ở góc lái (s = 690). Chưa đo trên điện thoại.

## Lệnh

```bash
npm run env:check           # kiểm tra manifest, mã và glb
npm run env:check:browser   # mở thật ba chặng, ví dụ nhúng và 20 vật cản
npm run env:export          # xuất lại glb, ảnh và số liệu manifest
```

`src/environment/` là nguồn chính. Các map và mẫu không chọn không nằm trong kho mã.
