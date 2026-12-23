# Tổng Quan Thiết Kế & Kiểm Định Map Chiến Dịch (v0.5 → v0.9 Final)

Tài liệu này tóm tắt hành trình tiến hóa thiết kế, các thông số hình học đã khóa cứng và kết quả kiểm định của bản đồ chiến dịch 6 màn cho **Nothing to Say** (*Hai Người Một Xuồng*).

> Quay lại [Mục lục Map v0.9](README.md) · Xem [Đặc tả cơ chế & thông số](mechanics-and-parameters.md) · Xem [Hướng dẫn Seed & Respawn](seed-checkpoint-respawn.md)

---

## 1. Tiến hóa thiết kế qua các phiên bản

| Phiên bản | Trọng tâm thay đổi | Chỉ số chính |
| :--- | :--- | :--- |
| **v0.5 (Gốc)** | 6 màn ngắn (`600–900 m`), chia riêng từng nhóm cơ chế theo màn (M1 học lái, M2 đá, M4 vịt/trâu, M5 ống xả, M6 xoáy). Lưu nguyên bản tại [`src/map/archive/levels-source-v05.js`](../../src/map/archive/levels-source-v05.js). | Tổng `~4,8 km`, sông rộng `18–30 m` |
| **v0.7 (Trộn ngẫu nhiên)** | Mở rộng chiến dịch lên **`12 km`** (`1.500 → 2.500 m`) cho mục tiêu **60–90 phút** lần đầu; **xóa bỏ chia cơ chế theo màn**, trộn ngẫu nhiên toàn bộ cơ chế & thời tiết trên mọi màn và mọi chặng bằng PRNG xác định `MAP_DATA.buildCampaign(seed)`. | `12 km`, `22` trạm nghỉ, sông `26 m`, `9` xoáy R16, Hội đồng **`9,63/10`** |
| **v0.8 (Sông hẹp dễ mắc cạn)** | Thu hẹp sông nền từ `26 m` xuống `18 → 15 m`, phủ dải cát nông `2,0 m` liên tục hai bờ và thắt eo `14 → 12 m` tại dòng mạnh để lái lệch dễ trồi cát mắc cạn (`F5`/`C2`). | `12 km`, `22` trạm nghỉ, sông `18→15 m`, eo `14→12 m`, Hội đồng **`9,63/10`** |
| **v0.9 (Bản chốt cuối)** | Thu hẹp sông nền xuống trung bình **`~14 m`** (`15 → 13,5 m`), eo dòng mạnh **`10–10,5 m`** (nước sâu chỉ `7–7,5 m`), đoạn mở `16–17 m`, cát nông `1,5 m` hai bờ; **cắt giảm còn `10` trạm nghỉ** (`1–2` trạm/màn, chặng dài `593–805 m`); thêm **dòng cua đẩy bờ ngẫu nhiên** (`35–45%` khúc cua); **tăng gấp đôi lên `18` xoáy R16** với đầu ra đa dạng chống lặp (`10/18` cua gắt, `8/18` cua thoáng nối domino) và **hệ thống chuỗi Combo Domino**. | `12 km`, **`10` trạm nghỉ**, **`224` cụm**, **`18` xoáy R16**, Hội đồng **`9,80/10`** |

Chi tiết các chỉ đạo thiết kế từng phiên bản được lưu tại [Chỉ đạo thiết kế chiến dịch](history/campaign-brief.md).

---

## 2. Những điểm kỹ thuật đã được khóa cứng & kiểm chứng

### 2.1. Xương sống tuyến sông bất biến ([`v09-spines-domino.json`](../../src/map/data/v09-spines-domino.json))

- 6 tuyến sông uốn lượn tự nhiên chữ S/U, đoạn thẳng dài nhất `62,0 m` (`< 100 m`), số khúc cua gắt (`R ≤ 28 m`) tăng đơn điệu **`4 → 5 → 7 → 9 → 11 → 13`**.
- **Ý nghĩa cho cơ chế respawn:** Vị trí các trạm nghỉ (`rest`), cửa gắt (`gate`), xoáy nước (`vortex`) và đường cong trục sông (`bends`) nằm trên xương sống cố định. Khi đổi `seed` ở giữa màn sau khi chết tại checkpoint, **tọa độ checkpoint và hình dáng con sông không bị nhảy hay vỡ** — chỉ toàn bộ chướng ngại vật động, chuỗi domino, đầu ra xoáy, dòng cua đẩy bờ và thời tiết phía trước được xáo trộn hoàn toàn mới.

### 2.2. Hình học 3D chuẩn tỷ lệ ([`scene.js`](../../src/map/scene.js))

- Thân xuồng đúng **`5,500 × 1,100 m`** sát mặt nước (`0,000 m` khe hở thân–mũi).
- Nhánh vòng cửa gắt `C¹` bán kính `R = 12 m`, góc `54°`, `max |dy/ds| = 1,376`, đảo cù lao tách nước `0,000 m` chồng lấn.
- Chuyển đổi bề rộng `_widthAt(s)` mượt `C¹` (`minW + maxW - base`) giữa đoạn mở `16–17 m`, sông nền `13,5–15 m` và eo `10–10,5 m`.
- Bờ trong cua gắt khóa dưới bán kính cong (`0/0/0` lỗi gập bờ/cát/dải nông), khoảng hở bờ khô giữa các khúc sông không liền kề đạt `+9,7 → +14,3 m`.

### 2.3. Kiểm định tự động & Hội đồng 3 giám khảo độc lập (bản chốt v0.9)

| Giám khảo | Điểm | Trạng thái | Tóm tắt kết quả kiểm định |
| :--- | :-: | :-: | :--- |
| **Giám khảo 1** — Spec, Cơ chế & An toàn | **9,8 / 10** | PASS | `500/500` seed (`3.000` màn) đạt **`0` lỗi** (`0` Blocking, `0` Material, `0` Minor); `0` chồng `bendPush` lên ống xả/đàn vịt; `maxBendPushLat = 1,45 m/s`; lối vịt sau luồng xuôi `≥ 9,00 m`. |
| **Giám khảo 2** — Lộ trình & Hình học 3D | **9,9 / 10** | PASS | `150/150` màn `NullEngine` (`300` tuyến): `0` va chạm thân xuồng 2D xoay, `0` lần tuyến chính lấn vào dải cát nông `1,5 m`, `0` rò rỉ tài nguyên khi tải lại màn. |
| **Giám khảo 3** — Nhịp độ, Chống lặp & Thời lượng | **9,7 / 10** | PASS | `500/500` seed đạt `0` lỗi đủ cơ chế/đơn điệu/thời lượng; dự toán lần đầu **`70,8–86,3 phút`** (`64,5 phút` đi sạch, lệch cộng dồn `0 s`). |
| **Trung bình Hội đồng v0.9** | **9,80 / 10** | **ĐẠT** | Đạt chuẩn `≥ 9,5/10`, không còn tồn đọng Blocking hoặc Material. |

Xem toàn bộ nhật ký 4 vòng đánh giá tại [Nhật ký đánh giá Hội đồng](history/council-review-log.md).

---

## 3. Ghi chú minh bạch về phạm vi

- **Dự toán thời lượng:** Khung `70,8–86,3 phút` là **dự toán từ mô hình toán học theo băng tốc độ** (tốc độ nền `3,80 m/s`, giảm tốc từng cơ chế, dừng trạm và giả định thử lại trên chặng dài), chưa qua đo thực nghiệm với cặp người chơi thật. Nếu tốc độ thực tế giảm xuống `~2,7 m/s` hoặc mắc cạn nhiều hơn dự kiến, tổng thời lượng có thể vượt `90 phút` và cần hiệu chỉnh qua playtest.
- **Vai trò của [`src/map/scene.js`](../../src/map/scene.js):** Là bản minh họa 3D hình học và lộ trình tuyến sông (không chứa vật lý thủy động lực, va chạm thời gian thực hay mạng co-op). Lớp gameplay và giao diện thực tế sẽ tích hợp trực tiếp dữ liệu từ [`src/map/levels.js`](../../src/map/levels.js).
