# Vật lý xuồng và dòng chảy

| File | Vai trò |
| :--- | :--- |
| `boat-physics.js` | Lõi mô phỏng, chạy trong Node và trình duyệt, không cần Babylon.js |
| `scenarios.js` | 20 kịch bản kiểm chứng và lượt chạy liền mạch ba chặng |
| `evidence.html` | Xem trực tiếp có camera xoay 360°: `evidence.html?m=rock`, `?m=tour1` |

## Dùng trong game

```js
const P = NTS.physics;                         // hoặc require('./boat-physics.js')
const level = MAP_DATA.levels[2];              // màn bất kỳ trong 6 màn
const sim = new P.Sim(level, { from: 620, s: 640, y: 0, v: 3, throttle: 0.4 });

// mỗi khung hình, chạy đủ số bước 1/120 giây
sim.step(P.DT, { throttle, dip, tiller, side, brake, brace });
```

- `from` là điểm gốc toạ độ thế giới. Dùng cùng số với chặng của `NTS.createEnvironment` để hình khớp vật lý.
- Lệnh: `throttle` 0..1, `dip` 0..1 (dìm chân vịt), `tiller` −1..1 (dương là quay phải), `side` −1..1 (mái chèo đẩy mũi), `brake` 0/1, `brace` (chống chèo).
- Đọc ra: `x, z, psi, s, y, speed, shock, heat, anger, hull, probes, engine, paddle, guest, over`, và `events`.
- Chỉ hỏi dòng nước: `P.flow(new P.River(level, 0), s, y, () => true)` trả về `u` (dọc, dương là xuôi) và `l` (ngang, dương là về bờ trái), đơn vị m/s.

## Mọi cơ chế đang có trong lõi vật lý

Thông số đọc từ `level.features` của Map v0.10, nên áp dụng cho cả 6 màn.

### Dòng chảy

| Cơ chế | Loại | Tác động |
| :--- | :--- | :--- |
| Dòng nền | `level.baseFlow` | 0,7 m/s xuôi dòng, bằng 0 ở bến và trạm |
| Dòng cua đẩy bờ | `current` (`bendPush`) | Đẩy ngang 1,61–2,03 m/s ra bờ ngoài |
| Dòng xiên | `current` (`lateral`) | Đẩy ngang 1,68 m/s vào bãi cạn |
| Ngược dòng | `current` (`longitudinal`) | −1,68 m/s |
| Ghềnh ngược | `rapid` | Lõi −5,04 m/s, thay cho dòng nền |
| Luồng xuôi | `boost` | Cộng 4,2 m/s, dốc 10 m hai đầu |
| Ống xả | `pipe` | Đẩy ngang 2,1 m/s trong 6 m. Ở trong 4 m quá 0,5 s: Giận +25 |
| Cửa gắt | `gate` | Dòng ngang 1,4 m/s chống hướng lách |
| Xoáy | `vortex` | Hút 1,12 m/s, xoáy tối đa 4,2 m/s. Trong 5 m quá 8 s là F3, vào lõi 1,5 m là F7 |

### Vật cản

| Cơ chế | Loại | Tác động |
| :--- | :--- | :--- |
| Đá ngầm | `rock` | Va cứng. Từ 1,5 m/s nứt, từ 2 chết máy (C3), từ 3,5 vỡ (F2). Sốc trên 3 m/s: khách rơi (F1). Chống chèo trừ 2 m/s |
| Hàng đá cửa gắt | `gate` | Va cứng, hai khe 3 m lệch 6 m |
| Trâu ngầm | `buffalo` | Va cứng trong 4 s nổi, đi qua được trong 3 s lặn |
| Gỗ trôi | `log` | Va cứng, quét ngang chu kỳ 12 s |
| Đàn vịt | `ducks` | Né 1,2 m/s sau 0,4 s khi xuồng cách 4 m. Tông từ 1 m/s là chết, Giận +15, chết 3 con là F4 |
| Bãi cạn, dải cát | `shoal`, hai bờ | 21 điểm dò đáy. 13 điểm trên cát và dưới 0,5 m/s trong 1 s là F5. Chân vịt cày cát là C2 |
| Eo hẹp | `narrow` | Bóp bề rộng sông |
| Trạm nghỉ | `rest` | Dừng 2 s: sửa thuyền, nhận chèo, Giận −25 |
| Phao mềm, lục bình, lưới, bè chuối | `softGate`, `hyacinth`, `net`, `raft` | Vô hại, không có lực |

### Thời tiết

| Cơ chế | Loại | Tác động |
| :--- | :--- | :--- |
| Gió xiên | `wind` | Lực ngang 75–135 N, tăng dần trong 3 s |
| Mưa | `rain` | Không có lực. Giảm tầm nhìn là phần hình, do game xử lý |
| Sóng | `waves` | Không có lực và không gây sốc. Xuồng nhấp nhô là phần hình |

Máy nóng: `14 × ga² − 5` mỗi giây khi ga trên 20%, nguội 12 mỗi giây khi ga thấp hơn; đủ 100 thì chết máy (C1). Giận đủ 100 là F8.

Chưa làm: giật máy khởi động lại, khách bám mạn và leo lên, chèo đẩy khi mắc cạn, mắc cạn một phần (7/21 điểm).

## Lệnh

```bash
npm run physics:check    # 49 phép đo và lượt chạy liền mạch
npm run physics:flow     # quét dòng chảy trên đủ 12 km
npm run physics:record   # quay video, cần Chrome và ffmpeg
```

Nguồn từng hệ số và phần giả định: [báo cáo kiểm chứng](../../docs/physics/boat-physics-evidence.md).
