# Chỉ Đạo Thiết Kế Chiến Dịch (v0.7 → v0.8 → v0.9)

Tài liệu này lưu lại toàn bộ chuỗi chỉ đạo thiết kế của chủ dự án dẫn tới phiên bản chốt **v0.9 Final**, cùng các hợp đồng an toàn và tiêu chí nghiệm thu bắt buộc.

> Quay lại [Mục lục Map v0.9](../README.md) · Xem [Tổng quan tiến hóa](../overview.md)

---

## 1. Chỉ đạo v0.9 (2026-12-23 · 02:51–02:55 — Bản hiệu lực mới nhất)

**Trọng tâm:** Sông siêu hẹp `~14 m / 10 m`, cắt giảm trạm nghỉ, dòng cua đẩy bờ ngẫu nhiên và chuỗi Combo Domino đa dạng chống lặp.

- **Mặt cắt sông siêu hẹp:** Bề rộng nền trung bình **`~14,1 m`** (`15,0 → 14,5 → 14,0 → 14,0 → 13,5 → 13,5 m`); đoạn mở **`16,0–17,0 m`** quanh cửa gắt, vũng xoáy (`17,0 m` với tâm `y = ±2,5 m` giữ đúng lối ngoài `6,0 m`) và đàn vịt sau luồng xuôi; eo thắt cổ chai **`10,0–10,5 m`** tại `rapid`, `reverse` và `boost`. Dải cát nông mắc cạn **`1,5 m`** liên tục dọc hai bờ thu hẹp luồng nước sâu trong eo xuống chỉ còn **`7,0–7,5 m`**.
- **Cắt giảm trạm nghỉ (chặng liền mạch dài):** Rút từ `22` trạm nghỉ xuống còn **`10` trạm** (`1` trạm ở M1–M2 → `2` chặng dài `705–805 m`; `2` trạm ở M3–M6 → `3` chặng dài `593–794 m`), đồng thời nâng mật độ cụm thử thách (`224` cụm ở Seed mặc định) để mỗi lần về tới trạm nghỉ đều tạo cảm giác chinh phục rõ rệt.
- **Dòng cua đẩy bờ ngoài ngẫu nhiên (`role: 'bendPush'`):** Khoảng `35% → 45%` khúc cua hợp lệ sinh ngẫu nhiên theo Seed (không bao giờ áp đặt lên tất cả khúc cua) lực đẩy ngang hướng ra bờ cát ngoài (`+1,15–1,45 m/s`, tốc độ chuyển dòng `≤ 0,48 m/s` mỗi `10 m`), buộc người điều hướng chèo ngược chiều đẩy.
- **Tăng gấp đôi xoáy nước (`18` xoáy) & Đầu ra Domino đa dạng:** Phân bổ `2 → 2 → 3 → 3 → 4 → 4` xoáy R16 trên M1–M6. Theo yêu cầu chống lặp của chủ dự án, **không phải mọi xoáy đều đổ vào cua gắt**: `10/18` (`~55%`) thoát vào cua gắt phản chiều (`R 23–26 m`, ghép ngẫu nhiên với dòng đẩy bờ hoặc đá ngầm), còn `8/18` (`~45%`) thoát vào cua thoáng và nối ngẫu nhiên theo Seed sang `log`, `rocks`, `pipeShoal` hoặc `ducks`. Kết hợp bộ chuỗi Combo Domino động (`boostSlalom`, `rapidLog`, `rapidPipeShoal`, `rapidDuck`, `reverseBuffaloRock`, `shoalLogDomino`, `pipeRockDomino`) xen kẽ cụm đơn. Ghi nhận minh bạch trong `conflicts` dưới mã **`V09-01`**.

---

## 2. Chỉ đạo v0.8 (2026-12-23 · 02:31 — Kênh hẹp rủi ro mắc cạn cao)

- **Thu hẹp lòng sông rõ rệt:** Chủ dự án đánh giá sông `26 m` quá rộng nên lỗi lái ít dẫn tới mắc cạn bờ cát. v0.8 thu hẹp đơn điệu từ `18 → 17 → 16 → 16 → 15 → 15 m`, bổ sung dải cát nông liên tục `2,0 m` hai bờ và eo thắt `14,0 → 12,0 m` ở các đoạn dòng mạnh (`rapid`, `reverse`, `boost`), giảm nước sâu xuống `10,0 → 8,0 m` để tăng rủi ro mắc cạn (`F5`/`C2`).
- **Bảo toàn an toàn & cấu trúc xoáy:** Duy trì lối thoát `≥ 6 m` (`≥ 9 m` sau `boost`), vũng xoáy R16 `18 m` (lối ngoài `6 m`), hành lang sạch `pipe–shoal` `6,0–8,0 m`, dòng xiên bãi cạn `+1,1 m/s`, và giữ gió tránh eo hẹp lẫn xoáy. Ghi nhận minh bạch trong `conflicts` dưới mã **`V08-01`**.

---

## 3. Chỉ đạo v0.7 (2026-12-23 · 01:50 — Trộn ngẫu nhiên toàn bộ cơ chế)

- **Xóa bỏ chia cơ chế theo từng màn:** Không còn tách M1 chỉ học phao mềm, M2 chỉ đá, M4 chỉ vịt/trâu, M5 chỉ ống xả, M6 chỉ xoáy.
- **Trộn ngẫu nhiên có kiểm soát theo Seed:** Mọi màn (`M1–M6`) và mọi chặng đều trộn toàn bộ nhóm chướng ngại vật, trạng thái và lớp thời tiết bằng PRNG xác định `MAP_DATA.buildCampaign(seed)` (Seed mặc định `#20261223`, có thể đổi Seed ngẫu nhiên giữa các lượt chơi).
- **Đường cong độ khó tăng tiến M1–M6:** Leo thang bằng chiều dài (`1.500 / 1.700 / 1.900 / 2.100 / 2.300 / 2.500 m`, tổng `12 km`), thu hẹp lòng sông & eo, số khúc cua gắt `R ≤ 28 m`, mật độ cụm thử thách không phải thời tiết tăng đơn điệu, cường độ gió (`75 → 135 N`), số xoáy nước và số cửa gắt — không dùng cách khóa cơ chế theo màn.

---

## 4. Các hợp đồng thiết kế & an toàn bắt buộc (kế thừa và áp dụng cho mọi Seed)

- **Mục tiêu thời lượng:** Dự toán **`60–90 phút`** cho lần chơi đầu của cặp người chơi phổ thông, tính minh bạch theo băng tốc độ từng cơ chế, giảm tốc, dừng trạm và giả định thử lại (ghi rõ là mô hình dự toán, chưa qua đo người chơi thật).
- **Hình học tuyến sông:** Uốn lượn chữ S/U tự nhiên (`130°–190°`), mọi đoạn thẳng `< 100 m`, `0` chồng lấn bờ giữa các khúc không liền kề, bờ trong cua lõm luôn nhỏ hơn bán kính cong `R` (không gập lưới 3D), bến/trạm cong ôm sát bờ (`0 m` nhô ra nước), số cua gắt tăng đơn điệu. Bản tọa độ gốc v0.5 được lưu nguyên vẹn tại [`src/map/archive/levels-source-v05.js`](../../../src/map/archive/levels-source-v05.js).
- **Hợp đồng an toàn (bắt buộc cho mọi Seed):**
  - Vùng đệm **`40 m`** sạch mối nguy và sạch nhánh vòng trước mọi trạm nghỉ và bến đến (tính cả toàn bộ `[branchStart, branchEnd]` và dốc dòng cửa gắt).
  - Cự ly báo trước **`≥ 45 m`** với mọi mối nguy (`≥ 55 m` sau `boost`), vạch báo trước `s ≥ 30 m` (không rơi vào Bến đi).
  - Lối thoát **`≥ 6 m`** (`≥ 9 m` sau `boost`); cửa gắt khe `3 m`, 2 hàng cách `12 m`, lệch ngang `6 m`, hành lang vào `4 × 10 m`, nhánh vòng `C¹` `R ≥ 12 m` (`|dy/ds| ≤ 1,5`, bề rộng vuông góc đồng đều `≥ 6 m`, không bước nhảy).
  - `rapid`: `16 m` (`8/2/6`), lõi `−3,6 m/s` trong eo `10–10,5 m`; `boost`: `30 m`, `+3 m/s` trong eo `10,5–11 m`, cách đàn vịt sau `55 m`; `ducks`: `6` con, các đàn cách nhau `≥ 60 m`; `buffalo`: chu kỳ `7 s` (`4 s` nổi / `3 s` lặn), bong bóng báo `1,5 s`; `vortex`: đỉnh cua `R = 16 m` trong vũng `17 m` (`y = ±2,5 m`), `r10` hút / `r5` kẹt / `r1,5` lõi, lối ngoài đúng `6 m`.
  - `rain` và `wind` luôn phủ lên `≥ 1` mối nguy thật (`rain` không chồng `buffalo`, `vortex` hay vùng đệm `40 m`; `wind` tránh eo `10–10,5 m` và xoáy `R16`); `bendPush` không chồng lên `pipe`, `ducks`, `rapid`, `boost` hay `current` khác.
  - Vật vô hại (`hyacinth`, `net`, `raft`) không chồng lên `boost`, `gate` `[branchStart, branchEnd]`, `rapid`, `vortex`, `pipe`, `shoal`, `ducks`, `buffalo`, `log`, `rock`, `narrow`.

---

## 5. Tiêu chí nghiệm thu

- Bản địa hóa 100% tiếng Việt (không lộ tên khóa tiếng Anh thô trong tiêu đề/nhãn, định dạng dấu phẩy `,` cho số thập phân).
- Đúng tỷ lệ 3D (`5,5 × 1,1 m` thân xuồng sát nước, đúng bán kính đá, trâu ngầm chìm/nổi, xoáy có phễu và đường xoắn không bị che khuất, gỗ trôi ngang có vết nước và cờ đỏ, bến ôm bờ cong).
- Bộ kiểm định tự động ([`scripts/map/validate-campaign.mjs`](../../../scripts/map/validate-campaign.mjs) và [`scripts/map/check-campaign-geometry.mjs`](../../../scripts/map/check-campaign-geometry.mjs)) đạt `PASS` 100%.
- Hội đồng 3 giám khảo độc lập đạt điểm trung bình **`≥ 9,5 / 10`** với `0` lỗi Blocking và `0` lỗi Material.
