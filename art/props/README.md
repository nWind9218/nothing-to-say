# Đạo cụ trên sông

[Thư mục GLB](glb/) chứa 15 mẫu, tổng 1.105.448 byte. [Bảng bàn giao](../../src/game/CODEX-REPLY.md) ghi số tam giác và các mốc kiểm tra của từng mẫu.

![Bảng mẫu dựng từ GLB trong Blender](catalog.png)

Ảnh căn riêng từng mẫu cho dễ nhìn. Khi ghép vào cảnh, giữ đơn vị mét và tỉ lệ gốc. Mặt nước ở Y = 0, mặt trước hướng −Z. Babylon.js dùng `scene.useRightHandedSystem = true`. Tọa độ sông (x, y) ở độ cao h tương ứng `new Vector3(x, h, -y)`.

## Gắn chuyển động

- Đặt vị trí và hướng cả con vật ở nút cha. Nghiêng `body` để nhấp nhô, xoay `head` ở gáy để nhìn hai bên.
- Vịt có `wingL`, `wingR` dưới `body`. Trâu có `earL`, `earR` dưới `head`. Mỗi cặp dùng chung hình học, có tâm xoay riêng. Xoay hai bên ngược dấu quanh trục Z cục bộ. Khi có nhiều con, tìm nút trong từng cây đối tượng.
- Bán kính trên mặt nước của vịt, trâu và đá lần lượt là 0,15 m, 1,4 m và 1 m. Với đá, nhân tỉ lệ theo bán kính bản đồ. Gỗ trôi dài theo X. Kè nối đoạn 1 m theo X. Mỗi đoạn bến rộng 6 m.
- Màu nằm trên đỉnh ở `COLOR_0`. Giữ màu đỉnh khi thay vật liệu hoặc gộp các mẫu tĩnh. Giữ các nút động vật riêng để còn xoay đầu, cánh và tai.

## Tái dựng và kiểm tra

Từ thư mục gốc dự án, chạy Python 3 để tạo lại GLB. Hai lệnh đầu ghi lại các mẫu tương ứng trong `art/props/glb/`. Có thể thêm tên sau mỗi lệnh để chỉ tạo một số mẫu, chẳng hạn `py art/props/river_life.py duck buffalo`.

```powershell
py art/props/riverside.py
py art/props/river_life.py
node --test scripts/game/test-spec-props.mjs
blender --background --factory-startup --python art/props/catalog.py
```

Lệnh cuối nhập các GLB thật vào một phiên Blender riêng và dựng lại ảnh bằng Cycles. Đã thử bằng Blender 5.3.1. Bài kiểm tra Node đọc cả hai bản thể khi tính số tam giác của cánh và tai.
