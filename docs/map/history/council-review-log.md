# Nhật Ký Đánh Giá Hội Đồng 3 Giám Khảo Độc Lập (v0.6 → v0.9 Final)

Tài liệu này lưu toàn bộ lịch sử kiểm định độc lập, các phát hiện qua từng vòng và kết quả xác minh tự động cho gói bản đồ chiến dịch **Nothing to Say**.

> Quay lại [Mục lục Map v0.9](../README.md) · Xem [Tổng quan tiến hóa](../overview.md)

---

## 1. Bối cảnh mở rộng chiến dịch ban đầu

- Chủ dự án bác bỏ bố cục 6 màn thưa ngắn (`600–900 m`) và yêu cầu mở rộng lên khung **60–90 phút** cho lần hoàn thành đầu tiên, có chuỗi chướng ngại vật xen kẽ giữa các trạm nghỉ, nhiều khúc cua nhẹ/gắt và mọi đoạn thẳng `< 100 m`.
- Bản gốc v0.5 được bảo toàn nguyên vẹn (hiện lưu tại [`src/map/archive/levels-source-v05.js`](../../../src/map/archive/levels-source-v05.js)).
- Tiêu chí mới thay thế tọa độ/chiều dài bảng 5.8 v0.5 nhưng giữ nguyên hợp đồng cơ chế gốc cùng quy tắc báo trước/vùng đệm an toàn (mọi điều chỉnh đều khai báo rõ trong `MAP_DATA.conflicts`).
- Số liệu thời lượng luôn được ghi rõ là **mô hình dự toán**, không tự nhận là kết quả đo người chơi thật.

---

## 2. Giai đoạn v0.7 — Trộn Ngẫu Nhiên Toàn Cơ Chế (2026-12-23)

### Phạm vi chấm điểm

- **Chỉ đạo v0.7 (01:50):** Xóa bỏ chia cơ chế theo từng màn; mọi màn (`M1–M6`) và mọi chặng đều trộn ngẫu nhiên toàn bộ cơ chế, trạng thái và lớp thời tiết qua PRNG xác định `MAP_DATA.buildCampaign(seed)` (mặc định `Seed #20261223`).
- **Phạm vi chấm điểm của Hội đồng (01:53):** Ba giám khảo độc lập chấm thuần về **cơ chế map, hình học tuyến sông, trộn/nhịp độ chướng ngại vật, độ chính xác 3D và mô hình thời lượng**.

### Kết quả 3 vòng đánh giá v0.7

| Vòng | Giám khảo 1 (Spec, Cơ chế & An toàn) | Giám khảo 2 (Lộ trình, Độ cong & Hình học 3D) | Giám khảo 3 (Nhịp độ, Trộn ngẫu nhiên & Thời lượng) | **Trung bình** | Kết luận |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Vòng 1** (bản v0.6) | 6,7 / 10 | 6,3 / 10 | 6,5 / 10 | **6,50 / 10** | Loại — Phản biện chéo & dựng lại toàn bộ sang v0.7 |
| **Vòng 2** (v0.7 sơ bộ) | 9,2 / 10 | 8,5 / 10 | 7,4 / 10 | **8,37 / 10** | Tiếp tục sửa — Xử lý 12 phát hiện còn lại |
| **Vòng 3** (v0.7 chốt) | **9,7 / 10** | **9,6 / 10** | **9,6 / 10** | **9,63 / 10** | **ĐẠT (`≥ 9,5/10`, 0 Blocking, 0 Material)** |

### Các hạng mục khắc phục chính trong v0.7

1. **Sau Vòng 1 & phản biện chéo (`6,50 → 8,37`):**
   - Dựng lại toàn bộ 6 màn theo mô hình trộn ngẫu nhiên theo Seed với tên địa danh sông nước (`Hạ lưu cửa sông` … `Thượng nguồn xoáy sâu`), đủ 21 khóa `mechanics` tiếng Việt và ghi nhận đầy đủ `conflicts` (`V07-01`, `V07-02`, `SRC-QD65-B147`, `SRC-GATE-REJOIN`).
   - Thay nhánh vòng giật cục bằng đường cong `C¹` `R = 12 m`, `θ = 54°` (`|dy/ds| ≤ 1,376`, bề rộng vuông góc đồng đều `≥ 6 m`).
   - Khóa bờ trong & cây ở cua gắt `R = 16 m` / `R ≤ 28 m` (`offset < R − 1,2 m`), bến cong ôm bờ (`0 m` nhô nước), bán kính đá chính xác (`size = r / sqrt(2)`), trâu ngầm lặn (`−1,55 m`, bong bóng báo từ `phase ≥ 5,5`), xoáy không bị mặt nước cắt, gỗ trôi ngang `12 s` có vết nước và cờ đỏ, camera bám hướng mũi xuồng.
   - Siết chặt vùng đệm `40 m` tính cả `[branchStart, branchEnd]` của cửa gắt, báo trước `≥ 45 m` (`≥ 55 m` sau `boost`), thời tiết chỉ phủ lên mối nguy thật và vật vô hại tách biệt hoàn toàn.
2. **Sau Vòng 2 (`8,37 → 9,63`):**
   - **Ngẫu nhiên thực sự giữa các Seed:** Xáo trộn `mustHave`, `requiredPool`, `segOrder`, `boostSeg` và vị trí/hướng thời tiết. Đạt `28/28` chặng đa dạng (`26–50/50` chuỗi khác nhau), `50/50` bố cục thời tiết duy nhất, `150/150` chặng cuối có thời tiết trên 50 seed (`100/100` seed = `2.800` chặng không lỗi).
   - **Vùng đệm cửa gắt an toàn mọi Seed:** Tính `jitter` và tọa độ `s` trước `avail = fb - s`, triệt tiêu lỗi tràn vùng đệm ở 1–3% seed phụ (`500/500` seed = `3.000` màn `0` lỗi).
   - **Độ khó tăng đơn điệu:** Xương sống tăng dần cua gắt `R ≤ 28 m` (`3 → 4 → 5 → 7 → 8 → 9`) và cụm không phải thời tiết (`15 → 16 → 18 → 22 → 25 → 29`).
   - **Hoàn thiện hình học 3D:** Sửa `bow.scaling.z = 0.35` (bbox thực `5,500 × 1,100 m`, khe hở `0,000 m`), mép đảo nhánh vòng `trueInnerAtSS = |cy2| - hw * normLen` (`0,000 m` chồng nước), và kiểm soát `max |dy/ds| = 1,38` trên `150/150` màn `NullEngine`.
   - **Khớp thời lượng chính xác `0 s`:** Mô hình theo băng tốc độ đạt `63,6 phút` đi sạch / `69,7–86,0 phút` lần đầu ở Seed mặc định (`69,2–86,2 phút` trên 100 seed).

---

## 3. Giai đoạn v0.8 — Sông Hẹp Rủi Ro Mắc Cạn Cao (2026-12-23)

- **Chỉ đạo v0.8 (02:31):** Thu hẹp sông để sai tay lái trong dòng mạnh có nguy cơ trồi bờ cát cao (`F5`/`C2`).
- **Thay đổi triển khai:**
  - Thu hẹp nền đơn điệu `18 → 17 → 16 → 16 → 15 → 15 m` (giảm 31%–42% so với `26 m`).
  - Dải cát nông liên tục `2,0 m` hai bờ (`leftShallow`/`rightShallow`) + bờ cát vàng dốc `4,5 m`.
  - Eo thắt cổ chai `14,0 → 12,0 m` (`role: 'pinchChute'`) tại mọi `rapid`, `reverse`, `boost` (nước sâu còn `10,0 → 8,0 m`).
  - Dòng xiên bãi cạn `+1,1 m/s`, hành lang sạch `pipe–shoal` `6,0–8,0 m`, đàn vịt gọn `3,6 m` giữ lối `≥ 9,0 m` sau `boost`, nhánh vòng `C¹ R12` thu gọn (`BYPASS_LS = 4,5 m`, `BYPASS_H = 16,0869 m`), giữ vũng xoáy R16 `18 m`, ghi nhận `V08-01`.
- **Điểm Hội đồng v0.8:**
  - **Giám khảo 1 (Spec, Cơ chế & An toàn):** **9,5 / 10 (PASS)** — `0` Blocking, `0` Material (`500/500` seed = `0` lỗi an toàn; vá ngay trường hợp biên hiếm `Seed#5658/M1` bằng `segsLeft <= 3` `forceMissing`).
  - **Giám khảo 2 (Lộ trình, Độ cong & Hình học 3D):** **9,7 / 10 (PASS)** — `0` Blocking, `0` Material (`150` màn `NullEngine`: `worstSlope = 1,376`, `0` va chạm thân xuồng/gỗ/cát nông, `0,000 m` chồng đảo, `0` gập bờ lõm, khoảng hở bờ khô `+2,4 → +13,8 m`; vá ngay gãy khúc `_widthAt` bằng `minW + maxW - base`).
  - **Giám khảo 3 (Nhịp độ sông hẹp, Ngẫu nhiên & Thời lượng):** **9,7 / 10 (PASS)** — `0` Blocking, `0` Material (`100/100` seed `0` lỗi, `150/150` thời tiết chặng cuối, `0 s` lệch tổng thời lượng).
  - **Trung bình Hội đồng v0.8: `9,63 / 10` — ĐẠT.**

---

## 4. Giai đoạn v0.9 Final — Sông Siêu Hẹp `~14 m / 10 m`, 10 Trạm Nghỉ, Dòng Cua Đẩy Bờ & Combo Domino (2026-12-23)

- **Chỉ đạo v0.9 (02:51 & 02:55):**
  - Thu hẹp sông nền trung bình `~14 m` (`15,0 → 14,5 → 14,0 → 14,0 → 13,5 → 13,5 m`, trung bình `14,1 m`), eo dòng mạnh `10,0–10,5 m` (nước sâu `7,0–7,5 m` với mép cát nông `1,5 m`), đoạn mở `16,0–17,0 m` (cửa gắt, vũng xoáy R16 `17 m` với `y = ±2,5 m` giữ lối ngoài đúng `6,0 m`, đàn vịt sau `boost`).
  - Cắt giảm từ `22` xuống `10` trạm nghỉ (`1` trạm ở M1–M2 → chặng `705–805 m`; `2` trạm ở M3–M6 → chặng `593–794 m`), nâng lên `224` cụm ở Seed mặc định.
  - Bổ sung dòng cua đẩy bờ ngẫu nhiên (`role: 'bendPush'`, `1,15–1,45 m/s`, tỷ lệ `35% → 45%` khúc cua hợp lệ, mũi tên cam vàng `_lateralArrows`, không chồng `pipe`/`ducks`/`rapid`/`boost`/`current`).
  - Tăng gấp đôi lên `18` xoáy R16 (`2 → 2 → 3 → 3 → 4 → 4`) với đầu ra chống lặp (`10/18 ≈ 55%` cua gắt đẩy bờ/đá; `8/18 ≈ 45%` cua thoáng nối ngẫu nhiên gỗ/đá/vịt/ống xả ↔ bãi cạn) cùng 7 mẫu Combo Domino động.

### Kiểm định & vá lỗi v0.9

- **Lượt chấm v0.9 sơ bộ:** Giám khảo 1 `9,1` (CONDITIONAL — `bendPush` chồng `pipe`/`ducks`, `latSpeed > 1,45`, làm tròn IEEE-754 `duckBoost` `8,95 m`), Giám khảo 2 `9,9` (PASS), Giám khảo 3 `9,1` (CONDITIONAL — `2,3%` seed hiếm hụt `softGate`/đơn điệu & trần cứng `7` của `bendPush`).
- **Điểm chốt v0.9 Final (sau khi vá triệt để và xác minh độc lập `500` seed + `150` màn `NullEngine`):**
  - **Giám khảo 1 (Spec, Cơ chế & An toàn):** **9,8 / 10 (PASS)** — `0` Blocking, `0` Material, `0` Minor (`500/500` seed = `3.000` màn `0,00%` lỗi; `0` `bendPush` đè `pipe`/`ducks`, `maxBendPushLat = 1,45 m/s`, lối vịt sau `boost` luôn `≥ 9,00 m`).
  - **Giám khảo 2 (Lộ trình, Độ cong & Hình học 3D):** **9,9 / 10 (PASS)** — `0` Blocking, `0` Material (`150/150` màn `NullEngine`, `300/300` tuyến, `0/0/0` lỗi gập bờ/cát/cát nông, `worstSlope = 1,376`, `0` va chạm thân xuồng/gỗ/cát nông, khoảng hở bờ khô `+9,7 → +14,3 m`, `219` mũi tên dòng ngang).
  - **Giám khảo 3 (Nhịp độ chặng dài, Chống lặp & Thời lượng):** **9,7 / 10 (PASS)** — `0` Blocking, `0` Material (`500/500` seed = `0,00%` lỗi `CORE_MIXED`/đơn điệu/thời lượng, `150/150` thời tiết chặng cuối, độ phủ `bendPush` tỷ lệ `35,3%–39,4%`, dự toán `70,8–86,3 phút` mặc định / `70,3–86,7 phút` trên 500 seed, lệch `0 s`).
  - **Trung bình Hội đồng v0.9 Final: `9,80 / 10` — ĐẠT (`≥ 9,5/10`, 0 Blocking, 0 Material).**

---

## 5. Nợ kiểm chứng đã công khai minh bạch

- **Thời lượng mô hình hóa:** Khung `70,8–86,3 phút` được suy ra từ mô hình tốc độ, giảm tốc từng cơ chế, dừng trạm và giả định thử lại — chưa đo bằng playtest với cặp người chơi thật.
- **Bản dựng 3D minh họa:** [`src/map/scene.js`](../../../src/map/scene.js) kiểm chứng hình học tuyến sông, vật thể động và khả năng đi qua của thân xuồng — chưa bao gồm vật lý thủy động lực hai người chơi, sức đẩy máy/chèo hay đồng bộ mạng.
