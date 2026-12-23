# Trích Xuất Đặc Tả Gốc Tab 5 (v0.5 — Lưu Trữ Truy Vết)

> **Trạng thái:** Bản trích xuất này chỉ phục vụ **đối chiếu quy tắc cơ chế gốc và truy vết lịch sử**. Phần bố cục màn chơi, tọa độ bảng 5.8 và bề rộng sông đã được thay thế bởi gói cấu hình chiến dịch **v0.9 Final** (xem [Đặc tả cơ chế & thông số v0.9](../mechanics-and-parameters.md) và [Danh mục nguồn](../../README.md)).

Nguồn gốc: Trích xuất cô đọng từ Tab 5 *Màn chơi* (artifact đặc tả v0.5) và sổ tay thuật ngữ đi kèm. Bản tọa độ số hóa nguyên bản của v0.5 được lưu tại [`src/map/archive/levels-source-v05.js`](../../../src/map/archive/levels-source-v05.js).

---

## 1. Quy tắc toàn cục (v0.5 gốc)

- **Hệ tọa độ:** `s` là khoảng cách cung dọc theo sông tính từ bến đi; `y` là tọa độ ngang (`+` bên trái, `−` bên phải khi nhìn xuôi dòng).
- **Kích thước bản gốc v0.5:** Mỗi chuyến `600–900 m`, `3–5` đoạn (`120–270 m`/đoạn), mọi bến/trạm nghỉ dài `30 m`, sông rộng `18–30 m`, bờ cát `3–6 m`. Dòng nền mặc định `+0,5 m/s`; bến/trạm nước lặng `0 m/s`.
- **Mật độ & khoảng cách:** Mỗi đoạn tối đa `1` mối nguy chính + `1` phụ; các mối nguy cách nhau `≥ 12 m` trừ cặp ghép chủ đích.
- **Báo trước & vùng đệm:** Báo trước mối nguy `45 m` (`55 m` sau luồng xuôi); cờ trạm nghỉ nhìn thấy từ `55 m`.
  - *Xung đột cần bảo toàn:* `QĐ-65` đo từ mũi xuồng tới mép va chạm gần nhất, trong khi `B-147` nhắc tới tâm vùng đệm.
  - Vùng đệm `40 m` trước trạm nghỉ/bến đến sạch hoàn toàn `rock`, `ducks`, `buffalo`, `vortex`, `pipe`, `waves`, `wind`, `rain` và cấm dòng ngược; chỉ cho phép dòng nền xuôi + vật trang trí vô hại.
- **Lối thoát & chuyển dòng:** Mọi mối nguy chừa lối thoát `≥ 6 m`, riêng mối nguy ngay sau `boost` cần `≥ 9 m`. Tốc độ chuyển dòng `≤ 0,5 m/s` mỗi `10 m` (ngoại trừ `boost`, `rapid`, `gate`).
- **Trạm nghỉ & Bến đến:** Hai cờ XANH ở đầu trạm, hàng phao VÀNG hai bên, cầu tre hoặc gốc đa, mặt nước lặng, tiếng chim. Dừng `≤ 1 m/s` đủ `2 s` để sửa thuyền, nhận chèo mới, hạ Giận `−25` (1 lần/chuyến), cho khách leo lên lại. Đi ngang không dừng vẫn lưu checkpoint nhưng không sửa/hạ Giận; rời trạm khi khách còn Bám bị phạt `+40` Giận. Tới Bến đến dừng `≤ 1 m/s` đủ `2 s` với khách còn trên thuyền và `Giận < 100` là hoàn thành.

---

## 2. Quy tắc từng cơ chế (v0.5 gốc)

| Cơ chế | Mã tham chiếu | Tóm tắt thông số nguồn |
| :--- | :--- | :--- |
| **Cửa gắt (`gate`)** | `B-170`, `B-186`, `B-191`, `QĐ-73` | 2 hàng đá cách `12 m`, khe rộng `3 m` lệch ngang `6 m`, dòng ngang `1 m/s` chống hướng lách (dốc `4 m` trước hàng 1 và `4 m` sau hàng 2). Hành lang vào `4 m` dài `10 m` chống cắt chéo. Chạm đá không được tính qua cửa chính (mất Sao 2). Nhánh vòng quanh đảo rộng `≥ 6 m`, bán kính cua `≥ 12 m`, tách trước cửa `20 m` (`≥ 10 m` sau trạm trước; ngoại lệ M2CG2 tách `450`, M5CG2 tách `730`), nhập lại `25 m` sau cửa (cần ghi rõ cách hiểu sau hàng 1 hay hàng 2), dài hơn `~30 m`, không có mối nguy. |
| **Ghềnh ngược (`rapid`)** | `B-171`, `QĐ-56` | Tổng `16 m` (`8 m` vào / `2 m` lõi / `6 m` ra); dòng lõi tổng `−3,6 m/s` (không cộng dòng nền). Ga `60%` không qua; `90%` `~7,7 s`, `100%` `~5,4 s` (số mô phỏng nguồn). Trần ga `50%` hậu khởi động lại sẽ bị trôi ngược, không miễn trừ. |
| **Luồng xuôi (`boost`)** | `D-11`, `B-155` | Dài `30–50 m`, cộng `+3 m/s` xuôi dòng với dốc `10 m` hai đầu; màu xanh nhạt/bọt/3 làn mũi tên. Cấm mối nguy bên trong. Mối nguy tiếp theo cách `55–90 m` với lối tránh `9 m` (`QĐ-38`). Không tăng Giận hay Nhiệt do tốc độ luồng. Camera mở tầm nhìn `60 m`. |
| **Đá ngầm (`rock`)** | `D-10` | `r = 0,8–1,5 m`, bọt trắng/bóng dưới nước, thấy từ `45 m`. Chống chèo trừ `2 m/s` vận tốc va. Va `≥ 1,5 m/s` gây nứt, `≥ 3,5 m/s` là `F2` vỡ thuyền, `≥ 2 m/s` gây chết máy `C3` (tắt ở M1–M2); chống chèo khi tốc độ gốc `≥ 2,5 m/s` gãy chèo (không thua ngay). Tối đa `3` đá rời/đoạn (không tính hàng đá cửa gắt). |
| **Ống xả (`pipe`)** | `D-09`, `D-14` | Miệng bê tông lùi bờ `0–2 m`; bọt xám/vàng, ruồi. Dòng ngang `+1,5 m/s` bán kính `6 m`; vùng bẩn bán kính `4 m` sau `0,5 s` gây `+25` Giận khi ngồi / `+40` khi đang Bám (1 lần/ống/lượt). Không hư máy/thân. Lối sạch `≥ 6 m`, không đặt 2 ống cách nhau `< 12 m`. |
| **Trâu ngầm (`buffalo`)** | `D-12` | Chu kỳ `7 s` (`4 s` nổi / `3 s` lặn); bong bóng báo trước `1,5 s`. Va chạm cứng chỉ khi nổi. Cặp trâu cách nhau `≥ 50 m`, lệch pha `3,5 s`. Gần bờ cạn; cấm đặt trong mưa. Lối né `≥ 6 m`. Không tính vào `F4` của vịt. |
| **Đàn vịt (`ducks`)** | `D-12`, `D-25` | `5–8` con (`6` con trong bảng). Bơi `0,3 m/s` theo đường xác định; khi xuồng cách `4 m` phản ứng sau `0,4 s` né tốc độ `1,2 m/s` sang bên định trước. Va `≥ 1 m/s` làm chết vịt (`+15` Giận/con, chết `3` con là `F4`). Bề rộng đàn `≤ 12 m`, sông `≥ 22 m`, `≥ 6 m` mỗi bên; sau `boost`: đàn `8 m` trong sông `26 m` ⇒ `9 m` mỗi bên. Các đàn cách nhau `≥ 60 m`. |
| **Xoáy nước (`vortex`)** | `D-13` | Đỉnh cua `R = 16 m` (cho phép `14–18 m`), cung `90°` (`~25 m`), sông `18 m`. Tâm cách bờ trong `7 m` (`y = +2` ở cua trái). Vòng hút `r10 m`, kẹt `r5 m`, lõi `r1,5 m`; lối ngoài vòng kẹt `6 m`. Vận tốc tiếp tuyến tối đa `3 m/s` tại `r = 3 m`, hướng tâm `0,8 m/s`. Kẹt `8 s` là `F3` (chỉ reset khi ra ngoài `5 m` liên tục `1 s`); vào lõi `< 1,5 m` là `F7`. Gỡ trần ga `50%` hậu khởi động trong vòng `10 m` (đồng hồ vẫn chạy). Cấm mưa; tối đa `1`/đoạn. |
| **Bãi cạn & bờ cát (`shoal`)** | `D-26` | Bờ cát vàng liên tục, dải nước nông nâu nhạt `2 m`; bãi cạn lấn `≤ 8 m`. `21` điểm dò đáy: `13/21` trong `1 s` với tốc độ `< 0,5 m/s` là `F5`; `7/21` và dịch chuyển `< 0,5 m` cảnh báo `3 s`, thua `10 s`. Kẹt máy `C2` nếu chân vịt trong cát `0,5 s` ở ga `> 30%`. Chèo đẩy ra cần `2, 2, 3, 4` nhịp ở mức chạm `40, 45, 50, 55%`. |
| **Gió / Mưa / Sóng** | `D-09`, `B-149`, `QĐ-36` | **Gió:** tối đa `267 N`, tăng/giảm `3 s`, không gây Độ sốc/Giận trực tiếp; cấm gió mạnh ở sông `< 20 m` hoặc chướng ngại hẹp đi chậm. **Mưa:** từ M5, tầm nhìn nền `60%`, dấu báo vẫn rõ từ `45/55 m`, báo bão `5 s`, không tăng Nhiệt/lực, cấm đặt ở xoáy/trâu/trạm. **Sóng:** cao `0,05–0,25 m`, bước sóng `4–10 m`, chỉ hình ảnh & âm thanh (`0` Độ sốc theo `QĐ-36`). |
| **Vật vô hại** | `D-19–21`, `QĐ-9` | Lục bình (hoa tím, mảng xanh chỉ dòng), bè chuối (`0,3 m/s`, cỡ xuồng `5,5 m`, cách lối `≥ 2 m`), lưới cá phao trắng (viền hành lang `≥ 6 m`). Đều có `0` tác động tốc độ, Độ sốc, Giận, Nhiệt và hư hại. |

---

## 3. Tóm tắt bảng tọa độ gốc 5.8 (v0.5 — đã thay thế bởi v0.9)

- **M1 · Lái và ga (`600 m`, sông `30 m` đoạn đầu, không giờ hẹn, tắt C3):**
  - `start` `0–30`; `seg1` `30–180` (`0` điểm); `rest` `180–210`; `seg2` `210–390` (`1` điểm); `rest` `390–420`; `seg3` `420–570` (`1` điểm); `finish` `570–600`.
  - Phao mềm `8 m` tại `80, 110, 140`; phao mềm `4 m` tại `160, 172` lệch `5 m`; lục bình thưa `60–120`; cua phải `R70` `250–350` kèm bãi cạn trong (phải) `7 m` từ `280–330`; chữ S đoạn cuối, lưới `450–540`, lục bình dày.
- **M2 · Chèo chống và đẩy (`720 m`, không giờ hẹn, tắt C3):**
  - `start` `0–30`; `seg1` `30–190` (`1` điểm); `rest` `190–220`; `seg2` `220–410` (`2` điểm); `rest` `410–440`; `seg3` `440–690` (`2` điểm); `finish` `690–720`.
  - Đá `90 (y+5)`, `120 (y−4)`, `150 (y+3)` (lối `6 m`); CG1 `250–262` (`left-right`); dòng ngang `0,9 m/s` hướng phải `275–360` + cạn phải `6 m`; CG2 `465–477` (`right-left`, tách nhánh `450`); đoạn thẳng tăng tốc `480–580`, đá `580/610` (lối `8 m`).
- **M3 · Nóng máy và giật máy (`780 m`, giờ hẹn `395 s`, chuẩn `282,2 s`):**
  - Khởi đầu `0–30` tắt máy (giật `4` nấc, không trần ga hậu quá nhiệt). `seg1` `30–200` (`1`); `rest` `200–230`; `seg2` `230–490` (`3`); `rest` `490–520`; `seg3` `520–750` (`1`); `finish` `750–780`.
  - Sóng `60–160`; CG1 `100–112` (`right-left`); ngược dòng `−1,2 m/s` suốt `230–490`; gió `80 N` `230–450` (đổi chiều `260, 320, 400`; tắt `340–370`; miễn điểm ở M3); ghềnh `350–366` (lõi `358–360`); sóng `0,15 m` `520–670`; CG2 `610–622` (`left-right`); ngược dòng `−0,8 m/s` `670–750`.
- **M4 · Vịt, trâu và Luồng xuôi (`900 m`, giờ hẹn `395 s`, chuẩn `281,9 s` — màn mẫu sơ đồ):**
  - `seg1` `30–220` (`4`); `rest` `220–250`; `seg2` `250–480` (`4`); `rest` `480–510`; `seg3` `510–720` (`4`); `rest` `720–750`; `seg4` `750–870` (`1`); `finish` `870–900`.
  - Ghềnh `40–56`; lục bình `60–100`; đàn vịt A (`6` con) `140–160` (sông `26 m`, lối `6 m`/bên); bè chuối `280–320`; cạn phải `330–415`; trâu `340/390` (pha `0/3,5`); CG1 `427–439` (`left-right`); luồng xuôi `540–580`; đàn vịt B (`6` con) `635–650` (khoảng trống đúng `55 m`, lối `9 m`/bên); CG2 `790–802` (`right-left`); lưới `760–840`.
- **M5 · Khách giận và bám (`900 m`, giờ hẹn `389 s`, chuẩn `277,5 s`):**
  - `seg1` `30–220` (`2`); `rest` `220–250`; `seg2` `250–460` (`3`); `rest` `460–490`; `seg3` `490–690` (`3`); `rest` `690–720`; `seg4` `720–870` (`2`); `finish` `870–900`.
  - Ghềnh `45–61`; ống xả A bờ phải `130` (lối sạch `8 m`); mưa `250–420`; CG1 `300–312` (`right-left`); gió vừa `345–420`; ống xả phải `540` + cạn trái `6 m` `530–570` (mẫu P5, lối sạch `7 m`); CG2 `745–757` (`left-right`, tách nhánh `730`); sông hẹp `18 m` `790–830`; mưa `720–830`.
- **M6 · Xoáy ở khúc cua, ghép tất cả (`900 m`, giờ hẹn `434 s`, chuẩn `310,2 s`):**
  - `seg1` `30–150` (`3`); `rest` `150–180`; `seg2` `180–310` (`5`); `rest` `310–340`; `seg3` `340–480` (`3`); `rest` `480–510`; `seg4` `510–650` (`5`); `rest` `650–680`; `seg5` `680–870` (`5`); `finish` `870–900`.
  - Ống xả phải `80`; gỗ trôi ngang `100` (chu kỳ `12 s`); ngược dòng `−1,2` `180–220`; trâu `265` (pha `0`, cách `45 m`); luồng xuôi `340–370`; CG1 `425–437` (`left-right`, cách `55 m`); ghềnh `512–528`; đàn vịt `575`; mưa `510–610`; cua trái `R16` `727–752` + xoáy `740` (cách bờ trong `7 m`, sông `18 m`, lối ngoài `6 m`); CG2 `815–827` (`right-left`).

---

## 4. Các xung đột & ghi chú kỹ thuật từ nguồn v0.5

- **Xung đột vùng đệm 40 m trong bảng gốc 5.8:** Đá `M2 s=150` vs trạm `190` (lệch nếu đo mép va + mũi xuồng theo `QĐ-65`); dòng ngược `M3` kéo sát trạm/bến; dốc dòng cửa gắt `M4 CG1` (`439–443` vs đệm `440`) và `M6 CG2` (`827–831` vs đệm `830`). *(Bản v0.9 đã loại bỏ hoàn toàn mọi xung đột vùng đệm này.)*
- **Khung thời lượng M6 gốc:** `T_chuẩn = 310,2 s` (`~5,2 phút`) vượt khung `3–5 phút` của bản v0.5.
- **Sổ tay thuật ngữ đi kèm:** Thân xuồng `5,5 × 1,1 m` (điều hướng ở mũi, khách ở giữa, điều tốc ở lái). Camera cao `45°` nhìn từ lái, tầm nhìn trước `45/60 m`. Công thức nhiệt máy: `14 × throttle² − 5/s` (khi ga `> 20%`) hoặc `− 12/s` (khi ga `≤ 20%`); `60%` ga gần cân bằng nhiệt; `100%` từ máy nguội chạm ngưỡng chết máy sau `~13,8 s`.
