# Nhân vật GLB cho Babylon.js

| File | Tam giác | Dung lượng | Dùng khi |
| :--- | ---: | ---: | :--- |
| `glb/P1.glb`, `NPC.glb`, `P2.glb` | khoảng 45 nghìn | 1,5–1,7 MB | Máy tính, cảnh gần |
| `glb/*.lod1.glb` | khoảng 22 nghìn | 1,0–1,1 MB | Máy yếu, nhìn xa |

| `glb/boat.glb` | khoảng 49 nghìn | 2,2 MB | Xuồng, máy, chân vịt, đá |
| `glb/boat.lod1.glb` | khoảng 31 nghìn | 1,2 MB | Như trên, bỏ bo góc |

Mesh gốc có 398–531 nghìn tam giác mỗi người. Mỗi GLB có 20 xương và đủ clip của vai: P1 15, NPC 16, P2 18.

## Dùng trong game

`trio-babylon.mjs` nhận ảnh chụp của `createTrio()` và đặt dáng cho GLB. State machine giữ thời gian, bộ phát không tự chạy.

```js
const got = await BABYLON.SceneLoader.ImportMeshAsync('', 'glb/', 'NPC.glb', scene);
const khoa = createActor(got.animationGroups);
// mỗi khung hình
const state = trio.step(dt, input);
khoa.apply(state.NPC, dt);
```

- Mặt, bàn tay và đạo cụ là node riêng, bật tắt bằng scale 1/0. Không hòa trộn scale.

## Cả đội trên xuồng

`crew-babylon.mjs` đặt ba người lên xuồng, nối tay với cần lái, mái chèo, dây và mạn xuồng.

```js
const crew = createCrew({ P1, NPC, P2, boat });      // bốn kết quả ImportMeshAsync
await crew.warm();                                   // biên dịch sẵn mọi nét mặt
// mỗi khung hình
crew.root.position.set(boat.x, 0, -boat.y);
crew.root.rotation.y = boat.yaw + Math.PI;
crew.pose(state, clock, cut, crash, { ...boat, rock, pilot: true });
```

- Tư thế do `animator` trong `../play/scene.mjs` tính, dùng chung với Bến tập. Không sao chép luật nối tay sang đây.
- `crew.face('NPC')` trả về tâm mặt và hướng nhìn, dùng cho khung cận mặt.
- Dùng `createActor` khi chỉ cần một nhân vật đứng riêng, `createCrew` khi có xuồng.

### Góc camera

Phần tảng đá nhìn thấy khi còn cách mũi xuồng 8, 5 và 3 m. Khoảng 1/3 tảng đá luôn chìm dưới nước nên mức tối đa vào khoảng 65–75%.

| Góc | 8 m | 5 m | 3 m |
| :--- | ---: | ---: | ---: |
| **Thẳng chếch trái, cao 4,5 m, lùi 7,4 m (chủ dự án chọn)** | 63–64% | 65–66% | 55–67% |
| Chếch 17°, cao 3,8 m | 64% | 64–66% | 31–68% |
| Thẳng, cao 4,2 m | 64% | 67% | 34–69% |
| Cao sau đuôi, 6,2 m | 0% | 67% | 77% |

Đo ở 1280 × 720, xuồng đứng yên ở điểm xuất phát, từ mũi xuồng tới mép đá, đá lệch ngang -1,5, 0 và 1,5 m, bỏ qua bảng nút.

Góc thẳng cao 2,9 m đã bị loại vì ba cái đầu che kín đá khi còn 5 m.

## Xem và xuất lại

```powershell
node art/characters/export/serve.mjs
```

Mở `http://127.0.0.1:4190/` để xem từng nhân vật, `http://127.0.0.1:4190/art/characters/export/ride.html` để lái thử. Cả hai trang tải Babylon.js từ CDN nên cần mạng.

```powershell
blender --background --factory-startup art/characters/Trio.blend --python art/characters/export/export_glb.py -- art/characters/export/glb
blender --background --factory-startup --python art/characters/export/export_boat.py -- art/characters/export/glb
node --test scripts/characters/test-export.mjs scripts/characters/test-boat.mjs
```

Xuất lại khi `Trio.blend`, `motion/animate.py`, `motion/skiff.py` hoặc tên clip thay đổi. Test so từng khung với `play/trio.bin.gz`, nên sẽ báo nếu hai bản lệch nhau.
