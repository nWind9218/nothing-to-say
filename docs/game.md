# Bản chơi hai người trên trình duyệt

Hai người vào chung một phòng qua link, một người cầm chèo, một người cầm máy, chở Khoa qua bến tập và sáu màn. Luật và số liệu lấy từ đặc tả v0.5 và Map v0.10 trong [danh mục nguồn](README.md). Cảnh sông dùng [gói Rạch dừa Bến Tre](../src/environment/README.md) cho cả sáu màn.

## Chạy

Cần Node 18 trở lên và trình duyệt có WebGL2, chuột hai nút.

```powershell
npm install
npm run play
```

Mở `http://127.0.0.1:4200/`. Để hai máy cùng mạng nội bộ chơi với nhau, chạy `npm run play:lan` rồi mở địa chỉ LAN in ra. Tạo phòng từ địa chỉ đó thì link mời mới mở được trên máy kia.

| Biến môi trường | Ý nghĩa |
| :--- | :--- |
| `PORT`, `HOST` | Cổng và địa chỉ nghe, mặc định 4200 và 127.0.0.1 |
| `ORIGIN` | Danh sách nguồn được mở WebSocket, cách nhau bằng dấu phẩy. Bỏ trống thì chỉ nhận cùng nguồn |
| `ROOM_SECRET` | Khóa ký mã phòng. Bỏ trống thì đổi sau mỗi lần khởi động |

Bản đưa ra Internet cần đặt sau một cổng HTTPS có chuyển tiếp WebSocket.

## Điều khiển

| | Điều hướng (mũi) | Điều tốc (đuôi) |
| :--- | :--- | :--- |
| Con trỏ | Hướng chèo, phía sau là chèo lùi | Chỉ để gọi bạn nhìn. Không lái |
| Bấm trái | Chèo thẳng để đẩy xuồng, chèo chếch để vừa đẩy vừa quay, chèo lùi để hãm | Hạ hoặc nhấc chân vịt |
| Giữ phải | Chống chèo | Lên ga. Chân vịt đẩy thẳng theo thân xuồng |
| Kết hợp | Giữ phải rồi bấm trái để đẩy | Máy chết: giữ phải, giật chuột 4 lần |

Chuột giữa hoặc Q để gọi bạn nhìn vào con trỏ, giữ lâu là xin đi chậm. Space thay chuột phải. Esc tạm dừng. F3 xem số hình mỗi giây, lệnh vẽ và độ trễ.

Phòng mới chọn Bến tập. Các bài theo vai hướng dẫn điều khiển, đẩy khỏi cát bên phải, hãm xuồng vào trạm, phối hợp ở cua trái R30 (người cầm máy giảm ga hoặc nhấc chân vịt, người chèo quay mũi) và lách hai lối phao. Tập giữ 2–2,5 m/s theo bờ. Chậm xuống tối đa 1 m/s trong trạm hoặc bến đến. Xem [hướng dẫn chơi](huong-dan-choi.md) và [đoạn làm quen của màn 1](map/mechanics-and-parameters.md#chặng-làm-quen-và-đoạn-chuyển-màn-1).

## Lực và phối hợp hai vai

Từ ngày 2026-12-25, theo quyết định của chủ dự án, chỉ Điều hướng đổi được hướng xuồng. Điều tốc hạ hoặc nhấc chân vịt, giữ ga và giật dây khi máy chết. Góc máy luôn bằng 0. Lực chèo giữ nguyên.

Đợt ngày 2026-12-24 thay các thông số sau để người chèo có thể đẩy xuồng. Cột Hiện tại là bản đang chơi.

| Thao tác | Trước | Hiện tại |
| --- | --- | --- |
| Chèo tiến và chếch | Lực dọc bằng 0 | 230 N ở 0°, giảm tuyến tính về 0 ở 90° |
| Chèo sang một bên | 250 N từ 20°, tay đòn 2,2 m | 560 N từ 45°, tay đòn 1,75 m. Còn 115 N lực tiến ở 45° |
| Chèo ra sau quá 120° | Hãm 200 N | Hãm 330 N |
| Lái máy | Chỉ có lực đẩy theo ga | Bỏ từ 2026-12-25. Chân vịt chỉ đẩy dọc thân xuồng, tối đa 2.500 N |

Nhịp chèo có lực 0,4 giây, cách nhau ít nhất 0,625 giây. Khi gãy chèo, quạt bằng tay còn một phần tư lực. Đẩy khỏi điểm tựa vẫn là 900 N ở đầu xuồng với tay đòn 2,2 m.

Với vận tốc dọc so với nước `u`, ga `g` và độ nhúng `d`, lực đẩy máy là `T = 2500 g² d max(0, 1 − u/12)` N, hướng dọc thân xuồng. Chân vịt không tạo lực ngang ở đuôi. Khi nhấc hẳn hoặc máy tắt, T bằng 0.

Bạn Máy cầm máy chỉ lo ga, chân vịt và giật dây. Nó nhả ga khi người chèo đang hãm hoặc khi xuồng chạm cát, và ở Bến tập giữ ga thấp. Tốc độ tập mục tiêu là 2,4 m/s.

Bạn Máy cầm chèo giữ hướng bằng chèo và ưu tiên tránh va, tránh cát. Khi máy giữ cả hai ghế, bộ dự báo chọn nhịp chèo và mức ga.

Xem [tiêu chí nghiệm thu](../src/game/BALANCE-BRIEF.md) và [số đo trước và sau](../src/game/CODEX-REPLY.md#cân-bằng-hai-vai--2026-12-24). Các số đo bằng tay lái giả lập chỉ phản ánh những kiểu lái đã thử.

## Mã nguồn

| Tệp | Việc |
| :--- | :--- |
| `src/game/` | Mô phỏng 60 bước mỗi giây, luật thua và thắng, thoại, câu chữ, Bạn Máy. Không dùng ngẫu nhiên ngoài seed |
| `src/net/protocol.mjs` | Gói trạng thái và gói thao tác, dùng chung hai phía |
| `src/server/room.mjs` | Một phòng: sảnh, đếm, chạy, dừng, thua, kết quả. Chạy cả trên máy chủ và trong trang khi tập một mình |
| `src/server/index.mjs` | Tệp tĩnh, WebSocket, mã phòng có chữ ký |
| `web/main.mjs` | Điều phối màn hình, nội suy, xem lại |
| `web/journey.mjs` | Bờ, nước, cây, bến và 20 vật cản, dựng dần quanh xuồng từ gói khung cảnh |
| `web/world.mjs` | Đội trên xuồng, camera, bọt nước, dấu nhắm. Gọi `journey.mjs` để có cảnh |
| `web/hud.mjs`, `input.mjs`, `audio.mjs`, `net.mjs` | Bảng thông tin, chuột, âm thanh tổng hợp, kết nối |

Máy chủ là nơi duy nhất tính vật lý. Máy khách gửi thao tác 60 lần mỗi giây, nhận 30 gói trạng thái mỗi giây và vẽ lùi 100 ms. Riêng động tác tay của chính người chơi hiện ngay khi bấm, không chờ mạng.

## Cảnh sông

- Cảnh và vật lý đọc cùng một tuyến sông theo màn và seed, nên đá, cửa, vịt, trâu, gỗ trôi đứng đúng chỗ va chạm.
- Mỗi đoạn 40 m chia thành nhiều việc nhỏ, làm dần khi xuồng còn cách khoảng 190 m. Đoạn đã qua hơn 130 m được bỏ.
- Phòng gửi trước màn và seed của lượt kế ở sảnh, lúc thua và lúc xem kết quả. Máy khách dựng sẵn trong lúc đó để đếm ngược đỡ khựng.
- Máy yếu tự hạ ba mức: giảm nhịp cập nhật bóng và gương nước, tắt hẳn bóng và gương nước, giảm độ phân giải.

## Kiểm thử

```powershell
npm run game:test
npm run game:test:bots
npm run game:test:balance
npm run game:load -- 30 10
```

`game:test:balance` kiểm luật chỉ Điều hướng lái được: đổi góc chuột của người cầm máy không làm khác một bước nào, trên nước thẳng và trên cả sáu màn với seed 100001 và 777123. P1 vẫn quay được mũi về hai phía.

Bộ này có 20 ca đang để `todo`. Các ca đó cho P1 buông chèo rồi chờ Bạn Máy cầm máy lái giúp. Theo luật mới, không ai lái khi P1 buông chèo nên xuồng mắc cạn hoặc nằm trên cát. Cần chủ dự án chọn cách xử lý.

### Khả năng về bến khi chỉ P1 lái, đo ngày 2026-12-25

Bạn Máy cầm cả hai ghế, đi đường vòng, lực chèo 560 N và tay đòn 1,75 m, 10 seed mỗi màn, tính lượt đầu.

| Màn | Chỉ P1 lái | Luật cũ |
| ---: | ---: | ---: |
| 1, 2, 3 | 10/10 mỗi màn | 10/10 mỗi màn |
| 4 | 9/10 | 10/10 |
| 5 | 7/10 | 10/10 |
| 6 | 9/10 | 10/10 |
| Tổng | 55/60 | 60/60 |

Năm lượt thua đều về bến khi được hồi sinh tối đa bốn lần. Đi thẳng cửa đá thì Bạn Máy về bến 0/12, luật cũ đạt 12/12. Bộ lái cửa đá chưa được chỉnh cho luật mới, nên số này chưa cho biết người chơi có qua cửa được hay không. Chưa đo với người thật.

Mở `/web/two.html` để thấy hai ghế trong một trang với hai kết nối thật. Trong bảng điều khiển trình duyệt, `await two.ready(0, { top: 3.5 })` cho tay lái giả chơi cả hai ghế. Thêm `?lag=120` để giả lập trễ mạng 120 ms.

Mở `/?test=ten` để có `game.scene(...)`, đặt xuồng cạnh một mối nguy trong chế độ tập, và `voyage(...)`, cho máy lái cả hai ghế rồi tua nhanh trọn một màn. Xem [scenes.mjs](../web/scenes.mjs).

## Số đo ngày 2026-12-24 trước đợt cân bằng hai vai

Các số đo dưới đây lấy trước ngày 2026-12-25, khi Điều tốc còn lái được.

Đo trên máy phát triển, AMD Radeon 860M, cửa sổ 1280 × 733. Các dòng về máy chủ và độ trễ đo trước khi đổi cảnh, phần đó không đổi. Chưa đo trên máy khác và chưa có người thật chơi thử.

| Mục | Kết quả |
| :--- | :--- |
| Chạy trọn 6 màn trong trình duyệt, Bạn Máy lái cả hai ghế | về bến 6/6, không thua lần nào |
| Tốc độ hình suốt chuyến | 69–72 hình/giây, 95% khung dưới 25 ms |
| Lệnh vẽ | khoảng 320–370 mỗi khung ở màn 6 |
| Bộ nhớ trình duyệt suốt một màn | 760–870 MB, không tăng dần |
| Dựng sẵn trọn màn 6 ở sảnh | 17 giây rảnh |
| Khung dài hơn 70 ms khi đã dựng sẵn | 3 lần trong màn 3, dài nhất 162 ms |
| Khung dài khi bấm chạy ngay, chưa kịp dựng sẵn | 4–12 lần quá 100 ms mỗi màn, dài nhất 339 ms |
| Máy chủ, 30 phòng (60 người) | 43% một nhân, 90 MB bộ nhớ |
| Khoảng cách gói, p50 và p99 | 33 ms và 50 ms |
| Băng thông xuống mỗi người | 60 kbit/s |
| Bấm chuột tới khi thấy tay mình động, mạng trễ 120 ms | khoảng 25 ms |
| Bấm chuột tới khi bạn kia thấy, mạng trễ 120 ms | khoảng 330 ms |
| Mô phỏng dòng v0.10, 6 màn × 2 seed, đường vòng | thắng 48/48 chuyến qua bốn lượt |
| Mô phỏng dòng v0.10, 6 màn × 2 seed, cửa chính | 82/84 chuyến ba sao qua bảy lượt. Hai chuyến cạ trụ ở màn 1 khi máy bận, vì Bạn Máy tính đường theo thời gian thực |

Suy ra khoảng 60 phòng cho mỗi nhân. Mọi phòng nằm trong bộ nhớ của một tiến trình, nên muốn đông hơn phải chạy nhiều máy chủ và định tuyến theo mã phòng. Phần đó chưa làm.

## Khác với đặc tả

- Chưa bù trễ 0,25 giây cho cú chống chèo.
- Hai ghềnh ở màn 4 và 6 mạnh hơn −5,04 m/s do cộng dòng kế bên. Xem [trạng thái](STATUS.md#kiểm-chứng).
- Khi mạng rớt, phòng dừng rồi chạy tiếp từ bước đang dở. Mạng khựng ngay trước lúc thua thì về trạm và không tính lần thua. Chưa tua lại trạng thái.
- Gói trạng thái là mảng JSON, khoảng 250 byte, thay cho gói nhị phân.
- Chưa có màn Giật thử. Ngưỡng giật chỉnh tay trong Cài đặt.
- Chiều xoáy là lựa chọn khi dựng, đặc tả không ghi.
- Chưa rà pháp lý phát hành game tại Việt Nam. Chỉ dùng để chơi thử kín.
