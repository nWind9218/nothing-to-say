# Đặc Tả Cơ Chế, Bảng Thông Số Sông & Combo Domino (v0.9 Final)

**Cập nhật 25/12/2026.** Hình học và vị trí vật cản theo [bộ sinh bản đồ](../../src/map/levels.js). Luật xoáy và phao theo [`encounters.mjs`](../../src/game/encounters.mjs). Xem [GDD phối hợp hai vai](../coop-gdd.md) để đối chiếu hành vi từng ghế.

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

| Thành phần | Trước cân bằng ngày 24/12/2026 | Cấu hình hiện hành |
| :--- | :--- | :--- |
| Mặt cắt trước trạm | Lòng sông `15 m`, eo ngược dòng `10,5 m`, nước sâu trong eo `7,5 m` | Lòng sông `17 m`, eo ngược dòng `12,5 m`, nước sâu trong eo `9,5 m`. Lòng sông thu về `15 m` trong `20 m` trước trạm. |
| Cua từ bến đi đến hết trạm | Cua mở màn `R25,5`, nhiều bán kính theo tuyến gốc | Cua thường tối thiểu `R90` tới hết trạm `765 m`. Xoáy `361 m` vẫn nằm tại đỉnh cua `R16`. |
| Cửa tại `194` và `528 m` | Hai cửa gắt, khe `3 m` lệch ngang `6 m` | Hai cặp [phao đổi nhịp](#phao-đổi-nhịp-màn-1) tính làn và tốc độ. Mỗi cặp có hai khe `6 m` lệch ngang `3 m` và cách nhau `12 m`. Cửa gắt `941 m` giữ khe `3 m` và nhánh vòng. |
| Xoáy `361 m` | Hút `1,12 m/s`, xoay tối đa `4,2 m/s` | Xoáy Chill, hút `0 m/s`, xoay tối đa `1,35 m/s`. Có thể đi qua lõi và nhận thêm đà một lần. Sau trạm, xoáy `1.202 m` lên cấp Vừa. |
| Dòng ngang trước trạm | Dòng xiên bãi cạn `1,68 m/s`, dòng đẩy bờ trong khoảng `1,61–2,03 m/s` theo cua | Dòng ngang của `current` trước trạm bằng `25%` giá trị sinh thông thường. |
| Đoạn chuyển `765–865 m` | Cua `R37,8` rồi `R31,05`, dòng ngang ở cường độ đầy đủ | Cua tối thiểu `R50`. Dòng ngang của `current` bắt đầu trong đoạn này bằng `50%` giá trị sinh thông thường. |
| Đoạn `865–915 m` | Dòng ngang ở cường độ đầy đủ | Dòng ngang của `current` bắt đầu ở đây bằng `75%`. Từ mét 915, dòng mới có cường độ bình thường. |

Trạm nghỉ nằm ở `735–765 m`. Bảng trên áp dụng riêng cho màn 1.

### Phao đổi nhịp màn 1

**Cặp khởi động từ ngày 26/12/2026** · Hai hàng `softGate` có `params.role === 'warmup'` ở 42 và 54 m. Cùng chiều với cặp tính điểm đầu của seed, khe rộng 6 m, tâm làn cách tim sông 1,5 m về hai phía. Dùng giới hạn như hàng 1A và 1B. Bắt đầu báo ở 24 m. Mỗi hàng chỉ xét một lần khi đi xuôi, trượt tốc hoặc làn thì mất 18% vận tốc theo bờ, không xoay mũi, tăng Giận hay ghi vào mặt nạ phao tính sao. Bến tập có bài tương tự và chỉ báo kết quả. Ở cả hai nơi, vật nổi dạt theo mạn độc lập với việc chấm hàng.

Bốn hàng `softGate` có `params.role === 'introMarkers'`. P1 chọn làn và P2 điều tốc. Phòng chơi chỉ chấm lần đầu tâm xuồng vượt mốc `s` theo chiều tiến. Khoảng lệch tính từ tâm làn `y` của hàng phao, tốc độ tính so với bờ. Giá trị đúng bằng ngưỡng vẫn đạt.

| Hàng | Mốc s (m) | Lệch làn cho phép (m) | Tốc độ (m/s) |
| :--- | ---: | ---: | :--- |
| 1A | 194 | ±1,25 | 1,5–2,8 |
| 1B | 206 | ±1,25 | 3–4,5 |
| 2A | 528 | ±1,1 | 1,8–2,6 |
| 2B | 540 | ±1,1 | 3,3–4,3 |

- Đạt cả hai điều kiện thì Khoa giảm `6` Giận, thấp nhất là `10`. Sai một hoặc cả hai thì tăng tổng cộng `12` Giận cho hàng đó.
- Lệch làn làm mũi xoay về phía làn đúng, cộng `0,5 rad/s` theo chiều sửa. Sai tốc làm mất `18%` vận tốc so với bờ. Hai hiệu ứng có thể cùng xảy ra. Phao không gây nứt xuồng.
- Đủ hàng A và B trong cùng một cặp là điều kiện thêm để đạt ba sao màn 1. Hai hàng đạt ở hai cặp khác nhau chưa đủ. Đội vẫn có thể về bến khi trượt cả hai cặp. [Trạng thái đã chấm được lưu tại trạm](seed-checkpoint-respawn.md).

---

## 2. Danh mục cơ chế và quy tắc xử lý

`MAP_DATA.mechanics` có 21 khóa, gồm 19 loại `feature.type`, khóa `rest` cho trạm trong `level.sections` và khóa `harmless` dùng làm chú giải.

### Nhóm A — Trạm & Hình học lòng sông

- `rest`, `start` và `finish` trong `level.sections` dài `30 m`, nước lặng `0 m/s`. Trạm nghỉ có hai cờ xanh đầu trạm và hàng phao vàng. Vùng đệm `40 m` trước mỗi trạm hoặc bến đến sạch mối nguy.
- Vào trạm xa hơn là lưu checkpoint. Giữ `≤ 1 m/s` so với bờ đủ `2 s` để sửa xuồng, nhận lại chèo gãy và giảm tối đa `25` Giận ở lần nghỉ đầu tại trạm đó, thấp nhất còn `10`. Nếu Khoa bám mạn, giữ xuồng êm ở vận tốc này cho đến khi leo xong. Động tác leo cần `3 s` tại trạm hoặc bến đến.
- `narrow` (phân loại qua `params.role`):
  - `'pinchChute'`: Thắt cổ chai `10,0–10,5 m` (chuyển mượt `taper: 10 m`) tại `rapid`, `reverse` và `boost`.
  - `'openPocket'`: Mở mượt `16,0–17,0 m` quanh `gate` và `ducks` sau `boost`.
  - `'vortexPool'`: Vũng xoáy đúng `17,0 m` tại đỉnh cua `R16`.
  - `'introPocket'`: Chặng đầu màn 1 mở thêm `2 m` bề rộng nền, kể cả tại eo. Vũng xoáy vẫn rộng `17 m`.

### Nhóm B — Chướng ngại vật & Dòng chảy

> **Dòng nước v0.10** dùng `FLOW_SCALE = 1.4` trong [bộ sinh](../../scripts/map/build-levels.mjs). Dòng nền là `+0,7 m/s` (`level.baseFlow`). Dòng ngang đầu màn 1 có hệ số riêng theo bảng trên. Xoáy dùng trực tiếp [bảng theo chặng](#xoáy-theo-chặng), không nhân thêm hệ số nền.

- `gate` gồm 2 hàng đá cách `12 m`, khe rộng `3 m` lệch ngang `6 m` (`±3 m`), hành lang vào `4 × 10 m`, dòng ngang `1,4 m/s` chống hướng lách (dốc `4 m` hai đầu). Nhánh vòng `C¹ R12` (`branchStart = s - 20`, `branchEnd = s + 37`), rộng `≥ 6 m`, sạch mối nguy và dài hơn `~14 m`. Từ màn 2, cạ trụ hoặc đi vòng khiến kết quả tối đa một sao.
- `vortex` nằm tại đỉnh cua `R16` trong vũng `17 m`, tâm `y = ±2,5 m` cách bờ trong `6 m`. Lối ngoài vòng kẹt rộng `6 m`. Các bán kính `10 / 5 / 1,5 m` cố định. Tác dụng của từng vòng thay đổi theo cấp.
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

### Xoáy theo chặng

Máy chủ xác định chặng của **từng xoáy** bằng số trạm đã kết thúc trước tọa độ `s` của xoáy. Bộ sinh tra `STAGES[id][segIndex]` từ cùng [bảng luật](../../src/game/encounters.mjs). Trong mã, chặng đầu có chỉ số `0`. Bảng dưới đánh số từ `1` để người chơi tra theo hành trình. Chặng 2 ở màn 5 và màn 6 đều có hai xoáy dùng cùng thông số.

| Màn · chặng | Đoạn s (m) | Tâm xoáy s (m) | Cấp | Xoay tối đa (m/s) | Hút (m/s) | Kẹt F3 (s) | Lõi F7 (s) |
| :--- | ---: | ---: | :--- | ---: | ---: | ---: | ---: |
| 1 · 1 | 30–735 | 361 | I · Chill | 1,35 | 0 | — | — |
| 1 · 2 | 765–1470 | 1202 | II · Vừa | 2,2 | 0,42 | 11 | — |
| 2 · 1 | 30–835 | 406 | II · Vừa | 2,45 | 0,5 | 10 | — |
| 2 · 2 | 865–1670 | 1230 | II · Vừa | 2,7 | 0,58 | 9 | — |
| 3 · 1 | 30–624 | 311 | II · Vừa | 2,95 | 0,66 | 8 | — |
| 3 · 2 | 654–1247 | 1016 | III · Lớn | 3,1 | 0,72 | 8 | 1 |
| 3 · 3 | 1277–1870 | 1547 | III · Lớn | 3,3 | 0,78 | 7,5 | 0,95 |
| 4 · 1 | 30–690 | 341 | III · Lớn | 3,5 | 0,84 | 7,25 | 0,9 |
| 4 · 2 | 720–1380 | 1020 | III · Lớn | 3,65 | 0,9 | 7 | 0,85 |
| 4 · 3 | 1410–2070 | 1817 | III · Lớn | 3,8 | 0,96 | 6,75 | 0,8 |
| 5 · 1 | 30–757 | 371 | III · Lớn | 3,95 | 1,02 | 6,5 | 0,7 |
| 5 · 2 | 787–1514 | 1117 và 1298 | III · Lớn | 4,1 | 1,08 | 6 | 0,6 |
| 5 · 3 | 1544–2270 | 1873 | IV · Tử thần | 4,15 | 1,1 | 5,75 | 0 |
| 6 · 1 | 30–824 | 401 | IV · Tử thần | 4,2 | 1,12 | 5,5 | 0 |
| 6 · 2 | 854–1647 | 1145 và 1450 | IV · Tử thần | 4,35 | 1,18 | 5 | 0 |
| 6 · 3 | 1677–2470 | 2174 | IV · Tử thần | 4,5 | 1,24 | 4,5 | 0 |

Các cột từ cấp đến lõi tương ứng với `params.tier`, `maxSwirl`, `suctionSpeed`, `trapLimitSeconds` và `coreGraceSeconds`. Dấu **—** là `null`, tắt điều kiện thua đó. **0 ở cột F7** là thua ngay khi vào lõi.

- **Vùng xoáy.** Cảnh báo khi còn `45 m` dọc trục sông tới tâm xoáy. Bên trong bán kính `10 m`, [dòng xoáy](../../src/game/river.mjs) đạt tốc độ tiếp tuyến cao nhất ở `3 m`. Cả thành phần xoay và hút giảm dần về 0 từ `8` đến `10 m`.
- **Cấp I · Chill.** Khi tâm xuồng cách tâm xoáy dưới `8 m`, máy có lực đẩy, tốc độ so với bờ `≥ 1 m/s`, xuồng tiến xuôi dòng và mũi cùng hướng dòng (`cos` góc lệch `≥ 0,75`), xuồng được cộng lực tiến `630 N` từ bước vật lý kế tiếp. Hiệu lực tối đa `0,9 s`, chỉ khi còn lực đẩy máy và còn trong xoáy. Mỗi xoáy cho thêm đà một lần trong lượt.
- **Từ cấp II · Vừa.** Đồng hồ kẹt chạy khi tâm xuồng cách tâm xoáy dưới `5 m`. Ra ngoài vòng kẹt, đồng hồ tạm dừng. Ở ngoài đủ `1 s` mới xóa thời gian kẹt. Ở cấp II, vào lõi vẫn tính thời gian kẹt.
- **Cấp III · Lớn và IV · Tử thần.** Khi `r < 1,5 m`, đồng hồ lõi chạy cùng đồng hồ kẹt. Ở cấp III, thoát lõi trước hạn sẽ xóa riêng thời gian trong lõi. Cấp IV thua ở bước đầu tiên trong lõi. Nếu hai đồng hồ cùng tới hạn, [luật xét thua](../../src/game/run.mjs) ưu tiên `F7` trước `F3`.

### Nhóm C — Thời tiết và vật dẫn hướng

- `rain` phủ lên ít nhất một mối nguy hoặc một cặp phao đổi nhịp màn 1. Giảm tầm nhìn nền còn `60%` (cảnh báo bão `5 s`) và giữ rõ dấu cảnh báo `45/55 m`. Tránh `buffalo`, `vortex` và vùng đệm `40 m`.
- `wind` có lực ngang `75–135 N` (`ramp 3 s`), phủ lên ít nhất một mối nguy hoặc một cặp phao đổi nhịp màn 1. Tránh eo và vũng xoáy `R16`.
- `waves`: Cao `0,15 m`, chỉ hình ảnh & âm thanh, `0` Độ sốc (`QĐ-36`).
- `softGate` là phao mềm không gây hư hại khi chạm. Cặp `warmup` và bốn hàng `introMarkers` đầu màn 1 có [quy tắc chấm làn và tốc độ](#phao-đổi-nhịp-màn-1), kể cả khi `params.harmless` là `true`. Phao, bè và lục bình dạt theo mạn, lưới võng ở đoạn bị đẩy rồi trở lại. [Phản ứng vật nổi](../../web/float-contact.mjs) chỉ thay đổi hình ảnh trong cảnh 3D.
- `hyacinth`, `net`, `raft` dùng để dẫn hướng hoặc làm mốc tỉ lệ. Các vật này không gây hư hại, Giận, Nhiệt hay Độ sốc và không chồng lên mối nguy chủ động hay eo hẹp.

---

## 3. Danh mục chuỗi Combo Domino (`encounter.domino === true`)

### 3.1. Đầu ra Xoáy R16 đa dạng (chống lặp)

- **`vortexBend` và `vortexRock`** chiếm `10/18` xoáy. Xuồng thoát xoáy R16 vào cua phản chiều, ghép theo seed với dòng đẩy bờ ngoài (`bendPush`) hoặc đá ngầm sau đỉnh cua. Cua thoát thông thường có bán kính `23–26 m`. Cua thoát xoáy Chill `361 m` là `R90`.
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

Bộ sinh nhận seed trong dải `1 .. 99_999_998`. Lệnh `npm run map:validate` lấy mẫu 50 seed để kiểm tra các bất biến, đối chiếu thông số xoáy theo vị trí và kiểm tra dải tốc độ của từng cặp phao.

- **Vùng đệm 40 m sạch mối nguy** trước mọi `rest` và `finish` (tính cả biên `[branchStart, branchEnd]` và dốc dòng của `gate`).
- **Cự ly cảnh báo trong dữ liệu** `≥ 45 m` (`≥ 55 m` sau `boost`). Bộ kiểm tra trừ thêm `2,75 m` từ tâm tới mũi xuồng và bán kính vật cản để vạch cảnh báo nằm ngoài Bến đi (`s ≥ 30 m`). [Gợi ý theo vai](../../src/game/signals.mjs) dùng khoảng cách dọc trục sông riêng cho từng tình huống.
- **Lối thoát tối thiểu `≥ 6 m`** (`≥ 9 m` sau `boost`). Giới hạn chuyển dòng `≤ 0,5 m/s` mỗi `10 m` và trần dòng cua `1,45 m/s` đã bỏ từ v0.10.
- **7 mục truy vết xung đột minh bạch trong `MAP_DATA.conflicts`:** `V10-01`, `V09-01`, `V08-01`, `V07-01`, `V07-02`, `SRC-QD65-B147`, `SRC-GATE-REJOIN`.
