# Trạng thái dự án: đã có và chưa có (2026-12-25)

Đọc trang này trước để biết phần nào dùng được ngay, phần nào mới là dữ liệu hoặc bản mẫu.

| Hạng mục | Phạm vi | Trạng thái |
| :--- | :--- | :--- |
| Dữ liệu tuyến sông, vật cản, trạm nghỉ, dòng chảy | 6 màn, 12.000 m | **Có** |
| Khung cảnh 3D mẫu (Rạch dừa Bến Tre) | Màn 3, mét 620–1.362 (742 m) | **Có** |
| Mô hình và hoạt cảnh 20 loại vật cản | Dùng được cho mọi màn | **Có** |
| Mô phỏng vật lý xuồng và dòng chảy | Chạy trên dữ liệu cả 6 màn | **Có** |
| Giao diện 3D cho cả 12 km trong bản chơi web | 6 màn, mọi seed, cùng kiểu với bản mẫu | **Có** |
| Game hai người chơi trên trình duyệt | Bến tập và 6 màn | **Có**, chưa thử với người thật |

## Đã có

### 1. Dữ liệu map và dòng chảy, đủ 12 km

- 6 màn, 10 trạm nghỉ, sinh theo Seed: [`src/map/levels.js`](../src/map/levels.js), bản tĩnh [`map-config-snapshot.json`](../src/map/data/map-config-snapshot.json).
- Dòng nước v0.10, mạnh hơn v0.9 40%: dòng nền, dòng cua đẩy bờ, dòng xiên, ngược dòng, ghềnh, luồng xuôi, ống xả và cửa gắt. Từ 25/12, vận tốc xoáy tra riêng theo chặng trong `STAGES`. Thông số tại [đặc tả cơ chế](map/mechanics-and-parameters.md).
- Đổi độ mạnh các dòng nền ngoài bảng xoáy bằng `FLOW_SCALE` trong [`build-levels.mjs`](../scripts/map/build-levels.mjs), rồi chạy `npm run map:rebuild`. Bộ kiểm định đang chốt giá trị của mức 1,4, nên cần sửa các số tương ứng trong `validate-campaign.mjs` khi đổi mức.

### 2. Vật lý xuồng

- Lõi [`src/physics/boat-physics.js`](../src/physics/boat-physics.js), không phụ thuộc Babylon.js: lực đẩy, lực cản, cần lái, mái chèo, dòng chảy, gió, va chạm, đáy cát, xoáy, ống xả, đàn vịt, trâu, gỗ trôi, Nhiệt, Giận, các lỗi C1–C3 và F1–F5, F7, F8.
- 20 kịch bản đối chiếu, xem [báo cáo](physics/boat-physics-evidence.md) và [hướng dẫn dùng](../src/physics/README.md).

### 3. Template khung cảnh và vật cản

- Gói [`src/environment/`](../src/environment/README.md): map Rạch dừa Bến Tre chia ba chặng, 20 vật cản có hoạt cảnh, 39 file `.glb`, `manifest.json`, API nhúng vào game Babylon.js và trang chạy thử.

### 4. Bản chơi hai người

- [Bản cập nhật co-op](../web/update.html) và [GDD](coop-gdd.md) ngày 25/12 phân tách P1 điều hướng và P2 điều tốc, thêm hai cặp phao ở màn 1 và bốn cấp cho 18 xoáy theo 16 chặng. Trong Khám phá 12 km có thể chọn ghế và thử riêng tại từng mục tiêu, không ghi sao.
- Đối chứng tự động trên [ba seed](bench/course-after.json) cho thấy bot phối hợp qua 18/18 lượt đường vòng và bám tim qua 0/18 lượt trọn màn. Chưa có số đo từ cặp người chơi thật.

- Cách chạy, điều khiển, số đo và phần còn thiếu ở [Bản chơi hai người trên trình duyệt](game.md).
- Cảnh cả 6 màn dựng bằng [`web/journey.mjs`](../web/journey.mjs) từ gói khung cảnh, nạp dần khi xuồng đi.
- [Tuyến Blender và chế độ xem 12 km](game.md#dựng-và-xem-tuyến) có 6 mẫu kiến trúc riêng, 59 vị trí ở seed 20261223. Trạm hiện cờ lưu chặng và đồng hồ dừng riêng.
- Trên 50 seed, 795 lõi ghềnh có vận tốc dọc −5,04 m/s sau khi loại phần dòng cộng trùng. 1.100 vùng trạm và bến có nước lặng.
- Trên hai seed thử, bot đi sáu màn hết khoảng 57 phút qua cửa chính hoặc 61–62 phút đi vòng. Đây là thời gian mô phỏng.
- Luật và vật lý của bản chơi nằm ở `src/game/`. `src/physics/` là mô hình đối chiếu.

## Chưa có

### Khung cảnh

- [ ] Bảng màu riêng từng màn. Cả sáu màn giữ màu của Rạch dừa Bến Tre.
- [ ] Hoạt cảnh trong file `.glb`. Các file hiện là dáng tĩnh.
- [ ] Bản nhẹ cho điện thoại.

### Gameplay

- [ ] Bù trễ 0,25 giây cho cú chống chèo khi mạng chậm.
- [ ] Chạy nhiều máy chủ. Mọi phòng đang nằm trong một tiến trình.
- [ ] Chơi trên điện thoại. Bản này cần chuột hai nút.

### Kiểm chứng

- [ ] Chơi thử với người thật. Mức dòng +40% có thể quá khó ở khúc cua: người chơi giả lập loại khá hỏng khoảng 80%.
- [ ] Thử với năm cặp mới để đo khả năng nhận biết bốn cấp xoáy, quyết định từng ghế và mức thử thách trước trạm 735 m. Xem [đề cương](coop-research.md).
- [ ] Bốn khúc cua có dòng đẩy ngay sau xoáy ở màn 5 và 6 (`M5-CURRENT-388`, `M5-CURRENT-1315`, `M6-CURRENT-418`, `M6-CURRENT-1467`): Bạn Máy qua được cả bốn trên hai seed, nên có đường đi được. Độ khó với người thật chưa biết, ưu tiên thử màn 5 mét 1.298–1.383 và màn 6 mét 1.450–1.535.
- [ ] Đo thời gian chiến dịch với người chơi thật trên dòng v0.10.
- [ ] Đối chiếu vật lý với [đặc tả chính](https://claude.ai/artifact/7hv9U1bXA6wGgfki6GLBX2), vì chưa mở được khi làm phần này.
- [ ] Thay các hệ số giả định (cản ngang, cản xoay, độ nảy, ma sát) bằng số đã chơi thử.

## Không nằm trong kho mã

- Video kiểm chứng và các đoạn quay: quá nặng, tạo lại bằng `npm run physics:record` rồi [`join-evidence.sh`](../scripts/physics/join-evidence.sh).
- 9 map mẫu và 80 mẫu vật cản không được chọn.
- Ảnh gốc của ba nhân vật. Vì vậy ô mặt Anh Khoa trong trang chạy thử sẽ ẩn đi.
