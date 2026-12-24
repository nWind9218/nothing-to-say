# Đặc Tả Cơ Chế, Bảng Thông Số Sông & Combo Domino (v0.9 Final)

Tài liệu tra cứu nhanh toàn bộ thông số cấu hình hiện hành trong [`src/map/levels.js`](../../src/map/levels.js) để đội gameplay, vật lý và UI đối chiếu khi triển khai.

> Quay lại [Mục lục Map v0.9](README.md) · Xem [Tổng quan tiến hóa](overview.md) · Xem [Hướng dẫn Seed & Respawn](seed-checkpoint-respawn.md)

---

## 1. Hệ tọa độ & Kích thước chiến dịch

- **`s` (mét):** Khoảng cách cung tròn dọc theo đường giữa sông từ Bến đi (`s = 0`) tới Bến đến (`s = length`).
- **`y` (mét):** Tọa độ ngang vuông góc trục sông; **`y > 0` là bờ TRÁI**, **`y < 0` là bờ PHẢI** khi đi xuôi dòng.
- **Thân xuồng chuẩn:** Dài **`5,50 m`** × Rộng **`1,10 m`** (mũi `+2,75 m`, lái `-2,75 m`).

| Màn | Tên địa hình | Dài (m) | Sông nền (m) | Eo dòng mạnh (m) | Đoạn mở (m) | Cát nông/bờ (m) | Nước sâu eo (m) | Trạm nghỉ | Chặng dài (m) | Xoáy R16 | Cua gắt ≤R28 |
| :-: | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| **1** | Hạ lưu cửa sông | 1.500 | 17,0 đầu màn / 15,0 từ trạm | 12,5 đầu màn / 10,5 sau trạm | 17,0 | 1,5 | 9,5 đầu màn / 7,5 sau trạm | 1 | ~705 | 2 | 2 |
| **2** | Khúc quanh cù lao | 1.700 | 14,5 | 10,5 | 17,0 | 1,5 | 7,5 | 1 | ~805 | 2 | 5 |
| **3** | Vàm nước xiết | 1.900 | 14,0 | 10,0 | 16,5 | 1,5 | 7,0 | 2 | ~593 | 3 | 7 |
| **4** | Rạch bãi bồi | 2.100 | 14,0 | 10,0 | 16,5 | 1,5 | 7,0 | 2 | ~660 | 3 | 9 |
| **5** | Ngã ba gió chướng | 2.300 | 13,5 | 10,0 | 16,0 | 1,5 | 7,0 | 2 | ~727 | 4 | 11 |
| **6** | Thượng nguồn xoáy sâu | 2.500 | 13,5 | 10,0 | 16,0 | 1,5 | 7,0 | 2 | ~793 | 4 | 13 |

- **Tổng chiến dịch:** `12.000 m` (`12 km`), **`10` trạm nghỉ**, `16` chặng dài, **`18` xoáy R16**, đoạn thẳng tối đa `62 m`.
- **Thời lượng dự toán lần đầu (mô hình hóa):** Xem `campaign.timing` của [ảnh chụp Seed mặc định `#20261223`](../../src/map/data/map-config-snapshot.json).

### Chặng làm quen và đoạn chuyển màn 1

Chặng đầu rộng và thoải hơn để hai vai có thời gian sửa hướng trước khi gặp vật cản. Đoạn chuyển sau trạm tăng độ khó dần, vì các lượt lái giả lập vòng 2 thường mắc cạn ở `813–865 m`.

| Thành phần | Trước cân bằng | Cấu hình vòng 3 |
| :--- | :--- | :--- |
| Mặt cắt trước trạm | Lòng sông `15 m`, eo ngược dòng `10,5 m`, nước sâu trong eo `7,5 m` | Lòng sông `17 m`, eo ngược dòng `12,5 m`, nước sâu trong eo `9,5 m`. Lòng sông thu về `15 m` trong `20 m` trước trạm. |
| Cua từ bến đi đến hết trạm | Cua mở màn `R25,5`, nhiều bán kính theo tuyến gốc | Cua thường tối thiểu `R90` tới hết trạm `765 m`. Xoáy `361 m` vẫn nằm tại đỉnh cua `R16`. |
| Cửa tại `194` và `528 m` | Hai cửa gắt, khe `3 m` lệch ngang `6 m` | Hai cặp phao tập vô hại. Mỗi cặp có hai khe `6 m` lệch ngang `3 m` và cách nhau `12 m`. Cửa gắt `941 m` giữ khe `3 m` và nhánh vòng. |
| Xoáy `361 m` | Hút `1,12 m/s`, xoay tối đa `4,2 m/s` | Hút `0,56 m/s`, xoay tối đa `3,15 m/s`. Vòng hút `r10 m`, vòng kẹt `r5 m`, lõi `r1,5 m` và mốc kẹt `8 giây` tiếp tục áp dụng. |
| Dòng ngang trước trạm | Dòng xiên bãi cạn `1,68 m/s`, dòng đẩy bờ trong khoảng `1,61–2,03 m/s` theo cua | Dòng ngang của `current` trước trạm bằng `25%` giá trị sinh thông thường. |
| Đoạn chuyển `765–865 m` | Cua `R37,8` rồi `R31,05`, dòng ngang ở cường độ đầy đủ | Cua tối thiểu `R50`. Dòng ngang của `current` bắt đầu trong đoạn này bằng `50%` giá trị sinh thông thường. |
| Đoạn `865–915 m` | Dòng ngang ở cường độ đầy đủ | Dòng ngang của `current` bắt đầu ở đây bằng `75%`. Từ mét 915, dòng mới có cường độ bình thường. |

Trạm nghỉ nằm ở `735–765 m`. Các thông số cân bằng bảng trên áp dụng riêng cho màn 1. Đợt đánh giá và tiêu chí mô phỏng được ghi trong [brief cân bằng hai vai](../../src/game/BALANCE-BRIEF.md).

---

## 2. Danh mục 21 loại `feature.type` & Quy tắc xử lý

### Nhóm A — Trạm & Hình học lòng sông

- `rest` / `start` / `finish` (nằm trong `level.sections`): Dài `30 m`, nước lặng `0 m/s`. Trạm nghỉ có 2 cờ xanh đầu trạm + hàng phao vàng. Dừng `≤ 1 m/s` đủ `2 s` để sửa thuyền, nhận chèo, hạ Giận `−25` và cho khách leo lại; đi qua không dừng vẫn lưu checkpoint nhưng không sửa/hạ Giận. Vùng đệm `40 m` trước mỗi trạm/bến sạch hoàn toàn mối nguy.
- `narrow` (phân loại qua `params.role`):
  - `'pinchChute'`: Thắt cổ chai `10,0–10,5 m` (chuyển mượt `taper: 10 m`) tại `rapid`, `reverse` và `boost`.
  - `'openPocket'`: Mở mượt `16,0–17,0 m` quanh `gate` và `ducks` sau `boost`.
  - `'vortexPool'`: Vũng xoáy đúng `17,0 m` tại đỉnh cua `R16`.
  - `'introPocket'`: Chặng đầu màn 1 mở thêm `2 m` bề rộng nền, kể cả tại eo. Vũng xoáy vẫn rộng `17 m`.

### Nhóm B — Chướng ngại vật & Dòng chảy

> **Cập nhật v0.10 (`2026-12-24`):** hệ số nền của đợt tăng dòng nước là `FLOW_SCALE = 1.4` trong `scripts/map/build-levels.mjs`. Dòng nền trong cấu hình là `+0,7 m/s` (`level.baseFlow`). Xem bảng cân bằng màn 1 ở trên cho các ngoại lệ sau mốc v0.10.

- `gate`: 2 hàng đá cách `12 m`, khe rộng `3 m` lệch ngang `6 m` (`±3 m`), hành lang vào `4 × 10 m`, dòng ngang `1,4 m/s` chống hướng lách (dốc `4 m` hai đầu). Nhánh vòng `C¹ R12` (`branchStart = s - 20`, `branchEnd = s + 37`), rộng `≥ 6 m`, sạch mối nguy (dài hơn `~14 m`) nhưng mất Sao 2.
- `vortex`: Đỉnh cua `R16` trong vũng `17 m`, tâm `y = ±2,5 m` (cách bờ trong `6 m`). Vòng hút `r10 m` (`radial 1,12 m/s`, `swirl max 4,2 m/s`), vòng kẹt `r5 m` (`8 s` là `F3`), lõi `r1,5 m` (`F7`). Lối ngoài vòng kẹt đúng `6,0 m`.
- `rapid`: `16 m` (`8 m` vào / `2 m` lõi / `6 m` ra), dòng lõi tổng **`−5,04 m/s`** (không cộng nền), đặt trong eo `10–10,5 m`. Cần ga `≥ 90%`.
- `boost`: `30 m`, cộng **`+4,2 m/s`** (dốc `10 m` hai đầu), mở tầm nhìn `60 m`, đặt trong eo `10,5 m`. Luôn cách mối nguy tiếp theo (`ducks`) `55 m` với lối tránh `≥ 9,0 m`.
- `current`:
  - **Ngược dòng** (`longitudinal: -1.68`, `ramp: 34`): Đặt trong eo `10–10,5 m`.
  - **Dòng xiên bãi cạn** (`lateral: ±1.68`, `ramp: 26`): Đẩy trực tiếp vào bãi cạn.
  - **Dòng cua đẩy bờ ngẫu nhiên** (`params.role === 'bendPush'`): Xuất hiện ngẫu nhiên trên `35% → 45%` khúc cua hợp lệ, `lateral: ±1,61..2,03 m/s` đẩy ra bờ cát ngoài, không chồng `pipe` / `ducks` / `rapid` / `boost` / `current` khác.
- `rock`: Cụm 2–3 hòn chữ chi (`r = 0,80–1,15 m`), vòng bọt trắng báo từ `45 m`, chống chèo giảm `2 m/s` tốc độ va.
- `shoal`: Bãi cạn lấn `4,5–5,0 m` (hoặc `3,1–4,6 m` khi ghép đối diện `pipe`), kết hợp dải cát nông `1,5 m` dọc cả hai bờ (`F5` mắc cạn / `C2` kẹt chân vịt khi ga `> 30%`).
- `pipe`: Đặt cách bờ `0,4 m`; vùng đẩy `+2,1 m/s` bán kính `6 m`, vùng bẩn bán kính `4 m` (`+25` Giận / `+40` nếu khách Bám sau `0,5 s`). Ghép đối diện `shoal` tạo hành lang sạch đúng `6,0 m`.
- `ducks`: 6 con bơi `0,3 m/s` theo cụm gọn `3,4 m` lệch sát mép cạn; né ở khoảng cách `4 m` sau `0,4 s` với tốc độ `1,2 m/s`. Tông chết 3 con là `F4`. Lối mở đối diện `≥ 6,8 m` (`≥ 9,00 m` sau `boost`). Khoảng cách giữa hai đàn `≥ 60 m`.
- `buffalo`: Chu kỳ `7 s` (`4 s` nổi / `3 s` lặn), bong bóng báo trồi trước `1,5 s`. Chỉ va chạm cứng khi nổi. Hai trâu cách nhau `≥ 50 m`.
- `log`: Khúc gỗ dài `5,5 m` trôi ngang chu kỳ `12 s` (biên độ `±0,8–1,0 m`), có vết nước & cờ đỏ; lối đối diện `≥ 6,2 m`.

### Nhóm C — Thời tiết & Vật vô hại

- `rain`: Phủ lên ít nhất một mối nguy hoặc một cặp phao tập màn 1. Giảm tầm nhìn nền còn `60%` (cảnh báo bão `5 s`) và giữ rõ dấu cảnh báo `45/55 m`. Tránh `buffalo`, `vortex` và vùng đệm `40 m`.
- `wind`: Lực ngang `75–135 N` (`ramp 3 s`), phủ lên ít nhất một mối nguy hoặc một cặp phao tập màn 1. Tránh eo và vũng xoáy `R16`.
- `waves`: Cao `0,15 m`, chỉ hình ảnh & âm thanh, `0` Độ sốc (`QĐ-36`).
- `softGate`, `hyacinth`, `net`, `raft`: Vật dẫn hướng / căn tỉ lệ hoàn toàn vô hại (`0` hư hại, `0` Giận, `0` Nhiệt, `0` Độ sốc), không chồng lên mối nguy chủ động hay eo hẹp.

*(Lưu ý: Khóa `harmless` trong `MAP_DATA.mechanics` là mục tổng hợp nhóm vật vô hại cho bảng chú giải UI, hoàn thiện đủ 21 khóa mô tả tiếng Việt.)*

---

## 3. Danh mục chuỗi Combo Domino (`encounter.domino === true`)

### 3.1. Đầu ra Xoáy R16 đa dạng (chống lặp)

- **`vortexBend` & `vortexRock`** (`10/18 ≈ 55%` xoáy): Thoát xoáy R16 vào cua phản chiều, ghép theo Seed với dòng đẩy bờ ngoài (`bendPush`) hoặc đá ngầm sau đỉnh cua. Cua thoát thông thường có bán kính `23–26 m`. Cua thoát xoáy tập `361 m` là `R90`.
- **`vortexLog` / `vortexRocks` / `vortexPipeShoal` / `vortexDucks`** (`8/18 ≈ 45%` xoáy): Thoát xoáy R16 ra cua thoáng rồi lập tức gặp gỗ trôi ngang, 2 đá chữ chi, ống xả ↔ bãi cạn hoặc đàn 6 vịt.

### 3.2. Chuỗi Domino động trên chặng dài

| Mã `theme` | Chuỗi cơ chế liên hoàn |
| :--- | :--- |
| `boostSlalom` | Eo luồng xuôi `10,5 m` → Đàn vịt (đoạn mở `16,5 m`, cách `55 m`, lối `≥ 9 m`) → 1–2 đá chữ chi. |
| `rapidLog` | Eo ghềnh ngược `10 m` (`−5,0 m/s`) → Gỗ trôi ngang sau `20 m`. |
| `rapidPipeShoal` | Eo ghềnh ngược `10 m` → Ống xả ↔ Bãi cạn (hành lang sạch `6 m`). |
| `rapidDuck` | Eo ghềnh ngược `10 m` → Hãm tốc né đàn 6 vịt. |
| `reverseBuffaloRock` | Eo ngược dòng `10 m` (`−1,7 m/s`) → Trâu ngầm → 2 đá chữ chi. |
| `shoalLogDomino` | Bãi cạn + dòng xiên `+1,7 m/s` → Gỗ trôi ngang. |
| `pipeRockDomino` | Ống xả ↔ Bãi cạn (`6 m`) → 2 đá chữ chi. |

---

## 4. Quy tắc an toàn & truy vết xung đột (`MAP_DATA.conflicts`)

Mọi seed trong dải `1 .. 99_999_998` đều tuân thủ nghiêm ngặt các bất biến sau (được kiểm tra tự động qua `npm run map:validate`):

- **Vùng đệm 40 m sạch mối nguy** trước mọi `rest` và `finish` (tính cả biên `[branchStart, branchEnd]` và dốc dòng của `gate`).
- **Cự ly cảnh báo `≥ 45 m`** (`≥ 55 m` sau `boost`), vạch cảnh báo không rơi vào Bến đi (`s ≥ 30 m`), tính theo chuẩn chặt `QĐ-65` (từ mũi xuồng `+2,75 m` tới mép va chạm gần nhất).
- **Lối thoát tối thiểu `≥ 6 m`** (`≥ 9 m` sau `boost`). Giới hạn chuyển dòng `≤ 0,5 m/s` mỗi `10 m` và trần dòng cua `1,45 m/s` đã bỏ từ v0.10.
- **7 mục truy vết xung đột minh bạch trong `MAP_DATA.conflicts`:** `V10-01`, `V09-01`, `V08-01`, `V07-01`, `V07-02`, `SRC-QD65-B147`, `SRC-GATE-REJOIN`.
