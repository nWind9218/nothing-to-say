# Trạng thái dự án: đã có và chưa có (2026-12-24)

Đọc trang này trước để biết phần nào dùng được ngay, phần nào mới là dữ liệu hoặc bản mẫu.

| Hạng mục | Phạm vi | Trạng thái |
| :--- | :--- | :--- |
| Dữ liệu tuyến sông, vật cản, trạm nghỉ, dòng chảy | 6 màn, 12.000 m | **Có** |
| Khung cảnh 3D (template Rạch dừa Bến Tre) | Màn 3, mét 620–1.362 (742 m) | **Có** |
| Mô hình và hoạt cảnh 20 loại vật cản | Dùng được cho mọi màn | **Có** |
| Mô phỏng vật lý xuồng và dòng chảy | Chạy trên dữ liệu cả 6 màn | **Có**, chưa nối vào điều khiển |
| Giao diện 3D cho cả 12 km | 11.258 m còn lại | **Chưa có** |
| Game chơi được (điều khiển, co-op, thắng thua) | | **Chưa có** |

## Đã có

### 1. Dữ liệu map và dòng chảy, đủ 12 km

- 6 màn, 10 trạm nghỉ, sinh theo Seed: [`src/map/levels.js`](../src/map/levels.js), bản tĩnh [`map-config-snapshot.json`](../src/map/data/map-config-snapshot.json).
- Dòng nước v0.10, mạnh hơn v0.9 40%: dòng nền, dòng cua đẩy bờ, dòng xiên, ngược dòng, ghềnh, luồng xuôi, ống xả, cửa gắt, xoáy. Thông số tại [đặc tả cơ chế](map/mechanics-and-parameters.md).
- Đổi độ mạnh mọi dòng nước bằng một số `FLOW_SCALE` trong [`build-levels.mjs`](../scripts/map/build-levels.mjs), rồi chạy `npm run map:rebuild`. Bộ kiểm định đang chốt giá trị của mức 1,4, nên cần sửa các số tương ứng trong `validate-campaign.mjs` khi đổi mức.

### 2. Vật lý xuồng

- Lõi [`src/physics/boat-physics.js`](../src/physics/boat-physics.js), không phụ thuộc Babylon.js: lực đẩy, lực cản, cần lái, mái chèo, dòng chảy, gió, va chạm, đáy cát, xoáy, ống xả, đàn vịt, trâu, gỗ trôi, Nhiệt, Giận, các lỗi C1–C3 và F1–F5, F7, F8.
- 20 kịch bản đối chiếu, xem [báo cáo](physics/boat-physics-evidence.md) và [hướng dẫn dùng](../src/physics/README.md).

### 3. Template khung cảnh và vật cản

- Gói [`src/environment/`](../src/environment/README.md): map Rạch dừa Bến Tre chia ba chặng, 20 vật cản có hoạt cảnh, 39 file `.glb`, `manifest.json`, API nhúng vào game Babylon.js và trang chạy thử.

## Chưa có

### Khung cảnh

- [ ] Giao diện 3D cho 11.258 m còn lại: phần còn lại của màn 3 và toàn bộ màn 1, 2, 4, 5, 6.
- [ ] Bộ quy tắc tự bày nhà, bến, cầu cho cả tuyến. Hiện các bến đặt tay theo từng chặng.
- [ ] Nạp dần để chạy liền một màn. Hiện mỗi chặng dài khoảng 260 m và đổi chặng phải tải lại.
- [ ] Mô hình gốc của ba nhân vật và chiếc xuồng. Bản trong repo là khối dựng tạm để xem thử.
- [ ] Hoạt cảnh trong file `.glb`. Các file hiện là dáng tĩnh.
- [ ] Bản nhẹ cho điện thoại.

### Gameplay

- [ ] Điều khiển thật cho hai người chơi. Mọi lượt chạy hiện nay do người lái máy điều khiển.
- [ ] Đồng bộ co-op, màn hình thắng thua, tính sao, lưu checkpoint.
- [ ] Giật máy khởi động lại, khách bám mạn và leo lên, chèo đẩy khi mắc cạn (F5 loại 7/21 điểm).
- [ ] Âm thanh.

### Kiểm chứng

- [ ] Chơi thử với người thật. Mức dòng +40% có thể quá khó ở khúc cua: người chơi giả lập loại khá hỏng khoảng 80%.
- [ ] Xoáy nước gần như chưa khó hơn sau khi tăng dòng. Cần quyết định có tăng riêng lực hút hay không.
- [ ] Bốn khúc cua có dòng đẩy ngay sau xoáy ở màn 5 và 6 (`M5-CURRENT-388`, `M5-CURRENT-1315`, `M6-CURRENT-418`, `M6-CURRENT-1467`): người lái máy đơn giản chưa qua được, chưa rõ là quá khó hay không thể qua. 56 khúc cua còn lại và mọi ghềnh, xoáy, ống xả đều qua được.
- [ ] Chạy trọn tuyến liền mạch ngoài đoạn 742 m đã dựng. Các màn khác mới thử từng đoạn dòng riêng lẻ.
- [ ] Đo lại dự toán 60–90 phút theo dòng v0.10. Con số hiện tại tính từ v0.9.
- [ ] Đối chiếu vật lý với [đặc tả chính](https://claude.ai/artifact/7hv9U1bXA6wGgfki6GLBX2), vì chưa mở được khi làm phần này.
- [ ] Thay các hệ số giả định (cản ngang, cản xoay, độ nảy, ma sát) bằng số đã chơi thử.

## Không nằm trong kho mã

- Video kiểm chứng và các đoạn quay: quá nặng, tạo lại bằng `npm run physics:record` rồi [`join-evidence.sh`](../scripts/physics/join-evidence.sh).
- 9 map mẫu và 80 mẫu vật cản không được chọn.
- Ảnh gốc của ba nhân vật. Vì vậy ô mặt Anh Khoa trong trang chạy thử sẽ ẩn đi.
