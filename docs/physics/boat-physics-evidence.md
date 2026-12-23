# Kiểm chứng vật lý xuồng (2026-12-24)

Mô phỏng xuồng trên map Rạch dừa Bến Tre (màn 3, s = 620–1.362 m) với 20 loại vật cản và dòng nước **v0.10 (+40%)**. Kết quả: **49/49 phép đo đạt**.

- Video dòng nước v0.10: `dist/dong-nuoc-tang-40.mp4`. Video đủ 20 loại với dòng nước v0.9 cũ: `dist/kiem-chung-vat-ly-xuong.mp4`. Cả hai không đưa vào git.
- Mã: [`src/physics/boat-physics.js`](../../src/physics/boat-physics.js), [`src/physics/scenarios.js`](../../src/physics/scenarios.js). Xem trực tiếp một tình huống: [`src/physics/evidence.html?m=rock`](../../src/physics/evidence.html).

## Tác động của việc tăng dòng nước

Ghềnh ngược, xuất phát đứng yên ở chân ghềnh:

| Ga | v0.9 (−3,6 m/s) | v0.10 (−5,04 m/s) |
| :--- | :--- | :--- |
| 60% | qua sau 12,6 s | không qua |
| 80% | 7,3 s | 21,5 s |
| 90% | 6,3 s | 9,8 s |
| 100% | 5,5 s | 7,6 s |

Người chơi giả lập (phản xạ trễ, lái lệch) ở khúc cua có dòng đẩy. Tỷ lệ chân vịt cày cát chết máy hoặc mắc cạn, 40 lượt mỗi mức trên cả 6 màn:

| Mức tăng dòng | Người chơi khá (trễ 0,35 s) | Người mới (trễ 0,6 s) |
| :--- | ---: | ---: |
| 0% (v0.9) | 10% | 55% |
| +20% | 40% | 85% |
| +30% | 50% | 85% |
| **+40% (đang dùng)** | **80%** | **88%** |

Hai mức trễ và độ lệch tay lái là giả định, chưa đo từ người thật. Dùng để so sánh các mức với nhau, không dùng làm tỷ lệ thua dự báo.

## Số liệu của mô hình

| Đại lượng | Giá trị | Nguồn |
| :--- | :--- | :--- |
| Lực đẩy | 2.500 N × ga² × (1 − u/12,16) | Khớp số in trên `Thu-may.mp4` |
| Khối lượng, lực cản dọc | 630 kg; 0,0725 × m × u² | Khớp chuỗi tốc độ trên `Thu-may.mp4`, sai số 0,034 m/s |
| Ga tăng / giảm | 50%/s / 20%/s | `Thu-may.mp4` |
| Trục đẩy | tối đa 20°, bằng nửa góc cần lái | `Thu-may.mp4` |
| Mái chèo | 250 N ngang, 200 N hãm | `Thu-may.mp4` |
| Sốc tại ghế | 1,2 × tốc độ va; khách rơi khi trên 3,0 m/s | `Thu-may.mp4` |
| Ngưỡng nứt, chết máy, vỡ, gãy chèo, chống chèo | 1,5 / 2,0 / 3,5 / 2,5 / −2,0 m/s | Đặc tả |
| Dòng nước, xoáy, ống xả, gió, vịt, trâu, gỗ | theo `level.features` | Map v0.9 |
| Cản ngang, cản xoay, độ nảy, ma sát đá và cát | xem `C` trong `boat-physics.js` | **Giả định**, chưa có trong nguồn |
| Dòng nền bên trong xoáy | bằng 0 trong 7,5 m | **Giả định** |

## Kết quả từng tình huống

| Tình huống | Phép thử | Đặc tả | Đo được | Kết quả |
| :--- | :--- | :--- | :--- | :--- |
| Nước lặng và trạm nghỉ | Sửa xong sau khi dừng | 2,0 s | 2,0 s, Giận 15 | Đạt |
|  | Vết nứt và mái chèo | sửa hết | sửa hết | Đạt |
| Đá ngầm | Không chống: sốc = 1,2 × va | 3,59 m/s, khách rơi F1 | 3,59 m/s, F1 | Đạt |
|  | Chống chèo: mức va giảm | 2,00 m/s, giữ được khách | 2,00 m/s, giữ được khách | Đạt |
|  | Va trên 3,5 m/s | F2 vỡ thuyền | 5,77 m/s, F2 | Đạt |
|  | Lách chữ chi | 0 lần chạm | 0 lần chạm | Đạt |
| Cửa gắt | Lái đúng đường | 0 lần chạm đá | 0 lần chạm | Đạt |
|  | Cắt nhanh | chạm hàng đá | chạm 3,20 m/s | Đạt |
| Xoáy nước | Làn ngoài | không kẹt | không kẹt | Đạt |
|  | Tắt ga trong vòng 5 m | F3 hoặc F7 | F3 sau 16,9 s | Đạt |
|  | Ga 100% | thoát | thoát | Đạt |
| Ghềnh ngược | Ga 50% | không qua | không qua | Đạt |
|  | Ga 60% | không qua | không qua | Đạt |
|  | Ga 90% | qua được | 9,8 s | Đạt |
|  | Ga 100% | qua được | 7,6 s | Đạt |
| Luồng xuôi | Dòng nước cộng thêm | +4,2 m/s | +4,2 m/s | Đạt |
|  | Tốc độ xuồng so với không có luồng | nhanh hơn | +2,5 m/s (6,1) | Đạt |
|  | Giận và sốc | 0 | 0 | Đạt |
| Dòng đẩy bờ | Không bù | dạt lên cát | dạt 6,2 m, chạm cát | Đạt |
|  | Có bù | giữ được luồng | lệch tối đa 3,0 m | Đạt |
| Bãi cạn | Trôi vào bãi | F5 mắc cạn | F5, 15/21 điểm | Đạt |
|  | Đi lối sạch | không chạm cát | 0/21 điểm | Đạt |
| Eo hẹp | Giữa luồng | không chạm cát | 0/21 điểm | Đạt |
|  | Đuôi quét cát | C2 kẹt chân vịt | C2 kẹt chân vịt | Đạt |
| Ống xả | Đi sát ống | Giận +25, một lần | Giận 25 | Đạt |
|  | Giữa hành lang | Giận 0, không chạm cát | Giận 0, 0/21 điểm | Đạt |
| Đàn vịt | Lao nhanh | F4, chết 3 con | F4, chết 4 con | Đạt |
|  | Đi chậm | không con nào chết | chết 0 con | Đạt |
|  | Lối thoáng | không con nào chết | chết 0 con | Đạt |
| Trâu ngầm | Đang nổi | va chạm | va 2,71 m/s | Đạt |
|  | Đang lặn | đi qua | đi qua | Đạt |
| Gỗ trôi ngang | Đâm gỗ | va cứng, có sốc | va 2,58, sốc 3,10 m/s | Đạt |
|  | Lối đối diện | 0 lần chạm | 0 lần chạm | Đạt |
| Gió xiên | Lực gió đo được | 99 N | 99 N | Đạt |
|  | Dạt so với lúc lặng gió | về bờ phải | 2,3 m về bờ phải | Đạt |
|  | Có bù | giữ được luồng | lệch 0,1 m | Đạt |
|  | Sốc và Giận | 0 | 0 | Đạt |
| Mưa | Lệch quỹ đạo so với đối chứng | 0,00 m | 0,00 m | Đạt |
|  | Sốc, Giận, hư hại | 0 | 0 | Đạt |
| Sóng mặt nước | Lệch quỹ đạo so với đối chứng | 0,00 m | 0,00 m | Đạt |
|  | Sốc, Giận, hư hại | 0 | 0 | Đạt |
| Phao mềm | Lệch quỹ đạo so với đối chứng | 0,00 m | 0,00 m | Đạt |
|  | Sốc, Giận, hư hại | 0 | 0 | Đạt |
| Lục bình | Lệch quỹ đạo so với đối chứng | 0,00 m | 0,00 m | Đạt |
|  | Sốc, Giận, hư hại | 0 | 0 | Đạt |
| Lưới cá | Lệch quỹ đạo so với đối chứng | 0,00 m | 0,00 m | Đạt |
|  | Sốc, Giận, hư hại | 0 | 0 | Đạt |
| Bè chuối | Lệch quỹ đạo so với đối chứng | 0,00 m | 0,00 m | Đạt |
|  | Sốc, Giận, hư hại | 0 | 0 | Đạt |

Chạy liền mạch ba chặng với mọi vật cản cùng bật: không va đá, không mắc cạn, dừng trạm và sửa thuyền xong.

## Đọc kết quả thế nào

- **Phép đo động lực học** (dạt, mắc cạn, qua ghềnh, thoát xoáy, lách cửa gắt, né gỗ) là kết quả của lực. Đây là phần có giá trị kiểm chứng cao nhất.
- **Phép đo quy tắc** (ngưỡng F1, F2, C3, Giận +25, vật vô hại không gây sốc) kiểm tra rằng mã đã cài đúng con số trong đặc tả.
- Mưa, sóng và vật vô hại được so với một lượt đối chứng chạy cùng lệnh lái. Quỹ đạo trùng nhau.

## Giới hạn

- Không mở được [đặc tả chính](https://claude.ai/artifact/7hv9U1bXA6wGgfki6GLBX2) từ phiên làm việc này. Quy tắc lấy từ [đặc tả Map v0.9](../map/mechanics-and-parameters.md) và các mục cơ chế trong [bản trích Tab 5](../map/history/source-spec-tab5-v05.md) mà v0.9 kế thừa. Bản trích này không còn là nguồn `active`, cần đối chiếu lại với đặc tả chính.
- Người lái là máy. Đường qua Cửa gắt do máy dò tìm, chỗ hẹp nhất hở mạn dưới 0,1 m, nên chưa chứng minh người chơi thật qua được dễ dàng.
- Chưa kiểm: giật máy 4 lần, khách bám mạn và leo lại, chèo đẩy khi mắc cạn, nhánh vòng Cửa gắt, các màn khác.
- Khách văng và thuyền vỡ trong video là hoạt cảnh minh hoạ. Thời điểm và lý do lấy từ mô phỏng.

## Tạo lại

```bash
npm run physics:check                                                   # bảng số đo
node scripts/physics/record-evidence.mjs dist/physics-evidence          # quay từng tình huống, cần ffmpeg
bash scripts/physics/join-evidence.sh dist/physics-evidence dist/kiem-chung-vat-ly-xuong.mp4
```
