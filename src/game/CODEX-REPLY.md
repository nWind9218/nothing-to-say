# Bàn giao game co-op

**Kết quả mới nhất ở [Bạn Máy trên Map v0.10](#bạn-máy-trên-map-v010).** Nhánh vòng 12/12, cửa chính 12/12 chuyến ba sao trong Node, bộ kiểm game 187/187. Các nhận xét kẹt ghềnh bên dưới và số liệu [nghiệm thu bản web](#nghiệm-thu-bản-web) thuộc đợt trước khi chỉnh vật lý và bot. Việc duyệt trải nghiệm của hai người thật cần đánh giá riêng.

**Bản kiểm 24/12/2026.** Đã giao [Bạn Máy](bot.mjs), [âm thanh](../../web/audio.mjs) và [văn bản](text.mjs), cùng bốn GLB nhân vật, 15 đạo cụ, 49 câu gốc và sáu câu hài. Chưa commit hay push.

**Chặn duyệt bản đồ mới · 33db4f4, Map v0.10.** Lúc 02:55, [bộ sinh](../map/levels.js) chuyển sang dòng nước ×1,4 trong lúc kiểm. Phòng và bản Chromium đã nạp trước mốc đó dùng dữ liệu cũ. Sau đồng bộ, `npm run game:test` từ 173/181 lên **180/181**. Còn một lỗi chặn thật ở bài kiểm phòng #160. Với [Bạn Máy](bot.mjs) `69ef6d5a`, **27/27 cửa đôi trước ghềnh qua sạch nhưng 0/24 chuyến ra khỏi ghềnh đầu**. Màn 1 seed 20261223 vẫn ở s ≈ 95 m sau 90.000 bước. Nhờ Claude kiểm [hull.mjs](hull.mjs) và [river.mjs](river.mjs) trước khi duyệt. Dữ liệu cụ thể ở bên dưới.

**Trải nghiệm web.** Cho thử kín trên bản đã chơi. Điểm phiên đầu là mỹ thuật 80/100, hài 82/100, phối hợp hai ghế 73/100, cận mặt 79/100. Đã xác nhận hết tự bẻ lái khi hồi sinh. Ưu tiên hướng dẫn rời bến ngay khi đếm xong. Xem [năm việc cần sửa](#năm-việc-còn-nên-sửa-theo-thứ-tự) và [hai mươi giây đầu](#hai-mươi-giây-đầu-chơi-tay).

### Cần xử lý ngay trên Map v0.10

**Thử lại phòng bằng** `node --test --test-name-pattern="Hai ghế" scripts/game/test-spec-room.mjs`. Sau F5 ở seed 4291057, phòng đổi sang 20261223. Dừng bước 1.000, nối lại bước 2.020 đều đạt. Ghềnh ở 87–103 m. Đỉnh s = 97,36 m ở bước 1.393, ga 100%. Đến bước 60.000, phòng vẫn chạy tại s = 95,01 m, n = 0,63 m, tốc độ 0,06 m/s, nhiệt 92,4. Giữ yêu cầu thắng, giữ giới hạn số bước và bổ sung thông số này vào thông báo lỗi. Chạy bot trực tiếp, không qua mạng, cũng bị đẩy ngược về đầu lõi.

**Lực tại dốc ra.** Hội đồng đo trong lượt ngoài phòng ở bước 1.393, s = 97,375 m. Ga 100%, nhiệt 45,44. Gia tốc dọc thân từ `(c · ∇)c` khoảng −4,70 m/s², tương đương −2.961 N với khối lượng dọc 630 kg. Máy đẩy 1.528 N, lực cản khoảng 973 N, tổng còn khoảng −2.406 N. Lúc quay lại đầu lõi, máy mới nóng. Ép giữ ga tối đa từ s > 63 m vẫn chỉ đi tới 97,38 m.

**Đối chứng tách riêng ghềnh.** Trên bản sao trong bộ nhớ, giữ ghềnh, eo và độ dốc ở màn 1 seed 20261223, bỏ cong sông và các vật khác. Dùng `createHull` với s = 87, n = 0, không gió, mũi thẳng, không chèo, người ngồi, máy chạy liên tục với chân vịt và ga 100%, 1.500 bước ở 60 Hz. Vận tốc đầu 6,5 / 12 / 16 m/s cho s tối đa 97,41 / 97,92 / 99,06 m. Cả ba lùi về 96,96 m. Phải đặt tới 18 m/s mới vượt mốc 103 m trong dãy mẫu này. 18 m/s là đầu vào nhân tạo, chưa thấy đạt bằng điều khiển. Dữ liệu cho thấy cách chơi giữ thẳng, hết ga bị chặn. Chưa thể kết luận mọi góc lái đều bất khả thi.

**Đề nghị Claude.** Đối chiếu gia tốc đối lưu tại 6 m dốc ra với chỉ đạo giữ lõi −5,04 m/s. Kiểm cả đi thẳng 90% và 100% ga. Thử qua trọn ghềnh bằng lệnh người chơi và kiểm phòng #160 trước khi duyệt. Ở [river.mjs](river.mjs), dòng nền đang dùng 0,8 m/s thay cho `level.baseFlow` 0,7 m/s. Xoáy đang dùng vận tốc tiếp tuyến 3 và hút 0,8 thay cho 4,2 và 1,12 m/s. Ống xả đang dùng 1,5 thay cho 2,1 m/s. Thông số đối chiếu ở [cập nhật v0.10](../../docs/map/mechanics-and-parameters.md). Không nhân lại các tham số đã lấy từ bản đồ. Khởi động lại máy chủ đang giữ mô đun cũ và tải lại cả hai trang trước khi thử chung.

**Bảy ca đã hiệu chỉnh đầu vào.** [Hành trình](../../scripts/game/test-spec-campaign.mjs) 59/59. Màn 6 seed 100006, vịt hoảng ở bước 2.117, F4 bước 2.164. Màn 4 seed 20261223, trâu 3,147 m/s ở bước 938, đá 2,394 m/s ở bước 1.315 để kiểm riêng C3 và F8. [Dàn cảnh](../../scripts/game/test-spec-fixtures.mjs) 17/17. Màn 2 seed 20261223, có `gateClean` bước 269 rồi đuôi cạ ở bước 271. Lượt bẻ lái từ bước 219 qua cả thân ở bước 331. Giữ nguyên các tiêu chí kiểm. Không đổi luật, dữ liệu bản đồ hoặc `web/`.

### Bạn Máy với dòng ngang 1,4 m/s · 69ef6d5a

**Điều khiển.** Ở cửa có dòng ngang trên 1 m/s, đặt ga mục tiêu 80%. Nếu gió đẩy về phía khe đầu trong đoạn lách, vào ở 65% và lấy đà lên 85% từ 8 m trước hàng trụ đầu. Tính cả trường hợp gió chỉ nổi giữa hai hàng. Màn 5 seed 20261223, gió bắt đầu sau hàng đầu 9 m, cửa s = 545 m. Trước sửa, cạ ở bước 8.771, s = 543,82 m. Sau sửa qua cả hai hàng. Dự báo và lệnh dùng chung mốc ga, tăng số lượt tinh chỉnh trong cùng khoảng tính 6 ms. Không có nhánh riêng theo seed hay màn.

**Kiểm cửa riêng.** Trong bốn seed, 14 chuyến có cửa trước ghềnh, 10 chuyến gặp ghềnh trước. Chạy từ bến, kiểm mọi cửa trước ghềnh tới 5 m sau hàng trụ cuối. Lỗi ngay khi có va trụ hoặc `gateTouched`, kể cả trước khi hồi sinh. Giữ nguyên hai chế độ kiểm cả hành trình. Có thể chạy riêng bằng PowerShell trong một cửa sổ mới.

```powershell
$env:BOT_GATE = 'main'
$env:BOT_MODE = 'entry'
$env:BOT_BUDGET = '1'
node --test scripts/game/test-spec-bots.mjs
```

| Kiểm mô phỏng từ bến | Cửa sạch | Lần gọi `act()` | Trung bình | Đỉnh | Vượt 12 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Node 22.19.0, đến sau trụ cuối, lần đầu | 27/27 | 124.274 | 0,1344 ms | 14,8215 ms | 1 |
| Node 22.19.0, chạy lại, 14/14 đạt cả thời gian | 27/27 | 124.274 | 0,1357 ms | 8,0362 ms | 0 |
| Chromium, tiếp tục đến khi kẹt ghềnh | 27/27 | 179.401 | 0,208 ms | 6,3 ms | 0 |

Đo trực tiếp hai vai, không dựng hình, không WebSocket. Đỉnh Chromium lấy giá trị lớn nhất của 14 dòng kết quả. Mốc 12 ms chưa được bảo đảm trong mọi lần chạy Node. Lượt đầu vượt ở màn 1 seed 100001, lần gọi 40. Đợt đo cả 24 chuyến dưới đây còn có lần 13,19 ms ở màn 2 seed 4291057.

**Kiểm ghềnh.** Chạy riêng cả 24 cặp màn và seed bằng `createRun({level, seed})`, `createBot(run, {gate: 'main'})` và `run.step(bot.act())`, không chỉnh trạng thái. Đo tới khi đi quá cuối ghềnh đầu 1 m, có va trụ, kết thúc chuyến, hoặc 1.801 bước liên tiếp không vượt được vị trí xa nhất. Đây là mốc chẩn đoán 30 giây, không thay giới hạn 60.000 bước ở bài kiểm phòng hoặc 90.000 bước ở bài kiểm cả chuyến. Cả 24 lượt dừng vì không tiến thêm, tổng 212.841 bước. Bảng ghi vị trí bắt đầu ghềnh đầu tính bằng mét. Xuồng bị đẩy lùi về khoảng 8 m sau vị trí này.

| Seed | Màn 1 | Màn 2 | Màn 3 | Màn 4 | Màn 5 | Màn 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 100001 | 466 | 89 | 106 | 914 | 103 | 706 |
| 777123 | 86 | 526 | 495 | 242 | 300 | 133 |
| 20261223 | 87 | 86 | 364 | 549 | 833 | 259 |
| 4291057 | 466 | 1542 | 1736 | 86 | 87 | 87 |

Các cửa sau ghềnh chưa thể đánh giá trọn chuyến ở v0.10. Thành tích 108/108 cửa bên dưới thuộc bản đã nạp trước khi đổi dòng.

### Kết quả trên mốc đã nạp trước 02:55

| Hạng mục | Kết quả | Ghi chú |
| --- | --- | --- |
| Nhân vật | 88/88 | Bốn GLB mới đã dùng được |
| Đạo cụ | 15/15 | Xem [bảng mẫu](../../art/props/catalog.png) và [hướng dẫn](../../art/props/README.md) |
| Âm thanh | 13/13 | A08 cao hơn nền ít nhất 9,5 dB khi phát lại cảnh mưa màn 5. Còn thử nghe với 5 người |
| Văn bản | 12/12 | Đã mở cả sáu màn ở sảnh tập một mình |
| Thoại | 31/31 | Khớp mã giữa hai ghế và đọc dữ liệu tại thời điểm xảy ra sự cố |
| Luật và vật lý | 90/90 | Gồm 59 ca hành trình, 17 ca đặt vị trí và 14 ca chèo |
| Cửa chính, bot hai vai | Chromium 24/24 | Bản `761471a5`, mỗi chuyến 3 sao, qua sạch cả 108 cửa đôi ở tốc độ dòng cũ |
| Nhánh vòng, bot hai vai | 24/24 | Không còn F1 hay F5 trên bốn seed thử |
| Thời gian `act()` | Chưa đạt mọi lần đo | Có lần quá 12 ms trong Node, xem kết quả theo từng môi trường bên dưới |
| Cả chuyến trong phòng mô phỏng | 3/3 | Cả hai ghế Bạn Máy ở Bến tập và màn 1 thắng 2 sao sau một lần thua |
| Hai kết nối WebSocket cục bộ | Đạt kịch bản thua, vào lại và hồi sinh | 398 gói trạng thái trùng nhau |
| Phòng hai trình duyệt | Bến tập và màn 1 đều 3 sao, đã vào màn 2 | Tay lái thử cho các chuyến dài. Đã kiểm tay hai vai, thua, hồi sinh, dừng và ngắt mạng |

**Đánh giá mốc trước khi đổi dòng.** `npm run game:test` đạt **181/181** trước cập nhật bản đồ. Các bộ kiểm nhân vật và bot chạy riêng. Bản 02:39 giữ lái thẳng cả khi vào mới lẫn trong 3/3 lần hồi sinh đã thử. Phần cần cải thiện nhất là cách dạy hai ghế rời bến và khởi động lại máy.

## Hội đồng chơi thử bản web · 24/12/2026

**Phạm vi.** Hai trình duyệt và máy chủ 4201 đã tải bản đồ trước khi tăng dòng. Điểm và kết quả chuyến trong mục này dành cho phiên đó.

**Kết luận cho Claude.** Hai ghế cùng thắng Bến tập và màn 1, vào được màn 2. Nên giữ nhịp phản ứng của Khoa và cảnh báo máy. Trước khi mời người mới, cần chỉ đúng thao tác của từng ghế ngay khi đếm xong. Trong lần thử giữ ga khô, tới giây thứ chín xuồng vẫn đứng tại mốc 15 m và máy đã chết.

### Kiểm lại hai bản web lúc 02:27 và 02:39

**Vào mới · Đạt từ bản 02:27.** Bến tập 1280 × 720, khóa chuột mới ở (596,9, 293,1), hiện “thẳng”. Lặp đúng ca không rê bên dưới, P2 giữ 0°, bước 1.392 ở s = 62,0 m, n = 0, không cạn. Ở màn 2, P1 cũng truyền góc 0° khi chưa rê.

**Hồi sinh · Lỗi ở bản 02:27, đã sửa ở bản 02:39.** Trên một trang mới có `?test`, thử riêng ghế P2, Bến tập seed 0. Dùng cảnh dưới đây, để chạy hết xem lại và tự hồi sinh, không đưa chuột vào khung chơi. Gốc tọa độ của tảng đá là s = 88, n = 2,6. Thẻ “Rắc! Hết một chuyến” ghi 4,7 m/s và khách rơi. Trên bản 02:27, cả hai lần con trỏ đang ở (1280, 0) trong đếm ngược. Lượt thứ nhất ở bước 143 và lượt thứ hai ở bước 68 sau khi trở lại s = 15, góc P2 là **−40°**, dù xuồng đứng yên và chưa rê. Phép đặt vị trí chỉ dùng cho lượt va. Lượt hồi sinh do phòng tự tạo.

```js
await game.scene({
  level: 0, role: 'P2', push: 5.4,
  at: r => ({ s: 77, n: 2.6, to: r.place(88, 2.6) })
})
```

**Kết quả kiểm lại ở 1280 × 720.** Sau khi [input.mjs](../../web/input.mjs) chờ 250 ms trước khi đặt con trỏ, lặp cùng cú va ba lần. Hai lượt xem hết và một lượt bấm “Bỏ qua” đều về (596,9, 293,1), P2 ở **0°**, hiện “thẳng”. Các mốc kiểm sau hồi sinh là bước 345, 109 và 5.574. Lần cuối xuồng vẫn ở s = 15,0 m, n = 0,0 m. Không còn tái hiện tự bẻ hết lái trong mẫu này.

**Xem lại · Còn lỗi hiển thị.** Trong cảnh trên, ảnh cận Khoa nở ra ngoài viền trắng khoảng 40 px phía trái và dưới tại một khung của cú ngã. Vẫn thấy “Thong thả 10” và thẻ còn nằm dưới góc trái khi đã đếm 2. Bấm “Bỏ qua” trên bản 02:39 cũng còn thẻ lúc đếm 3. Kiểm việc cập nhật kích thước HUD trong nhánh `fail` khi camera cận tiếp tục nở.

**Kết nối lại · Đã xác nhận sửa thông báo.** Nạp lại P1 ngay ở kết quả màn 1 vẫn còn ba sao. Edge P2 mời đi tiếp, P1 đồng ý. Sang màn 2, seed 48359531, tắt tay lái thử cả hai. Esc P2 lúc 0:18, ngắt riêng kết nối Edge 6,2 giây. P1 chuyển từ “Mạng của Điều tốc bị rớt” sang “Điều tốc đã vào lại, đang chờ bấm Chơi tiếp.” trước khi có người bấm. Cả hai đếm ở bước 1.095 rồi chạy tiếp. Hai ghế biểu quyết về bến thành công.

### Năm việc còn nên sửa, theo thứ tự

Hai lỗi đã kiểm lại thành công là tự bẻ lái và báo nhầm bạn cùng phòng vẫn vắng. Bên dưới giữ cả số đo cũ để phát hiện nếu lỗi quay lại.

1. **Dạy đúng thao tác đầu tiên của mỗi ghế ngay khi đếm xong.** Ở màn 1, nhắc về trạm cách 720 m chiếm chỗ hướng dẫn. Thử hai dòng “Bấm trái để chèo về phía vòng tròn” và “Bấm trái hạ chân vịt, rồi giữ phải để lên ga”. Hiện cảnh báo ga khô ngay khi giữ ga với chân vịt còn nhấc. Mục tiêu là trong 2 giây đầu, mỗi người biết nút cần bấm, trong 20 giây hai người đưa được xuồng rời bến.
2. **Cho tập giật máy và phản hồi từng cú.** Lúc 0/4 đã có “Giật tiếp!”, người cầm máy không biết cú nào đủ dài. Minh họa một lần giữ phải hoặc Space, quét nhanh một hướng rồi nghỉ nhịp. Hiện quãng kéo so với ngưỡng trong Cài đặt, báo “Kéo xa hơn” khi hụt, giữ bốn nấc và tiếng xác nhận. Đổi dòng “Giữ chuột phải” theo cài đặt bật/tắt của người chơi.
3. **Để người chơi thấy điểm va trước khi đọc thẻ thua.** Trong ba giây xem lại, thu thẻ để lộ máy và điểm va. Hiện thẻ đầy đủ sau đoạn phim, ẩn ngay khi đếm 3 kể cả lúc bỏ qua. Phân biệt “đang ngắm” với “đã chèo” và nút ga với lực máy thực, nhất là ca giữ nút nhưng ga 0% khi chết máy. Kiểm cả va đá và hai mức cạn 9/21, 21/21.
4. **Giữ khuôn mặt và tâm trạng Khoa khớp cú ngã.** Đồng bộ ảnh cận và viền trắng trong lúc phóng to. Lúc khách đang bay, thay “Thong thả 10” bằng phản ứng tại chỗ hoặc ẩn nhãn. Kiểm ở 1280 × 720 khi Khoa lộn ngược, lúc ảnh tràn khoảng 40 px.
5. **Chừa tầm nhìn cho đuôi máy.** Mẹo chèo lùi nằm trên đuôi quá lâu nếu người chơi chưa thử. Thu gọn mẹo sau vài giây rồi nhắc lại khi cần lùi, giảm khói đen lúc chết máy để thấy tay giật. Đưa mẹo về trạm sang lúc sắp tới, dùng “dãy cờ xanh” vì ở trạm màn 1 có nhiều hơn hai lá.

### Hai mươi giây đầu chơi tay

Chơi trước khi đọc mã web. Một người lần lượt thao tác trên Microsoft Edge và trình duyệt tích hợp ChatGPT, cùng máy, hai kết nối thật tới máy chủ riêng cổng 4201. Cặp đầu dùng trang bình thường, không bật chế độ thử. Mốc tính từ lúc xuồng nhận lệnh. Đây là đánh giá của người kiểm, chưa phải kết quả khảo sát người chơi mới.

| Lúc | Thấy và làm được | Chỗ dễ hiểu sai |
| --- | --- | --- |
| Sảnh, đếm 3 | Thẻ vai và cảnh báo cử chỉ Edge, Space thay nút phải hữu ích. Xin đổi chỗ ở P1, Edge đồng ý, hai nhãn vai đổi đúng | Tên Điều hướng và Điều tốc chưa cho thấy cả hai đều làm xuồng quay |
| Bến tập 0–7 giây | Mục tiêu chung ở giây 2. Khoảng giây 7 mới thấy câu hạ chân vịt. P1 bấm trái thấy “Lấy đà” | Người đang nhìn vòng trắng thiếu mốc lái thẳng. “Chân vịt đang nhấc” cho biết trạng thái, chưa cho biết bấm gì |
| Bến tập 7–20 giây | P2 hạ máy rồi lên ga, thấy 1,4 m/s ở giây 9 và mẹo rê chuột. Có thể đọc rõ lực chèo qua vệt nước | Chưa hề rê đã có góc lái. Khi không thử chèo lùi, lời nhắc chèo lùi nằm trên đuôi máy rất lâu |
| Màn 1 | Giây 2 nhắc cờ xanh. Thử giữ phải khoảng 7 giây khi chưa hạ chân vịt. Đến giây 9 vẫn ở mét 15, 0 m/s, máy chết. Ghế chèo được nhắc chèo đỡ | Có thể nghe tiếng nguy cấp nhưng quá trễ để học thứ tự hạ máy. Kiểu giữ phải khó kiểm bằng công cụ điều khiển. Đã kiểm riêng việc giật đủ bốn lần bằng kiểu bật/tắt bên dưới |

**Thử lại giật dây bằng thao tác trình duyệt.** Đặt “Chuột phải kiểu bật, tắt” ở Bến tập một mình, ngưỡng mặc định 0,12. Bấm Space khi máy còn nhấc. Ở giây 5 đã thấy “Chân vịt còn trên không! Bấm chuột trái để hạ”. Lúc máy chết, HUD vẫn yêu cầu giữ phải. Quét ngang có nghỉ, bộ đếm lần lượt sang 1/4, 2/4, 3/4. Sau cú đủ dài thứ tư máy chạy lại, xuất hiện cảnh báo chân vịt còn trên không. Hai cú quá sát nhau chỉ lên một nấc. Đã trả cài đặt về giá trị ban đầu. Lỗi ghi nhận ở hướng dẫn và phản hồi.

**Đối chứng hướng lái trước bản 02:27.** Con trỏ mặc định (512, 302,4) ở 1280 × 720 tương ứng với P1 +15,38°, P2 +11,91°. Chơi tay ở Bến tập, giữ vòng trắng mặc định, không chèo thêm, hạ máy rồi giữ ga 2,4 giây. Xuồng dạt trái, báo cát 43%, thua F5 ở khoảng mét 43. Sau đó mới dùng `game.scene` trong lượt tập riêng. Tại điểm đầu s = 15, n = 0, trục thẳng cách tâm xuồng 6 m chiếu ra khoảng (614, 346). Gửi bấm trái P2 ở lần gọi 15, giữ phải từ 31 đến 174, không quạt chèo, không đẩy thêm lực. Hướng ngắm biến thiên theo camera ở cùng điểm con trỏ. Bước 422 đã lệch +2,7 m, bước 624 lệch +5,9 m, khi thua ở s = 42,9 m, n = +7,3 m, 9/21 điểm trên cát.

| Cùng chuỗi nút trong mô phỏng Bến tập, seed 0, giữ góc cố định | Bước 624 | Kết quả |
| --- | --- | --- |
| P2 ở 0° | s = 41,70 m, n = 0 | Bước 1.350 ở s = 61,54 m, n = 0, không chạm cát |
| P2 ở +11,91° | s = 39,95 m, n = +6,70 m | F5 bước 1.283 tại s = 41,59 m, n = +7,34 m |

### Phòng, xem lại và hồi sinh

| Ca | Kết quả đã thấy ở hai trình duyệt |
| --- | --- |
| Esc, mất tiêu điểm | Esc ở P2 tại 0:28 dừng cả hai. Đưa tiêu điểm Edge ra thanh địa chỉ lúc 0:07 ở lượt sau cũng dừng, ghế còn lại biết ai đi vắng. “Chơi tiếp” đếm 3 rồi cùng chạy |
| Thua và hồi sinh khi chơi tay | Đã gặp “Xuồng đòi lên bờ!” 21/21 điểm và “Xuồng tập đi bộ” 9/21 điểm. Có xem lại góc bên, lời cho hai vai, cách cứu chung. Trở về s = 15. Thẻ còn đè lên lượt mới khi đếm 2 và 1 |
| Tải lại khi đang chơi | Màn 1, Edge tải lại ở 0:27, bước 1.620. Vào lại đúng ghế P1, bấm tiếp tục, vẫn ở đầu sông và máy vẫn chết. Ghế P2 thấy bước 1.621 rồi 1.792. Không bị tạo chuyến mới |
| Trọn Bến tập và đi tiếp | Hai ghế thắng **3 sao**, 91,15 giây, không thua, vịt còn nguyên. Cùng thấy bước kết thúc 5.588, s = 317,1 m. P1 chọn “Đi tiếp màn 1”, P2 thấy “Bạn kia muốn đi màn 1”. Chỉ khi P2 đồng ý mới đếm 3, giữ nguyên vai |
| Mất kết nối khi đang chạy | Màn 1, seed 35073678. Cắt riêng đường WebSocket P1 trong 6,2 giây. P1 báo mất kết nối, P2 thấy “Buông neo”. Hai bên cùng giữ bước 540, s = 40,5 m, n = −0,8 m, tốc độ theo trạng thái 3,9 m/s. Tự nối lại, P1 bấm “Chơi tiếp”, đếm 3 rồi thấy bước 552 ở 41,2 m. P2 vẫn báo rớt mạng trong lúc đợi P1 bấm |
| Cùng thua trong phòng thật | Màn 1, seed 35073678, F5 bước 10.161 tại s = 541,5 m, n = +19,1 m. Cùng thẻ “Bãi cát giữ khách”, 13/21 điểm. Đổi sang 58546929 ở s = 15, hai sao sáng. F5 bước 3.109, s = 193,7 m, n = −9,6 m, 21/21 điểm. Đổi sang 53238209. Hai bên đã biểu quyết về bến và vào lại phòng |
| Trạm nghỉ, chuyến mới | Màn 1, seed 18176281. Ghế chèo giữ hướng ngắm qua nhịp gửi. Đã qua lối vòng thứ hai. Bước 13.280 vào trạm ở s = 736,3 m. Bước 13.790, s = 748,0 m, n = +0,3 m, 0,6 m/s, hiện “Khoa nghỉ ngơi, bớt giận. Đã lưu ở trạm này”. Khoa nói “Đứng yên chút coi, tim tui đang chạy.” Rồi tăng tốc, ra khỏi vùng nghỉ |
| Trọn màn 1 và sang màn 2 | Seed 18176281, đi nhánh vòng. Bước 26.466, s = 1.472 m, thấy “Tới bến! Dừng hẳn 2 giây”. **Cả hai ghế cùng thắng 3 sao, 446,88 giây**, bước 26.932 tại s = 1.482,9 m, n = +0,4 m, 0,5 m/s, không thua, vịt còn nguyên. Cùng có nút “Đi tiếp màn 2”. Đã thử tới khi cả hai vào màn 2 và chạy tiếp sau nối lại |

**Phạm vi tự lái.** Lượt đi dài dùng hai trình duyệt trên cùng máy với `?test`, hai đường chuyển tiếp cục bộ riêng tới cổng 4201. Chỉ cắt kết nối của phòng thử. Không tắt mạng máy. Mất tiêu điểm được kiểm riêng trên trang thường vì chế độ thử bỏ qua tình huống này. Bến tập dùng `game.pilot({top:3.5})`. Màn 1 dùng Bạn Máy qua bộ thử riêng ở mỗi ghế, nhận trạng thái mạng, đổi lệnh thành vị trí con trỏ và nút bấm. Máy chủ vẫn tính toàn bộ chuyển động, không đặt lại xuồng giữa hành trình. Hai lần F5 trên là kết quả đường điều khiển qua trình duyệt. Bộ thử đầu có thể trả hướng chèo về 0 quá sớm giữa hai gói. Đã tách lượt giữ hướng lâu hơn để so sánh.

**Kiểm chéo.** Giữ đúng bản đồ, lái trực tiếp bằng `createBot` ở vòng mô phỏng 60 Hz. Cả seed 35073678 và 58546929 đều về bến 3 sao ở cả hai đường. Đường chính qua sạch 6/6 cửa đôi, lần lượt 24.874 và 25.015 bước. Nhánh vòng về ở 27.379 và 27.460 bước. Không thể lấy kết quả này thay cho chơi mạng. Ở lượt nhánh vòng, mỗi seed có một lần vượt 12 ms khi hai trình duyệt đang chạy, đỉnh 28,31 và 16,84 ms. Hai lượt cửa chính đạt 6,29 và 5,75 ms.

### Cửa chính và thời gian trả lệnh của Bạn Máy

**Thay đổi sau khi chơi thử.** Trong mô phỏng 60 Hz trên Chromium, bot cũ có chuyến sượt cửa 1.410 m màn 3 và chuyến sượt cửa 2.054 m màn 5, cùng seed 100001. Ở màn 5, ghi nhận va tại bước 34.235, cách hàng đầu 11,30 m, tốc độ va 0,197 m/s. Cả hai trường hợp gió đẩy về phía khe đầu, cản xuồng chuyển sang khe sau cách ngang 6 m.

Ở [bot.mjs](bot.mjs), dự báo chiếu gió lên hai trục thân trước khi chia cho khối lượng hiệu dụng. Khi gió dồn về phía khe đầu, tăng trọng số khoảng hở hàng thứ hai từ 10 lên 18, vẫn thấp hơn 24 ở hàng đầu. Giữ nguyên ga, luật vật lý, bản đồ và ba hàm điều khiển. [Bài kiểm](../../scripts/game/test-spec-bots.mjs) nay dừng ngay tại `hit` vào trụ hoặc `gateTouched`, kể cả nếu lượt thua có thể hồi sinh ở bản đồ mới.

**Màn 5, seed 20261223, cửa 1.692 m.** Khi chỉ tăng trọng số, Chromium vẫn có lần va hàng đầu ở bước 28.085, tốc độ va 1,041 m/s. Bước 27.736, gió đã đạt 123 N, P1 còn 0,458 s chờ nhịp kế, cánh chèo còn khoảng 0,23 s phát lực ngược gió. Bổ sung phần lực và mômen đang ghìm gió vào dự báo. Giữ chu kỳ chèo và nút điều khiển.

**Cách đọc kết quả.** Các lượt cửa chính cho cả hai ghế dùng `createBot(run, {gate: 'main'})` và `run.step(bot.act())` trực tiếp. Chỉ đo thời gian `act()`. Không có Babylon hay đường truyền trong phép đo này. Chuyến qua mạng ở trên dùng nhánh vòng. Thử nghiệm này tách chi phí lái khỏi thời gian dựng hình.

#### Bản 761471a5 trước khi đổi dòng

Trong Chromium, bốn seed 100001, 777123, 20261223 và 4291057 qua sạch **108/108 cửa đôi**, 24/24 chuyến thắng 3 sao, không có lần va trụ. Tổng 793.323 bước, trung bình **0,181 ms**, đỉnh **5,6 ms**, không lần nào quá 12 ms. Riêng màn 5 seed 20261223 đã về bến ở bước 38.054.

Trong Node, nhóm 100001 và 777123 thắng 12/12 chuyến ngay lượt đầu, sạch 54/54 cửa đôi. Tổng 396.429 bước, trung bình 0,1141 ms, vượt 12 ms một lần ở màn 3 seed 100001, bước 13.191, mất 13,1513 ms. Khi tính cả ngân sách thời gian, đạt 11/12. Tiến trình cho hai seed còn lại khởi động sau khi bản đồ đổi, nên tách sang mốc mới.

#### Mốc trước khi sửa gió · 4959ae0b

Chạy ba lần với `BOT_GATE=main` và `BOT_BUDGET=1`, dùng `node --test scripts/game/test-spec-bots.mjs`. Mỗi lần chạy cả sáu màn của hai seed 100001 và 777123. **Cả ba lần đều thắng 12/12 chuyến ngay lượt đầu, 3 sao, sạch 54/54 cửa đôi mỗi bộ.** Mỗi bộ chỉ đạt **11/12** khi tính cả giới hạn thời gian. Các bước vượt ngưỡng đều ở seed 100001. Không tăng ngưỡng hay loại bỏ lần đo chậm.

| Điều kiện trên Node 22.19.0 | Tổng bước | Trung bình | Đỉnh | Vượt 12 ms |
| --- | ---: | ---: | ---: | --- |
| Phòng thật đang chơi, lượt 1 | 396.405 | 0,1170 ms | 14,2486 ms | 1, màn 4 bước 27.412 |
| Phòng thật đang chơi, lượt 2 | 396.403 | 0,1157 ms | 12,0643 ms | 1, màn 2 bước 24.536 |
| Sau khi đóng hai thẻ thử | 396.452 | 0,1036 ms | 14,6259 ms | 1, màn 3 bước 21.143 |

Mức trung bình đạt yêu cầu 1,2 ms. Chưa bảo đảm mọi lần gọi dưới 12 ms. Ba đỉnh rơi vào các bước và màn khác nhau. Chưa đủ căn cứ gán cho một phép tính cụ thể.

### Nghe trong cảnh và chấm hình

**Âm thanh.** Nghe bản thu đầu ra máy khi hai trình duyệt cùng chạy. Ở lượt giữ ga khô màn 1, nghe rõ một chuỗi tám nhịp cao dồn dập vượt lên trên máy và nhạc, rồi máy tắt đột ngột. Cảnh báo A08 đạt về độ nổi, âm sắc gần chuỗi “tít” hơn tiếng kim loại lọc xọc. Khoa có nguyên âm và nhịp lên xuống dễ nhận giữa tiếng máy ở Bến tập. Nghe ra cảm xúc, cần đọc phụ đề để hiểu chữ, đúng ý giọng “ú ớ”. Khi chèo đều qua kè, tiếng quạt nước khá gắt và lặp đều. Nhạc về đích màn 1 có chuỗi nốt đi lên rõ khi tiếng chèo dừng. Chưa tách riêng âm từng ghế hay thử nhận biết mù với năm người. Giữ nguyên bản phối trong vòng kiểm này.

**Mỹ thuật và hài.** Nước xanh ngọc, dải cát, dừa, nhà sàn và màu áo cam, vàng, xanh giúp phân vai nhanh. Ở nhánh vòng nhìn phân biệt kè và bãi cát. Tín hiệu “Bong bóng kìa, có trâu!” có ích khi phía trước còn nhỏ. Có một lần thấy đáy sông màu nâu thoáng qua trong đếm ngược màn 1, nước trở lại ở giây 2. Chưa đủ dữ liệu để kết luận lỗi tải thường xuyên.

Hai cảnh `game.scene` sau đây dùng **tập riêng**, có lực đẩy để tái hiện. Đàn vịt ở tốc độ hiển thị 2,7 m/s có cánh và vệt nước dễ đọc. “Nhường chút, vịt đâu có thắng!” vừa buồn cười vừa giúp tránh vịt. Cú va đá ở s ≈ 1.100,5 m, thẻ ghi 4,78 m/s, một vết nứt kèm khách rơi. Khoa trợn mắt rồi lộn ngược, P2 với tay theo. Đúng lúc cả nhóm văng lên, chân dung lớn tràn ra dưới và trái viền trắng, còn ghi “Thong thả 10”. Ở khung đó khó thấy thân xuồng đã vỡ như thẻ mô tả.

Điểm dưới đây chấm phiên chơi dài đã mở trước cập nhật 02:27. Dùng cách chấm 100 điểm của hội đồng. Giữ riêng tiêu chí cận mặt từ vòng nhân vật. Các hạng mục toàn cảnh, hài và trải nghiệm dưới đây là thang đề xuất cho bản web, mỗi mục con tối đa 20. Điểm do người trực tiếp kiểm chấm, có đối chiếu góp ý của studio_art về hướng thẳng và khoảng trống ở đuôi.

| Hạng mục | Điểm | Thành phần |
| --- | ---: | --- |
| Mỹ thuật khi chơi | **80/100** | Đọc hướng 14, ổn định 16, tầm nhìn và HUD 14, nét nhân vật 19, nhận diện động tác 17 |
| Hài | **82/100** | Tình huống 18, phản ứng Khoa 18, nhịp thoại và âm 17, đa dạng trong mẫu đã gặp 14, không cản lái 15 |
| Trải nghiệm hai ghế | **73/100** | Học hai vai 11, phản hồi thao tác 13, phối hợp 18, báo trước 15, thua và kết nối lại 16 |
| Cận mặt Khoa | **79/100** | Đọc nét 23/25, cắt và che 15/25, ổn định 17/20, diện tích 12/15, ảnh hưởng tới lái 12/15 |

Hai lượt kiểm bổ sung chỉ lặp các tình huống đã nêu. Giữ nguyên điểm của phiên chơi dài để tránh gộp điểm giữa các phiên bản.

## Âm thanh và nội dung cho bản web

[web/audio.mjs](../../web/audio.mjs) có `createAudio()` với `unlock`, `frame`, `event`, `say` và `set`. A01–A35 tổng hợp tại máy khách bằng Web Audio, không tải âm thanh hay thư viện. Năm đường âm trong game và đường giao diện, tối đa 24 nguồn. Nhạc ba lớp nhịp 2/4, 96 nhịp/phút. Giọng Khoa dùng cộng hưởng nguyên âm, dấu thanh và chỗ ngắt lời. Tiếng giật dây có bốn cao độ, mỗi nấc 0,3 giây. Nhạc về bến vẫn phát khi giao diện kết quả đặt `paused`, tuân theo `master` và `music`.

**Đo A08 trong trình duyệt.** Phát lại 96 bước ở 60 Hz bằng Web Audio ngoại tuyến 48 kHz. Màn 5, seed 100001, đặt xuồng tại s = 950 m, n = 0, theo hướng sông, vận tốc đầu 5 m/s, nhiệt 94. Dìm chân vịt bước đầu và giữ ga. C1 ở bước 183 tại s = 964,87 m, n = −0,05 m, tốc độ 5,73 m/s, ga và mưa đều 100%. Máy tắt ở bước 242. So đỉnh 1/3 octave trong giây cảnh báo với cùng cảnh khi bỏ riêng sự kiện `sputter`. Dùng cửa sổ Blackman 40 ms, dịch 10 ms, các thanh âm lượng ở 100%.

| Cảnh đo | 2 kHz | 2,5 kHz | 3,15 kHz | 4 kHz |
| --- | ---: | ---: | ---: | ---: |
| Màn 5 | +9,5 dB | +12,2 dB | +9,8 dB | +10,0 dB |
| Màn 5, thêm tiếng Khoa hét | +9,3 dB | +12,0 dB | +9,9 dB | +10,1 dB |
| Thử tải riêng, gió và mưa tối đa, ga 100% | +10,4 dB | +12,3 dB | +9,8 dB | +10,6 dB |

Một mẫu dài đúng 1 giây. Tám đầu xung sau bộ nén tại 6,1 / 131,1 / 256,0 / 381,0 / 506,0 / 631,1 / 756,1 / 881,1 ms. Đạt ngưỡng 6 dB của Tab 6.8 trong các ca đo trên. Chưa có kết quả thử nghe lần đầu với 5 người. Chuẩn bị vòng lặp khi `unlock()` rải qua nhiều lượt xử lý, khung âm thanh đầu tiên mất tối đa 1,3 ms trong lần đo cuối.

**Điểm nối cho Claude**

- Chỉ phát A08 theo sự kiện `sputter`. Ngay khi đó, nhạc và môi trường tự giảm 6 dB trong 0,15 giây, giọng Khoa còn 20%, giữ thêm 0,3 giây sau khi hết tiếng máy rồi khôi phục trong 0,3 giây. Gọi `say(e, { shout: e.shout, volume: 1 })` để tránh giảm giọng hai lần. Ngoài bốn thanh đã thống nhất, `set` nhận tùy chọn `alert` từ 0,7 đến 1 và `calls` từ 0 đến 1.
- `sound()` của bản web đang thiếu khoảng cách cho cảnh báo sớm. Để A15, A18, A32 phát từ 45 m, truyền `duckNear`, `pipeNear`, `rapidNear` trong khoảng 0–1 và `duckPan` từ −1 bên trái đến +1 bên phải. Truyền `rainIn` là số giây trước mưa cho A22, `boost` cho A20, `weak: P2.weak`, `capped: P2.capped` để đồng bộ A34–35 khi nối lại. Khi thiếu dữ liệu, âm chỉ có thể phản ứng lúc nhận sự kiện tương ứng. Có thể truyền `pan` theo vị trí cho từng sự kiện.
- **Màn 1, seed 100001.** Giữ ga khô qua bước 327 rồi nhả ở 328. Nhận `rescued` và `weak` cùng bước. HUD đang dùng `weak` để nháy chỗ giật dây. Đây là trạng thái máy yếu T35. Giật hụt có clip `P2.weakPull`. Dù tiếp tục nhả nút, ga thực ở bước 371 vẫn còn 85,3%, C1 xảy ra lần hai, máy tắt ở bước 430. Âm thanh đã xử lý lần báo mới, không để nhịp trước chồng lên.
- [text.mjs](text.mjs) là mô đun thuần. `HINTS` có `when` là T01–T40, `role` là P1, P2 hoặc both, giữ biến thay thế của Tab 6. Sảnh bản web đã hiển thị đúng tên, mục tiêu và mẹo khi chọn từng màn. `failCard` có 28 tiêu đề chọn theo bước, đọc cả `also` và tối đa ba nguồn Giận lớn nhất. Muốn có mẹo bổ sung B-52, truyền `record.streak` là số lần thua liên tiếp cùng mã, tách khỏi `fails` cộng dồn. `winText` nhận được cả sự kiện và kết quả phòng.
- [Bài kiểm âm thanh](../../scripts/game/test-spec-audio.mjs) kiểm dữ liệu mẫu và đường âm với đồng hồ giả. [Bài kiểm văn bản](../../scripts/game/test-spec-text.mjs) kiểm sáu màn, các biến T01–T40, bảy mã thua và ba mức sao.

## Nhân vật

Đã xuất lại `P1.glb`, `P1.lod1.glb`, `NPC.glb`, `NPC.lod1.glb` ở [thư mục GLB](../../art/characters/export/glb/) từ bộ chuyển động `fa00e15b` bằng Blender 5.3.1. Bốn tệp trùng từng byte với bản kiểm chứng. `npm run characters:test` trong dự án đạt **88/88**. P2 và xuồng giữ nguyên.

## Ghép thoại vào phòng

Trong [lines.mjs](lines.mjs), `LINES` có C01–C49 theo Tab 4.5 và H01–H06 cho các tình huống chèo ngược khi máy đang đẩy, gãy chèo đúng lúc chết máy, đẩy hụt, cạ cửa khi lái trái hướng, làm vịt hoảng và trâu trồi. Hai nhãn `reverse` và `miss` chỉ dùng trong danh mục thoại, suy trực tiếp từ clip của P1. Máy chủ không cần phát thêm sự kiện. Câu hài nhường mọi cảnh báo, chỉ phát ở hai mức Giận thấp nhất, mỗi câu cách lần lặp ít nhất 20 giây. Ví dụ H02 là “Chèo gãy, máy nghỉ. Tui quạt nón nha?”

Khởi tạo `const voice = createVoice(voiceSeed)` ở máy chủ. Ghi hạt thoại riêng vào nhật ký chuyến. Gọi `const line = voice.step(1 / 60, run)` đúng một lần sau mỗi `run.step(cmd)`. Khi có `{id, text, seconds}`, gửi cùng mã, bước và `voice.shout` cho cả hai máy. Cập nhật `voice.volume` cả khi `line === null` để giảm âm câu đang nói còn 20% lúc lọc xọc. Khi hồi sinh sau thua, giữ bộ phát cũ và truyền lượt mới từ bước 0 hoặc 1 để tiếp tục thứ tự xáo và tránh chào trạm lần hai. Tạo bộ phát mới khi bắt đầu chuyến khác.

Các câu thường cách nhau ít nhất 4 giây. Chỉ một câu ưu tiên cao nhất được chờ tối đa 2 giây. C14 và C15 có thể cắt lời. Khoảng im quanh tiếng máy luôn được ưu tiên. Kiểm 20 hạt cho từng nhóm biến thể và phát lại từng hạt đều đạt. Hạt thoại tách riêng khỏi bộ sinh bản đồ.

**Đã sửa đoạn chồng thoại C2.** Màn 1, seed 20261223, đi thẳng và giữ ga, trước sửa C24 phát ở bước 353, `state.sputterIn` mới báo ở 369, C2 bắt đầu ở 399. Nay bộ thoại nhận cả `run` để dự báo đường đi đầu chân vịt tại x = −2,6 m theo B-238. Đo lại màn 1, 2, 4, 5, 6 đều im đủ 90 bước trước và sau C2. C1 theo nhiệt và C3 ở đá màn 4 cũng qua phép thử phát câu ở từng bước trước cảnh báo.

**Giới hạn dự báo.** C2 và C3 suy từ vận tốc, tốc độ quay, độ sâu, đá và kè cố định. Một cú bẻ lái bất ngờ, vật di động hoặc cú chống có thể đổi kết quả trong 1,5 giây tới. Dự báo chỉ giữ câu chờ, không tác động vật lý. Nếu chỉ truyền `{state, events}` thì bộ phát mất dự báo địa hình, vẫn dùng `state.sputterIn` và tín hiệu thật.

## Kiểm thử độc lập

Lấy quy tắc từ Tab 1, 3, 4 của đặc tả v0.5 và dữ liệu Map v0.9. Không đọc mã `run.mjs`. [Các ca hành trình](../../scripts/game/test-spec-campaign.mjs) lái từ bến hoặc checkpoint. [Ca đặt vị trí](../../scripts/game/test-spec-fixtures.mjs) và [ca chèo](../../scripts/game/test-spec-paddle.mjs) chỉ đặt vị trí, hướng và vận tốc ban đầu qua `run.river` và `run.hull.state`. Không ghi đè sự kiện, bộ đếm hay kết quả.

Đã tái hiện đủ F1, F2, F3, F4, F5, F7, F8. Các trường hợp cùng bước gồm F7 trước F2 và F1, F7 trước F1, F2 trước F1 và F8, F1 trước F8, F4 trước F8. Đã kiểm bến, trạm, đổi seed, cửa sạch và cạ đuôi, điểm sao, sàn Giận, ba nguyên nhân chết máy, lực cản, lực đẩy, chống, gãy và quạt tay. Trên sông thử từ màn 4, chèo gãy bước 42, nghỉ đủ bước 161, nhận chèo bước 162 và chèo lại ở bước 163. Chưa bao phủ mọi tổ hợp lỗi cùng bước hoặc toàn bộ mô men do Khoa chao.

### Phản hồi từ phép thử không đọc mã mô phỏng

**Đã tái kiểm và xác nhận sửa cả bốn lỗi bên dưới** sau khi cập nhật mô phỏng. Giữ các tình huống để kiểm tra hồi quy.

- **Màn 4, seed 20261223.** `buffaloRise` của `M4-BUFFALO-86` lặp cùng pha `bubbles` tại bước 751 và 752, `up` tại bước 841 và 842. Kiểm tra mốc chuyển pha 1/60 giây.
- **Màn 1, seed 4291057.** Khởi tạo từ checkpoint bến đi với `section:2, anger:22, clock:200, fails:1`, không điều khiển. Bước 119 Giận 20,0167. Bước 120 `stationRest` đưa Giận về 0 ở state, trio.NPC và checkpoint. Tab 4.4 B-140 yêu cầu sàn 10 cả khi nhận thưởng trạm. Cũng tái hiện khi bắt đầu ở 10, 33, 35.
- **Màn 1, seed 20261223.** Bấm `P2.left` bước đầu, giữ `P2.right` liên tục từ đầu, góc 0, không chèo. C2 bước 399, `P2.stall` bước 458 nhưng phát `rescued`, F5 ở 624. Nhả ga hoặc nhấc máy ở bước 411 thì cứu đúng.
- **Màn 1, seed 20261223.** Giữ `P2.right=true` ngay từ bước 1, không dìm chân vịt, không giật máy. Nhiệt 100 ở bước 326. Bước 327 báo `sputter` C1. Bước 386 thấy `pulling`, `P2.stall`, ga 0 nhưng sự kiện là `rescued`. Nhả ở 410 thấy `dead`, thiếu `stall`. Nhờ kiểm tra thứ tự đọc sự kiện chết máy và cứu máy. Tại bước đầu của lượt, `state.section` chưa xác định.

## Đạo cụ đã giao

Kiểm lại 15/15 GLB bằng Khronos glTF Validator, 0 lỗi và 0 cảnh báo. Babylon.js 9.40.0 nạp đủ nút, đã xoay đầu, tai và cánh qua 120 khung trong NullEngine. Tái dựng 15 tệp trùng từng byte. Blender nhập trực tiếp GLB để dựng [bảng mẫu](../../art/props/catalog.png). Hội đồng mỹ thuật chấm từ 84 lên **94/100** sau khi chỉnh sừng trâu, thân cây, ánh sáng và bóng. Điểm này áp dụng cho bảng mẫu. Điểm khi lái thực tế nằm ở phần chơi thử bản web phía trên.

- [Vịt](../../art/props/glb/duck.glb) 1.458 tam giác tính cả hai cánh, bán kính 0,15 m. `body` ở mặt nước, `head` xoay tại cổ, `wingL` và `wingR` xoay riêng ở vai. Dùng cùng một lưới cho hai cánh, tổng ba lưới.
- [Trâu](../../art/props/glb/buffalo.glb) 1.484 tam giác tính cả hai tai, bán kính 1,40 m. Xoay `head` quanh gáy, `earL` và `earR` là con của `head`. Cả hai con vật đều nhìn −Z, bên trái ở X âm.
- [Đá](../../art/props/glb/rock.glb) 271 tam giác, bán kính 1 m, nổi 0,70 m.
- [Gỗ trôi](../../art/props/glb/log.glb) 1.244 tam giác, dài 5,5 m theo X và dày 1,4 m theo Z.
- [Kè đá](../../art/props/glb/gate-pier.glb) 484 tam giác, dài 1 m theo X, dày 1,35 m theo Z.
- [Bến](../../art/props/glb/station.glb) 1.368 tam giác, ngang 6 m. Hai cờ xanh, thang ở mặt −Z.
- [Nhà sàn](../../art/props/glb/stilt-house.glb) 1.468 tam giác, mặt tiền hướng −Z.
- [Ghe hàng](../../art/props/glb/shop-boat.glb) 1.458 tam giác, mũi hướng −Z.
- [Dừa](../../art/props/glb/palm.glb), [chuối](../../art/props/glb/banana.glb), [sậy](../../art/props/glb/reed.glb) lần lượt 380, 388 và 282 tam giác.
- [Ống xả](../../art/props/glb/pipe.glb) 764 tam giác, miệng hướng −Z. [Phao vàng](../../art/props/glb/buoy.glb) 228 tam giác, [bè chuối](../../art/props/glb/raft.glb) 1.228 tam giác, [lục bình](../../art/props/glb/hyacinth.glb) 776 tam giác.

## Đồng hồ B-79 đã sửa

**Đã chạy lại hai ca được yêu cầu.** Màn 3 giữ đúng 900 giây từ bước 1 đến lúc thắng ở bước 120. Khi Khoa đang leo ở bến, đồng hồ cũng đứng yên kể từ bước 207. Ở trạm nghỉ đồng hồ vẫn chạy. Nhóm kiểm gồm hai ca ở bến, bốn ca leo và sáu ca chấm sao, đạt **12/12**. Dưới đây là dấu vết trước khi sửa.

**Màn 3, seed 20261223, bước 1 đến 120.** Đặt tại đích bằng bản sao checkpoint ban đầu với `section: 6, clock: 900, anger: 65, fails: 0`, để yên ở s = 1.885 m. Giận giữ 65, đồng hồ tăng lên 900,0167 ngay bước 1 và 902 lúc thắng. Hai người đọc độc lập cùng hiểu B-79 dừng cả giờ hẹn và Giận trong lúc đứng yên để hoàn tất, kể cả khi Khoa leo lên. Cần giữ nguyên 900, tránh trừ sao oan của đội vừa kịp giờ. Ở trạm nghỉ vẫn chạy đồng hồ và cộng Giận như hiện tại. Khoản phạt 10 giây mỗi lần thua chỉ dùng để tính sao.

**Cùng màn và seed, bước 207.** Trong [phép thử Khoa leo lại](../../scripts/game/test-spec-fixtures.mjs), khách đã bắt đầu leo khi tốc độ ở bến không quá 1 m/s. Đồng hồ tăng từ 903,43333 lên 903,45. Ca đối chứng ở trạm nghỉ đạt. Cần dùng chung điều kiện dừng cho giờ hẹn và Giận ở bến đến, giữ bộ đếm 2 giây đỗ và bộ đếm 3 giây leo chạy độc lập.

**Phép đo bổ sung, chưa kết luận lỗi.** Màn 1, seed 20261223, cửa s = 194 m, tốc độ đầu 2,00 m/s. Bước 30 vận tốc bật đo ở cuối bước là −0,38526 m/s, khác 0,00155 m/s so với giá trị ngay lúc va. Có thể do phần thời gian còn lại của bước sau khi va. Ca ở 2,03 m/s kiểm đúng vận tốc bật.

## Bạn Máy · Đối chứng trước khi sửa gió (4959ae0b)

**Có thể đạt 3 sao bằng điều khiển hiện tại.** Bản `bot.mjs` có SHA-256 bắt đầu bằng `4959ae0b`, bản `run.mjs` bằng `7b1c914e`. Từ bến đi, cả 6 màn trên 4 seed đều thắng ngay lượt đầu ở cả hai đường. Cửa chính có lần lượt 3, 4, 5, 5, 5, 5 cửa đôi mỗi seed. Đã qua sạch **108/108 cửa**, tức 216 hàng trụ, không đi vòng, 24 chuyến 3 sao. Không cần thay quy tắc vật lý hay nới khe.

| Nhánh vòng, chỉ tính lượt đầu | Thắng | Mắc cạn F5 | Rơi khách F1 |
| --- | ---: | ---: | ---: |
| Trước sửa, 100001 và 777123 | 3/12 | 7 | 2 |
| Sau sửa, cùng hai seed | 12/12 | 0 | 0 |
| Trước sửa, 20261223 và 4291057 | 2/12 | 7 | 3 |
| Sau sửa, cùng hai seed | 12/12 | 0 | 0 |

Không thua F5 vẫn có thể chạm cát trong một số bước. Kết quả chỉ áp dụng cho các lượt đã đo.

### Chi phí điều khiển

Thử trong trình duyệt với mô phỏng thật và hai ghế tự lái, không dựng cảnh Babylon. Tính riêng thời gian từ lúc gọi tới lúc trả lệnh của `act()`. Tổng cộng **107.903 bước**, trung bình **0,1855 ms**, cao nhất **6,90 ms**, không lần nào vượt 12 ms. Tạo bot mất tối đa 2,30 ms.

| Màn | Seed | Đường | Bước | Kết quả | Trung bình (ms) | Đỉnh (ms) |
| --- | ---: | --- | ---: | --- | ---: | ---: |
| 6 | 777123 | Chính | 41.137 | 3 sao, 5 cửa sạch | 0,1903 | 4,30 |
| 2 | 4291057 | Chính | 28.177 | 3 sao, 4 cửa sạch | 0,1834 | 1,40 |
| 4 | 4291057 | Vòng | 38.589 | 1 sao, 5 cửa vòng | 0,1820 | 6,90 |

Khi chạy song song hai nhóm Node 22.19.0, cả 48 chuyến đều thắng. Có 3 lần vượt 12 ms trong 1.671.392 lần gọi, làm 2/48 ca trượt riêng điều kiện thời gian. Đỉnh cửa chính ở màn 3 seed 100001, bước 12.880. Đỉnh nhánh vòng ở màn 1 seed 20261223, bước 3.578.

| Chế độ Node chạy song song | Số lần gọi | Trung bình (ms) | Đỉnh (ms) | Trên 12 ms |
| --- | ---: | ---: | ---: | ---: |
| Chính, checkpoint | 396.351 | 0,108 | 13,34 | 2 |
| Chính, một mạch | 396.803 | 0,106 | 7,04 | 0 |
| Vòng, checkpoint | 439.181 | 0,106 | 7,98 | 0 |
| Vòng, một mạch | 439.057 | 0,104 | 12,09 | 1 |

**Chạy lại tuần tự hai nhóm có bước vượt ngưỡng**, vẫn bật `BOT_BUDGET=1`. Đạt 24/24, cả 835.618 bước đều dưới 12 ms. Nhóm cửa chính 100001 và 777123 có 396.412 bước, trung bình 0,098 ms, đỉnh 6,29 ms. Nhóm vòng 20261223 và 4291057 có 439.206 bước, trung bình 0,094 ms, đỉnh 8,40 ms.

**Phát lại.** Số bước về đích có thể lệch giữa Node và trình duyệt. Máy chủ nên giữ lệnh hoặc trạng thái từng bước để phát lại đúng chuyến. Dựng lại chỉ bằng seed không bảo đảm trùng từng khung. Thời gian trả lệnh đo trên luồng JavaScript còn phụ thuộc vào tải của máy.

### Tích hợp và chạy lại

[Bot](bot.mjs) giữ `createBot(run, { gate, pace })`, `act()`, `want(s)`, `route()`. Hàm thử nội bộ `rollout` cũ đã bỏ. Khi hồi sinh, tạo bot mới cho `run` mới. Mặc định vẫn đi nhánh vòng ở tốc độ mục tiêu 3,7 m/s. Dùng `gate: 'main'` để thử cửa gắt. Bot chỉ gửi đầu vào hai ghế, không đặt lại vị trí hoặc sửa luật va chạm.

- Trên sông, bot dự báo 11 nhịp chèo từ vận tốc đo được. Nó tính cả xoáy, dòng xiên, cát ở mũi và đuôi, đá, gỗ trôi, trâu và độ nóng máy. P1 dò điểm tựa trước khi đẩy khỏi cát và có thể chống trước va. P2 nhả ga, nhấc chân vịt hoặc giật lại máy.
- Trước hàng trụ đầu 21,5 m, bot chuyển sang dự báo 60 Hz. Bot so khoảng hở của cả thân ở hai hàng, ưu tiên khe gần và bẻ sớm nếu xuồng vừa trôi ra ngoài vừa trượt ngang so với trục thân. Khi máy vừa khởi động lại sau C1, dự báo tính cả 20 giây giới hạn ga.
- Mỗi bước chỉ tính thêm một phần của bảng dòng, các phương án lái hoặc hệ số điều khiển. Sau 6 ms, bot ngừng thử thêm để chừa thời gian trả lệnh trong giới hạn 12 ms. Dự báo cửa đang dở có thể tiếp tục ở bước sau. Nếu đã đến nhịp chèo mới, bot dùng phương án hoàn chỉnh gần nhất. Không có lệnh riêng cho từng seed hay số màn.

[Bài kiểm bot](../../scripts/game/test-spec-bots.mjs) chạy cả chuyến theo lệnh điều khiển ở 60 Hz. Với cửa chính, bài kiểm báo lỗi ngay khi cạ và đòi mọi cửa giữ trạng thái `clean` khi kết thúc, kể cả sau khi đuôi đã qua. Nếu thắng ngay lượt đầu thì phải đủ 3 sao. Dùng `BOT_BUDGET=1` trên máy đích để kiểm thêm giới hạn 1,2 ms trung bình và 12 ms mỗi lần gọi `act()`. Báo cáo thời gian luôn gồm cả bước đầu, chỉ tính `act()`, tách khỏi `run.step()`.

| Biến môi trường | Giá trị mặc định | Tuỳ chọn |
| --- | --- | --- |
| `BOT_MODE` | `checkpoint` dùng 100001 và 777123, hồi sinh ở trạm với seed mới sau khi thua | `single` dùng 20261223 và 4291057, mỗi màn đúng một lượt. `entry` thử tất cả cửa trước ghềnh đầu của bốn seed |
| `BOT_GATE` | `bypass` đi nhánh vòng | `main` qua hai hàng trụ của từng cửa |

Chạy bằng `npm run game:test:bots`. Ví dụ trong PowerShell, đặt `$env:BOT_GATE='main'` và `$env:BOT_BUDGET='1'` trước khi chạy.

### Số liệu đối chứng trước khi sửa

**Lượt đầu trên hai seed mới lúc 01:22.** Bản `bot.mjs` lúc 00:34 và `run.mjs` lúc 00:56. Qua nhánh vòng, tốc độ mục tiêu 3,7 m/s. Trước khi hồi sinh có 3 lượt thắng, 7 lượt mắc cạn và 2 lượt rơi khách. Tính cả hồi sinh, Claude đã thắng đủ 12/12, có màn thua tới 7 lần.

| Seed | Màn | Bước | s (m) | n (m) | Kết quả và lần va gần nhất nếu có |
| --- | --- | ---: | ---: | ---: | --- |
| 100001 | 1 | 29307 | 1451,18 | −6,61 | F5 |
| 100001 | 2 | 33943 | 1679,61 | 0,20 | Thắng 1 sao |
| 100001 | 3 | 6525 | 307,99 | 7,34 | F5 |
| 100001 | 4 | 15606 | 782,85 | 1,60 | F1 · `M4-ROCK-784-R2` |
| 100001 | 5 | 27300 | 1374,48 | −6,20 | F5 |
| 100001 | 6 | 7194 | 345,32 | 7,69 | F5 |
| 777123 | 1 | 29278 | 1480,09 | −5,20 | Thắng 3 sao |
| 777123 | 2 | 34197 | 1679,54 | 0,20 | Thắng 1 sao |
| 777123 | 3 | 11300 | 550,97 | 6,55 | F5 |
| 777123 | 4 | 36146 | 1757,96 | −1,14 | F1 · `M4-ROCK-1759-BSR2` |
| 777123 | 5 | 29281 | 1377,05 | −6,20 | F5 |
| 777123 | 6 | 15628 | 799,15 | 5,76 | F5 |

### Hai seed hồi quy trước đó

**Bản cũ lúc 00:34.** Mỗi hàng là lần xuất phát đầu tiên qua nhánh vòng. Chạy lại đủ 12 lượt sau bản sửa B-79 lúc 00:56 vẫn cho cùng kết quả và cùng bước thua.

| Seed | Màn | Bước | s (m) | Kết quả và dấu vết |
| --- | --- | --- | --- | --- |
| 20261223 | 1 | 29.545 | 1.484 | Thắng 3 sao |
| 20261223 | 2 | 27.476 | 1.257 | F1, va gỗ `M2-LOG-1260-VL1230` ở 2,975 m/s |
| 20261223 | 3 | 22.602 | 1.127 | F5, n = −6,20 m |
| 20261223 | 4 | 31.172 | 1.475 | F1, đá `M4-ROCK-1476-R2` ở 2,676 m/s |
| 20261223 | 5 | 40.177 | 2.006 | F1, đá `M5-ROCK-2007-R3` ở 3,041 m/s |
| 20261223 | 6 | 31.440 | 1.524 | F5, n = 6,25 m |
| 4291057 | 1 | 29.929 | 1.479 | Thắng 3 sao |
| 4291057 | 2 | 7.904 | 400 | F5, n = −7,42 m |
| 4291057 | 3 | 25.004 | 1.153 | F5, n = −5,69 m |
| 4291057 | 4 | 2.493 | 155 | F5, n = −6,51 m |
| 4291057 | 5 | 3.105 | 182 | F5, n = 7,26 m |
| 4291057 | 6 | 6.591 | 336 | F5, n = 7,75 m |

## Kiểm tra phòng

**[Lượt đầy đủ trong phòng mô phỏng](../../scripts/game/test-spec-room.mjs).** Hai lượt Bến tập lần lượt đặt Bạn Máy ở P1 và P2. Ghế còn lại gửi gói lệnh qua `packInput` bằng một bot độc lập. Cả hai lượt đều về đích ngay lần đầu.

Màn 1, seed 4291057, chủ động đi thẳng đến F5 ở bước 624. Cả hai ghế chọn bỏ qua xem lại. Đổi seed 20261223, gửi lệnh của bot bằng gói đầu vào từng ghế. P1 tạm dừng ở bước 1.000, P2 rời rồi vào lại ở bước 2.020, cả hai lần giữ đúng bước. Về đích ở bước 27.272, 2 sao, phạt 10 giây cho một lần thua. Cả chuyến có 13.948 cặp gói trạng thái trùng nhau và 8 câu thoại cùng mã, cùng bước và cùng kiểu giọng.

Hai máy khách Node kết nối tới máy chủ WebSocket thật trên cổng cục bộ tạm thời. Màn 1, seed 57500655. P1 tạm dừng và tiếp tục. P2 mất kết nối rồi vào lại đúng ghế. Giữ ga và dìm máy đi thẳng dẫn đến F5 ở bước 659, s = 39,43 m, n = −6,66 m. Ghi nhận một lần thua, không gắn cờ trễ mạng. Hai người cùng bỏ qua xem lại, hồi sinh với seed 99743528 rồi tăng ga đến bước 155 của lượt mới. So 398 gói cùng bước và cùng lượt đồng bộ, trùng từng byte. Cả hai nhận C18 ở bước 146 của lượt đầu.

Trong `room.mjs`, máy chủ đã giữ bộ phát suốt chuyến và gửi mã câu, bước, thời lượng và cờ hét. Máy khách đã tự giảm âm khi nhận `sputter`. Chưa đo độ lệch thời điểm phát và hiển thị giữa hai cửa sổ.

## Nội dung gửi người giữ package.json

Tách lượt bot dài khỏi bộ kiểm nhanh để có thể lặp từng ca khi sửa.

```json
{
  "game:test:spec": "node --test scripts/game/test-spec-campaign.mjs scripts/game/test-spec-fixtures.mjs scripts/game/test-spec-paddle.mjs scripts/game/test-spec-lines.mjs scripts/game/test-spec-voice-run.mjs scripts/game/test-spec-props.mjs scripts/game/test-spec-audio.mjs scripts/game/test-spec-text.mjs",
  "game:test:trip": "node --test scripts/game/test-spec-room.mjs",
  "game:test:bots": "node --test scripts/game/test-spec-bots.mjs"
}
```

## Nội dung gửi người giữ docs/README.md

```markdown
| Tài liệu | Trạng thái | Phạm vi |
| --- | --- | --- |
| [Đạo cụ trên sông](../art/props/README.md) | `active` | Hướng dẫn dựng 15 GLB, hệ trục, nút động vật và kiểm tra hình học. Luật chơi theo đặc tả v0.5 và Map v0.9. |
```

## Nội dung gửi người giữ changelogs.md cho mục Chưa phát hành

- Cập nhật dự báo gió ngang của Bạn Máy khi qua cửa gắt. Tính cả lực còn lại của cú chèo ghìm gió. Tăng ưu tiên khoảng hở ở hàng trụ thứ hai khi gió đẩy về phía khe đầu. Bài kiểm phát hiện cả lần cạ trước khi hồi sinh. Bổ sung kết quả chơi thử hai trình duyệt, kiểm tra hồi sinh và nối lại phòng trong `src/game/CODEX-REPLY.md`. Bổ sung điều khiển ga theo dòng ngang của Map v0.10, chế độ kiểm các cửa trước ghềnh và chẩn đoán trường hợp phòng vẫn chạy nhưng xuồng không tiến. Hiệu chỉnh đầu vào của bảy kịch bản kiểm theo tốc độ nước mới.

- Cải thiện Bạn Máy hai ghế bằng dự báo chuyển động theo dòng chảy, đánh lái trước cửa gắt và tính khoảng hở của cả mũi lẫn đuôi qua hai hàng trụ. Thêm chế độ kiểm cửa chính, hồi sinh đổi hạt theo checkpoint, chạy một mạch và đo chi phí điều khiển từng bước.

- Thêm âm thanh A01–A35 tổng hợp bằng Web Audio, gồm nhạc ba lớp, giọng Khoa theo dấu thanh, âm vật cản và cảnh báo máy tám nhịp. Khi máy lọc xọc, nhạc, môi trường và lời thoại tự hạ âm lượng.
- Thêm lời giới thiệu sáu màn, T01–T40, 28 tiêu đề thua theo bước, nguyên nhân dùng số đo của chuyến và lời tổng kết theo sao. Cập nhật thoại khi dính nước xả, va vịt và rời trạm theo dữ liệu tại lúc xảy ra sự kiện.
- Thêm kiểm thử âm thanh và văn bản, ba lỗi cùng bước trong xoáy và thay chèo sau va chạm ở trạm.

- Đồng bộ bốn GLB Điều hướng và Anh Khoa với gói chuyển động `fa00e15b` ở cả hai mức chi tiết. Kiểm thử nhân vật đạt 88/88, gồm kiểm tra loại bỏ dây treo ở mũi.
- Thêm 15 đạo cụ GLB màu đỉnh, mã dựng bằng Python, bảng mẫu Blender và hướng dẫn tích hợp Babylon.js. Vịt và trâu có nút xoay riêng. Các mẫu tối đa 1.500 tam giác, dừa, chuối và sậy dưới 400 tam giác.
- Thêm 49 câu của Khoa theo Tab 4 và sáu câu hài về phối hợp. Xáo theo hạt chuyến, giới hạn mỗi câu hài một lần trong đoạn, ưu tiên cảnh báo máy và cung cấp mức âm lượng cho câu đang phát.
- Thêm các bài kiểm độc lập về luật chơi, vật lý, trạm và hạt hồi sinh, sao, mã thua cùng bước, lời thoại, GLB, bot hai vai và một chuyến đầy đủ qua giao thức phòng.

## Nghiệm thu bản web

**Cập nhật 24/12/2026 · Lỗi 4 sau hồi sinh đạt 6/6 lượt trên Edge và Chrome.** [Kết quả khóa chuột thật](#kiểm-lại-lỗi-4-trên-edge-và-chrome) ở cuối biên bản. Bot cạ một trụ ở màn 3, seed `100001`, được ghi nhận để theo dõi và không chặn phát hành.

**Đợt kiểm toàn chiến dịch trước đó, 24/12/2026 · Chưa duyệt chơi trọn chiến dịch.** Cổng riêng 4201, cùng máy, lần lượt từng phép thử nặng. Đã chơi trước khi đọc bốn tệp. Tách lượt chơi tay, lái thử qua con trỏ, tua cục bộ và kiểm phòng. Số liệu dưới đây thay cho nhận xét trên bản đã nạp trước Map v0.10 ở đầu biên bản.

### Thẻ thua che cảnh lúc đếm ngược

**Chuyển Claude kiểm tra giao diện hồi sinh.** Ở lượt chơi trước, thẻ “Rắc! Hết một chuyến” vẫn che một phần cảnh khi bộ đếm đã tới **2** rồi **1**. Ở lượt kiểm khóa chuột sau đó trên Chrome, ảnh chụp lúc hiện số 2 đã sạch thẻ. Chưa xác nhận được thời điểm thẻ biến mất trên mọi lượt.

- **Tái hiện tại Bến tập.** Chọn P2, seed 0, đặt xuồng ở s = 77 m, n = 2,6 m, hướng tới đá ở s = 88 m, cùng n, `push = 5.4`. Sau F2, xem hết đoạn phát lại và để phòng tự hồi sinh. Kiểm thêm nhánh bấm “Bỏ qua”. Ở bản đo khóa chuột, cú va xảy ra tại bước 166, s = 84,24 m, tốc độ va 4,67 m/s.
- **Điều kiện đạt.** Khi chuyển từ `fail` sang `count`, ẩn cả thẻ và các nút của lượt cũ ngay từ khung hình đầu hiện số 3. Kiểm cả 3, 2, 1 trên hai ghế. Người chơi cần nhìn rõ xuồng, hướng lái và đoạn sông phía trước. Kết quả 6/6 ở trên chỉ xác nhận khóa chuột và góc lái.

### Lời tổng kết

[winText](text.mjs) làm tròn tổng giây rồi mới tách phút và giây. Áp dụng cho thời gian đến bến, thời gian tính sao, giờ hẹn và phần cộng do hồi sinh. Giữ nguyên dữ liệu đầu vào, cách tính sao và ngưỡng trễ. [Kiểm văn bản](../../scripts/game/test-spec-text.mjs) đạt 13/13, gồm 0 → “0 giây”, 59,5 → “1 phút”, 119,99 → “2 phút”, 451,9 → **“7 phút 32 giây”**. Hai ghế cùng hiện “1 phút 57 giây” cho lượt Bến tập hai sao. Đồng hồ góc trên đang lấy phần nguyên nên còn hiện 1:56 ở cùng thời điểm. Nên thống nhất cách làm tròn trên thẻ kết quả và đồng hồ khi về bến.

### Lỗi cần chuyển cho Claude ngay

1. **P2 nối lại rồi cứ 60 bước lại buông neo.** Bến tập seed 0, ngắt riêng WebSocket P2 trong 6,2 giây lúc 0:20. P1 thấy “Mạng của Điều tốc bị rớt”, sau đó “Điều tốc đã vào lại”. Bấm Chơi tiếp, không ngắt mạng thêm. P2 trở lại ở bước 1207, chạy rồi dừng ở 1267, 1327, 1387, 1447. Khung đều cuối cùng ở P1 lần lượt là 1206, 1266, 1326, 1386, 1446. Lượt còn lại xuống 2, 1, 0, 0. Lần ba đã tắt lái thử P2. Sau khi hết hạn chờ, P1 chạy còn P2 thấy hộp Buông neo khi đồng hồ chạy tới 0:40. Bấm Chơi tiếp lúc khoảng 0:45 mới cầm lái lại được.
   - **Đối chứng trong phòng.** Cho hai ghế chạy, P2 rời rồi vào lại. Giữa `join` và `resume`, nhận một gói trung tính đúng epoch cũ với seq 1207. Khi đếm lại và chạy, phát lệnh từ seq 1 ở epoch mới. Bốn lượt đều ngừng sau đúng 60 bước chạy. Seq cuối gửi là 241, 482, 723, 964, seq được chấp nhận vẫn 1207. Bỏ đúng gói tới sớm thì nhận đến 301 và chạy qua 120 bước. Phép thử này chứng minh đường lỗi, chưa thu từng gói trong lần chơi tay.
   - [net.mjs 19–35, 51](../../web/net.mjs#L19) cho gửi khi socket mở. [main.mjs 94, 192–197](../../web/main.mjs#L94) vẫn có thể gửi số cũ tới khi nhận `welcome`, rồi đặt seq về 0. [room.mjs 175, 215–221](../server/room.mjs#L215) cập nhật seq cả trong lúc dừng. [countdown 57–65](../server/room.mjs#L57) đổi epoch và giữ seq. [116](../server/room.mjs#L116) buông neo khi quá 1 giây. Chặn input đến khi nhận welcome từ đúng kết nối, chỉ nhận input trong count/run và đặt lại mốc seq khi đổi epoch.
2. **Phòng chờ một người không có lối ra.** P2 rời khi chạy, cho qua 30,1 giây. Trong `held`, P1 bấm lần lượt Chơi lại từ trạm, Chơi lại cả màn, Về bến. Hai lệnh đầu bị bỏ qua, lệnh cuối chỉ có phiếu P1. Thêm 601 giây vẫn `held` vì P1 còn ở đó. P2 vào lại mới đếm từ trạm. Xem [room.mjs 248–255, 268](../server/room.mjs#L248), [main.mjs 143–150](../../web/main.mjs#L143) và [bảng dừng](../../web/index.html#L130). Cần nút Rời phòng dùng riêng và ẩn các lựa chọn vô hiệu.
3. **Đếm ngược khi ghế còn trống.** Cả hai rớt mạng, P1 vào lại bấm Chơi tiếp rồi rớt lần nữa trước khi P2 về. Sau lần rớt thứ hai, P1 vẫn có trong `pause.back`. P2 vào bấm Chơi tiếp, phòng đã `count` dù P1 `here=false`. [room.mjs 141–145, 164–184](../server/room.mjs#L141) trả về sớm khi lý do trùng. Xóa xác nhận của ghế vừa rời và kiểm đủ hai người trước khi đếm.
4. **Đổi ý nhưng phiếu cũ vẫn tính.** Khi dừng, P1 chọn từ trạm, rồi chọn cả màn. P1 đồng thời nằm trong cả hai danh sách. P2 chọn trạm, phòng lập tức đếm, cộng một lần thua. Tương tự, P1 xin đổi chỗ chưa được đồng ý, hai người cùng sẵn sàng, Esc rồi biểu quyết Về bến. Lúc quay lại sảnh vẫn còn `swap=P1`. [room.mjs 189–201, 236–250](../server/room.mjs#L189) và [main.mjs 79–84](../../web/main.mjs#L79). Mỗi người chỉ nên có một lựa chọn loại trừ nhau. Xóa đề nghị đổi chỗ khi đi và khi về.
5. **Giá trị sai kiểu vẫn làm thay đổi phòng.** Ở Bến tập, P2 sẵn sàng, P1 gửi `ready` có `on` là chuỗi `"false"` thì phòng chuyển sang đếm. Trong lúc chạy, `pause` với lý do là đối tượng vẫn dừng như Esc. Đã thử qua hàm nhận lệnh của phòng cục bộ. [room.mjs 223–243](../server/room.mjs#L223) nên phân biệt trường tùy chọn vắng mặt với trường có kiểu sai. Mảng ngắn, sai epoch, lặp hoặc lùi seq bị bỏ qua đúng, chỉ còn một gói hợp lệ trong đệm.

### Vào ra nhiều lần, hai người bấm cùng lúc

| Phép thử | Kết quả và cách kiểm lại |
| --- | --- |
| Mở rồi rời đúng thứ tự | Bài máy chủ cho khách vào, đóng socket, trở lại cùng ghế 50 lần. Vẫn chỉ còn 1 phòng của chủ. Ở phép kiểm riêng, mô phỏng P2 vào ra 100 lần, rồi cả hai rời. Sau đúng 600 giây chưa gọi kết thúc, thêm 1/60 giây gọi đúng một lần. Phòng chờ còn người không thuộc diện này. |
| Hai người cùng thao tác | Kiểm cả hai thứ tự nhận lệnh P1 trước và P2 trước. Hai người cùng xin đổi thì đổi đúng một lần. Cùng sẵn sàng thì vào đếm một lần. Cùng Esc và cùng trở lại thì epoch chuyển từ 1 lên 2 đúng một lần. Thử giao diện, hai ghế bấm Đi tiếp màn 1 cùng lúc cùng nhận seed 15143883. |
| **Hai lần mở chế độ tập chồng nhau** | Kiểm riêng [alone](../../web/main.mjs#L72) với [practice](../../web/net.mjs#L59), dùng mô đun thật, đổi cách phân giải đường dẫn cho Node, thay hàm vẽ bằng hàm rỗng và đếm bộ hẹn giờ. 50 lần đợi mở xong rồi đóng còn 0. Gọi `alone('P1')` và `alone('P2')` trước khi lần đầu hoàn tất, có 2 vòng 5 ms. Đóng liên kết đang giữ còn **1 vòng 5 ms**. Chỉ giữ kết quả khởi tạo mới nhất, đóng phiên tới muộn hoặc khóa nút trong khi tải. Đây là phép kiểm hàm, chưa đo mức tăng RAM sau nhiều cú nhấp trên trình duyệt. |
| **Có tin đến sau khi rời** | Trong phép kiểm [online](../../web/net.mjs#L9) với socket giả, bật lag 120, nhận một tin sảnh, đóng ngay trước khi hết trễ. Sau 125 ms, `onMessage` vẫn nhận một tin `room` của phiên cũ. Dọn cả hẹn giờ mô phỏng trễ và kiểm tra đúng phiên trước khi gọi lại. Đã xác nhận trong chế độ giả lập. |
| **Cổng đang bận** | Tạm giữ một cổng cục bộ rồi gọi [start](../server/index.mjs#L155) trên chính cổng đó. Sau khi bắt `EADDRINUSE`, còn 3 bộ hẹn chu kỳ 4, 3.000 và 60.000 ms. Đối chứng mở thành công rồi `close()` còn 0. Nên khởi tạo chúng khi đã lắng nghe hoặc dọn trên nhánh lỗi. Đã dọn toàn bộ bộ hẹn thử. |

**Cần kiểm thêm khi sửa.** Ở sảnh, nút Sẵn sàng gửi riêng với chọn màn và không kèm mã màn mà người chơi đang thấy. Nếu P1 đổi màn trước khi nhận xác nhận cũ của P2, phiếu có thể áp dụng cho màn mới. Gửi kèm màn đã chọn và bỏ xác nhận có mã khác. Khi thử trên LAN, nên kiểm thêm cú bấm Sẵn sàng ở hai đầu lúc đổi màn.

### Hai mươi giây đầu và thử tai

- **Sảnh và giây 0–6.** Thẻ Điều hướng và Điều tốc giải thích được từng nút. Sau đổi vai, khi hết đếm, dòng đầu nói về cả chuyến. P2 chưa biết phải hạ chân vịt trước khi lên ga. Trên lượt P2 giữ ga trước khi hạ, cảnh báo đúng “Chân vịt còn trên không! Bấm chuột trái để hạ” xuất hiện ở giây 4. Nên đưa động tác đầu tiên lên trước khi cần cảnh báo. P1 cần biết mũi cũng quay khi P2 rê chuột.
- **Giây 7–20.** Trên `/web/two.html?lag=120` có hai kết nối thật. Sau khi đổi vai, P2 bấm trái khoảng giây 7, thấy cả hai báo chân vịt dưới nước. Giữ phải khoảng 2,45 giây, hai ghế cùng hiện 3,5 m/s ở giây 14. “Từ từ, tui chưa bám đó!” đúng lúc bắt đầu tăng tốc. Ở giây 18, trên mỗi khung 718 × 720, mẹo dừng ở y = 587, bảng máy bắt đầu ở y = 597. Hết đè lên bảng, nhưng mẹo còn nằm ngay trên động cơ 3D. Chưa đo độc lập mốc 25 ms.
- **Âm thanh thật.** Nghe đầu ra hệ thống trong cảnh chơi tay. Nhấc chân vịt và để máy nóng từ khoảng giây 25, nghe rõ nhịp lọc xọc dồn, tiếng máy và nhạc lùi xuống, rồi tiếng bụp khi máy chết. Nhận ra cảnh báo qua âm thanh. Giọng ú ớ của Khoa nghe được nét cuống và nhịp dấu, cần phụ đề để hiểu chữ. Đề nghị giữ âm lượng chính. Lúc 0/4, cả P1 cũng thấy “Giật tiếp!”. Cho P1 thấy “Chèo giữ hướng”, P2 thấy cách giữ phải và giật ngay lần đầu. Đây là đánh giá một người nghe, chưa có nhóm thử tai.
- **Esc, thẻ và hồi sinh.** Esc ở giây 39 dừng cả hai. Hai ghế cùng đồng ý từ trạm, về s = 15, chân vịt nhấc, hướng thẳng. Với cảnh Bến tập đặt s = 77, n = 2,6, hướng tới đá s = 88, đẩy 5,4, cú va 4,7 m/s làm nứt một chỗ và khách rơi. Thẻ “Rắc! Hết một chuyến” đúng số. Thấy thân xuồng vỡ khi xem lại. Thẻ còn trên màn hình khi đếm tới 2 và 1. Ở chuyến có hai kết nối, F2 tại bước 5232, s = 232,6 m, tự trở lại s = 185 m. Hai ghế đồng nhất thẻ “Đi xuồng, về bơi!” ở lần sau, cú giật 4,18 m/s, ga 44,5%.
- **Đi tiếp.** Lượt hai ghế dùng tay lái thử qua con trỏ sau phần chơi tay. Sau hồi sinh, chuyển từ lái tập sang Bạn Máy ở hai đầu, về Bến tập hai sao tại bước 2725 của lượt cuối. Sang màn 1 cùng seed. Lần tua cục bộ riêng Bến tập đạt ba sao, bước 5846, s = 312,99 m, thẻ hiện “1 phút 35 giây”.

### Tách chuyện ghềnh, mạng và cảnh 3D

- **Màn 1, seed 85752333.** Chạy `voyage(game, {level:1, times:12})` trên trang đã tải trước khi đổi gói cảnh. Hai cửa có trạng thái `bypass`, bảng vẫn ba sao, thông báo “Đi đường vòng cho lành”. Không thấy cây giữa nước trong góc đã quan sát. Tới s = 825,37 m ở bước 15426, bước 25259 vẫn ở 823,02 m. Hơn 163 giây mô phỏng không thêm được một mét nào so với đỉnh, bảng còn 650 m tới bến. Trạm duy nhất đã ở phía sau mà trò chơi vẫn yêu cầu mang Khoa vào trạm.
- **Màn 1, seed 97722401.** Nạp mới với cảnh Bến Tre và `river.mjs` mã `5836d67d`, chạy cùng lệnh. Xa nhất 96,18 m ở bước 1364. Bước 6338, s = 94,02 m, vẫn chạy, nhiệt đỏ và Khoa bám mạn. Đã qua hơn 82 giây mô phỏng kể từ đỉnh. Cả hai phép tua chạy cục bộ. Trường hợp này không cần có rớt mạng để tái hiện.
- **Máy chủ và tệp mới.** Khi máy chủ mở trước lúc thêm các đường dẫn cảnh mới, tải lại trang tại 4201 có thể thấy trang chủ nhưng nút Tạo phòng im, lỗi đọc `NTS.util` ở [journey.mjs](../../web/journey.mjs#L18). Khởi động lại máy chủ 4201 rồi nạp lại trang đã tạo được phòng. Khi so số liệu với 4200, nên so cả bản đã nạp của máy chủ và trang chơi.
- **Lỗi hình trong lần chuyển màn.** Trên `journey.mjs` mã `df7af0c6`, đi tiếp từ Bến tập sang màn 1 seed 15143883. Hai máy đều lặp lỗi đọc `id` từ `null` ở `journey.mjs:262` trong `root → herd` của `world.mjs:115`. Bước 772 hình xuồng vẫn ở giữa mặt sông nhưng s = 25, n = −5,9 m, chạm cát 43%. Bước 1026 hai ghế cùng F5, 9/21 điểm chạm cát. Seed hồi sinh 14211841. Bỏ số đo 165 hình/giây của đoạn này vì vòng vẽ bị ngắt trước khi dựng xong khung. Đã thấy bản cập nhật thêm kiểm tra `metadata?.id` trong khi đang nghiệm thu.

- **Kiểm lại hai trình duyệt sau đổi cảnh.** Trình duyệt tích hợp, P1 dùng chuột trên trang thường. Microsoft Edge, P2 là máy thử dùng chính `online`, `createWorld` và `createBot`, gửi lệnh thật tới cùng phòng trên 4201. Ở Bến tập, P2 đã hạ chân vịt, P1 bấm chèo thấy “Lấy đà”, 3,5 m/s lúc 0:07. Chuyển tiêu điểm ra ngoài khung làm Buông neo. Bấm Chơi tiếp đếm 3. Esc ở 0:18, về sảnh bằng phiếu của hai bên rồi chọn màn 1. Ở 0:02 xét theo hướng xuồng, khúc cua đến ngay trước mặt còn hướng dẫn đang nói về trạm cách 720 m. P1 chèo ở 0:08, có “Bong bóng kìa, có trâu!” ở 0:13, tới 0:22 chạy 4,0 m/s và trạm còn 645 m. Không có lỗi console ở P1. Đã trở về sảnh và rời phòng.
- **Phạm vi.** Đợt mới không điều khiển được giao diện Edge trực tiếp. Đã dùng ghế thử kể trên cho lượt hai trình duyệt. Lượt qua hết Bến tập đến nút đi tiếp, mất mạng 6,2 giây và đọc hai thẻ dùng hai trang ứng dụng đầy đủ trong trình duyệt tích hợp, hai địa chỉ cục bộ và hai WebSocket riêng. Chỉ ngắt đường của một ghế. Lượt Edge và trình duyệt tích hợp qua trọn màn 1 trước khi đổi dòng chỉ dùng làm mốc so sánh. Chưa xác nhận chơi trọn màn 1 với dòng mới, chưa thử hai máy vật lý.

### Kiểm thử lặp lại được

Kiểm ở `33db4f4` với các tệp đang phát triển trong thư mục làm việc. Node 22.19.0. Mã đầu SHA-256 của bản kiểm cuối cho logic là `levels.js af96c07c`, `river.mjs 5836d67d`, `hull.mjs fc360a4f`, `run.mjs 7b1c914e`, `bot.mjs 69ef6d5a`, `index.mjs bf02dcb9`, `room.mjs a3a117de`, `net.mjs 898c13d4`, `main.mjs ab9277ff`. Địa chỉ dòng trong năm lỗi đầu lấy ở lượt chơi lúc `room.mjs` còn `61355e82` và `main.mjs` còn `18d51bb5`. Bản mới thêm dự báo seed nên các dòng sau đó trong hai tệp dịch lần lượt 6 và 7 dòng. Đã lặp lại cả năm lỗi ở mức phòng sau khi đổi seed dự báo.

```powershell
$spec = Get-ChildItem -LiteralPath scripts/game -File -Filter 'test-spec-*.mjs' |
  Sort-Object Name | ForEach-Object { $_.FullName }
node --max-old-space-size=768 --test --test-concurrency=1 --test-reporter=tap $spec
node --max-old-space-size=256 --test --test-concurrency=1 scripts/game/test-room.mjs scripts/game/test-server.mjs
```

**Hai lượt toàn bộ 10 tệp đều đạt 157/177, còn 20 lỗi, không bỏ qua ca nào.** Thời gian 190,0 và 198,9 giây. Hai tệp ngoài bộ đặc tả đạt **17/17** ở cả hai lượt. Khi phòng bắt đầu chọn trước seed của lượt sau, `random: () => .5` của bài Bến tập cứ trả về seed đã dùng. Ca riêng không trả kết quả sau 12 giây. Đã chuyển bộ sinh giả trong [test-spec-room](../../scripts/game/test-spec-room.mjs) sang dãy xác định có số dự phòng. Bến tập vẫn seed 0, hai lượt màn 1 vẫn 4291057 rồi 20261223, giữ nguyên thời hạn và mọi điều kiện kiểm.

| Nhóm | Đạt | Chi tiết lượt cuối |
| --- | ---: | --- |
| Âm thanh, câu thoại, lời theo diễn biến, văn bản, đạo cụ | 72/72 | Lần lượt 13, 22, 9, 13 và 15 ca. |
| [Bot](../../scripts/game/test-spec-bots.mjs) | 0/12 | Ca 14–25, mặc định có hồi sinh, chọn đường vòng. Cả 12 vẫn đang chạy ở bước 90.000 lượt đầu, chưa phát mã thua để hồi sinh. |
| [Hành trình](../../scripts/game/test-spec-campaign.mjs#L401) | 57/59 | Ca 63–64, màn 4 seed 20261223, F1 va trâu ở bước 943 có tốc độ hiệu lực từ 3,5 m/s trở lên. Đường lái dự kiến F2 chưa gặp cú va kết thúc chuyến trong 1.250 bước. |
| [Dàn cảnh](../../scripts/game/test-spec-fixtures.mjs) | 14/17 | Cùng seed 20261223. Ca 88, màn 1, ở bước 167 bán kính 1,4944 m đã vào lõi trước khi kiểm được 8 giây trong vành. Ca 98–99, màn 2, chạm sớm ở bước 249–250, trước tình huống đuôi cạ và lượt qua sạch dự kiến. |
| [Chống chèo](../../scripts/game/test-spec-paddle.mjs#L34) | 12/14 | Ca 126–127, màn 1 seed 20261223, cửa 194 m. Tốc độ đầu 2,59 m/s không còn đưa tốc độ va tới cách ngưỡng 2,5 dưới 0,01 m/s. Đầu 2,60 m/s thì chèo không gãy như dự kiến. |
| [Phòng hai ghế](../../scripts/game/test-spec-room.mjs) | 2/3 | Ca 155, F5 rồi hồi sinh. Esc bước 1.000 và vào lại bước 2.020 đều qua. Xa nhất 97,36 m ở bước 1.400 với ga 100%. Bước 60.000 còn 95,02 m, tốc độ 0,34 m/s, nhiệt 93,4. Chưa đến trạng thái kết quả. |

**Vị trí dừng tại bước 90.000 của bot**, tính bằng mét dọc sông. Cả 12 đều cách đầu ghềnh đầu tiên xấp xỉ 8 m.

| Seed | Màn 1 | Màn 2 | Màn 3 | Màn 4 | Màn 5 | Màn 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 100001 | 474,01 | 97,02 | 114,01 | 922,02 | 111,02 | 714,00 |
| 777123 | 94,01 | 534,03 | 503,01 | 250,02 | 308,00 | 141,01 |

Đây là 13 ca cùng triệu chứng kẹt, gồm 12 chuyến và một phòng. Bảy ca còn lại lệch đường đi hoặc vận tốc đầu vào sau đổi dòng. Chưa đủ căn cứ để kết luận bảy luật tương ứng sai. Giữ nguyên các phép so sánh để kiểm lại sau khi chốt lực nước. Với 1.080.000 lệnh `act()` mỗi đợt, lượt đầu trung bình 0,0974 ms, đỉnh 7,9829 ms. Lượt sau trung bình 0,0998 ms, có đúng một lần 19,9632 ms ở màn 1 seed 100001. Đạt ngân sách trung bình 1,2 ms, chưa bảo đảm đỉnh 12 ms.

### Hội đồng chấm bản chơi

**Kiểm lại lỗi đứng hình.** Đã chuyển lần lượt qua Bến tập và các seed 15143883, 14211841, 97722401 bằng chính `prepare`, `build`, `show`, `render` của Babylon, lấy trạng thái đã đóng rồi mở qua giao thức thật. Mỗi đợt hoàn tất 2 + 111 + 22 + 151 = **286 khung mẫu**. Seed 15143883 đã hiển thị khúc cua và đi qua mốc bước 1026 tới 1100. Đợt cuối dùng `journey.mjs 4a41b433`, `world.mjs 5d719bd6`. Không còn thấy lỗi đọc `id` trong mẫu đó. Lượt này dùng Bạn Máy trực tiếp để tách phần vẽ, không phải bản phát lại chính xác mọi cú bấm qua mạng.

Giữ thang chấm của vòng web trước, mỗi mục con tối đa 20. Điểm là nhận xét của người kiểm trên các cảnh đã quan sát. Đội dev đối chiếu logic phòng và nhóm gameplay phản biện việc nối lại. Chưa có khảo sát người chơi trẻ.

| Hạng mục | Điểm | Căn cứ |
| --- | ---: | --- |
| Mỹ thuật khi chơi | **82/100** | Đọc hướng 16, ổn định 16, tầm nhìn và HUD 14, nét nhân vật 19, động tác 17. Dừa, cầu, nhà sàn, lục bình tím và phản chiếu tạo được cảm giác ở miền Tây. Ba màu áo dễ phân vai. Gặp ghềnh, bọt trắng và mặt nước che đoạn giữa thân xuồng, khó thấy bàn tay Khoa. |
| Hài | **83/100** | Tình huống 18, phản ứng Khoa 18, nhịp thoại và âm 18, đa dạng 14, không cản lái 15. Câu “Cái cù lao biết nhai cỏ kìa!” đến ngay khi có dấu hiệu trâu. Cú bõm và giọng cuống có duyên. Chữ “Thong thả 10” sát nét mặt hoảng dễ khiến người mới hiểu nhầm. |
| Trải nghiệm hai ghế | **72/100** | Học hai vai 12, phản hồi 16, phối hợp 17, báo trước 15, thua và nối lại 12. Hạ chân vịt, báo tốc độ và nhịp chèo đọc được. Trừ điểm vì tái neo, phòng chờ không có lối ra và lựa chọn cũ còn hiệu lực. |
| Cận mặt Khoa | **78/100** | Đọc nét 23/25, cắt và che 14/25, ổn định 17/20, diện tích 12/15, ảnh hưởng tới lái 12/15. Lúc va đá ở 1280 × 720, chân dung nở thêm khoảng 64 px về trái và phía dưới so với viền trắng. Trên khung hẹp, dòng đỏ báo bám lấn mép khung mặt. |

### Năm việc nên sửa trước lần duyệt tiếp

1. **Mở đường qua ghềnh bằng lệnh chơi thật.** Kiểm gia tốc dọc ở dốc ra, thử thẳng và có chèo với dòng lõi đã chốt. Đo lại 12 hành trình và ca 155, giữ nguyên giới hạn bước. Khi đã qua trạm cuối, hướng dẫn người chơi đến bến còn lại.
2. **Khôi phục sau rớt mạng trong một lần bấm.** Chỉ phát điều khiển sau khi nhận ghế, tách số thứ tự theo lượt, bỏ xác nhận của người vừa mất kết nối. Sau 6,2 giây ngắt, cần chạy qua ít nhất 120 bước liên tục mà không tự trừ thêm lượt.
3. **Cho người còn lại thoát phòng và đổi lựa chọn.** Bổ sung Rời phòng khi chờ, hủy phiếu cũ theo từng người, xóa yêu cầu đổi vai khi đi và về, chốt đúng màn hai bên đã chọn. Kiểm cả lúc chỉ còn một người.
4. **Dạy động tác đầu theo vai ngay khi đếm.** P2 thấy “Bấm trái hạ chân vịt, giữ phải lên ga”. P1 thấy “Trỏ phía trước rồi bấm trái để chèo”. Nói về cờ xanh khi gần trạm. Chỉ người cầm máy cần thấy số lần giật.
5. **Để người chơi nhìn rõ nguyên nhân và cú hài.** Dời mẹo khỏi vùng máy 3D, giảm bọt ngay trên tay bám, co viền chân dung cùng hình và đổi “Thong thả 10” thành “Giận 10” khi Khoa gặp nạn. Cho thấy thân xuồng gãy trước khi mở thẻ, thu thẻ khi bắt đầu đếm hồi sinh.

### Dòng chuyển cho người giữ changelog

Theo [hợp đồng chia việc](CONTRACT.md), nhờ Claude đưa dòng sau vào mục Chưa phát hành của `changelogs.md` cùng thay đổi tương ứng.

- Hiển thị thời gian về bến, giờ hẹn và phần cộng khi tính sao theo phút và giây tiếng Việt. Thêm kiểm thử làm tròn qua mốc phút và cấp seed dự phòng cho bài kiểm phòng khi dựng trước màn kế tiếp. Bổ sung kết quả nghiệm thu hai ghế, thời điểm tái neo và số đo kẹt ghềnh trong `src/game/CODEX-REPLY.md`.

### Kiểm lại lỗi 4 trên Edge và Chrome

**Đạt 6/6 lượt.** Sau khi xuồng tự hồi sinh, con trỏ hiện “thẳng” tại x = 596,9 và y = 293,1 px. Góc máy P2 là **0°**, xuồng ở s = 15 m, n = 0 m. Trong 1.729 mẫu từ lúc bắt đầu đếm lại đến ít nhất bước 222, không thấy con trỏ vọt tới góc trên phải (1280, 0) hay máy tự bẻ −40° như bản 02:27.

**Cách thử.** Windows, cổng 4201, trang chơi mở trực tiếp ở 1280 × 720. Tải mới từng lượt, dùng [đúng cảnh cũ](#kiểm-lại-hai-bản-web-lúc-0227-và-0239) ở Bến tập, seed 0, ghế P2. Đặt xuồng một lần ở s = 77, n = 2,6, hướng tới đá ở s = 88, n = 2,6, `push = 5.4`. Cả sáu lượt đều F2 ở bước 166, s = 84,24 m, va 4,67 m/s. Xem hết thẻ “Xuồng cần thợ mộc”, để phòng tự hồi sinh. Trên mỗi trình duyệt, hai lượt bấm nút mở cảnh và một lượt nhấn Enter với chuột ở thanh tiêu đề ngoài vùng chơi. Sau khi bắt đầu, không rê chuột, bấm thêm hay đổi tiêu điểm.

| Trình duyệt Windows | Đạt | Các bước thực đo sau hồi sinh theo từng lượt | Bước cuối |
| --- | ---: | --- | --- |
| Microsoft Edge 159.0.4402.78 | 3/3 | 68 và 144 · **68 và 143** · 70 và 143 | 222 · 222 · 222 |
| Google Chrome 159.0.8154.113 | 3/3 | **68 và 143** · 68 và 144 · 69 và 143 | 223 · 223 · 222 |

Mỗi trình duyệt có một lượt lấy được đúng cả hai mốc từng lỗi. Khi trình duyệt xử lý nhiều bước giữa hai lần đọc, bảng ghi bước đầu tiên đọc được sau mốc. Tất cả mẫu lúc đã chạy lại đều có góc lệnh, góc ngắm và góc máy bằng 0°.

**Bằng chứng khóa thật.** Mỗi lượt ghi đủ ba sự kiện `pointerlockchange` có `isTrusted = true`. `document.pointerLockElement` lần lượt là `canvas#view` khi đếm lần đầu, `null` khi thua và `canvas#view` khi đếm lại. Không có `pointerlockerror` hay mất tiêu điểm. Không chèn chuyển động chuột giả. Sáu nhật ký JSON nằm cục bộ trong `.motion-work/coop/acceptance/`, ngoài Git. Mã đầu SHA-256 của bản thử là `input.mjs c2293b0a`, `main.mjs ab9277ff`, `scenes.mjs fc8b8bbf`.

**Chi tiết khi đếm ngược.** Ở mẫu lấy sau 102–121 ms, `seats.P2.last.angle` còn +11,9° cả sáu lượt, trong khi góc máy vẫn 0°. Tới mẫu 330–356 ms, lệnh đã về 0° và chữ “thẳng” đã hiện. Không thấy lệch hướng khi bắt đầu chạy. Có thể giữ lệnh trung tính trong lúc [chờ khóa chuột](../../web/input.mjs#L90) đến khi [đặt xong điểm ngắm](../../web/main.mjs#L336).

**Phạm vi kết luận.** Chốt lỗi 4 cho tình huống tự hồi sinh ở Bến tập. Ghi nhận theo Claude rằng Bạn Máy cạ một trụ trên trình duyệt ở màn 3, seed `100001`. Ca này không chặn phát hành. Đợt này không chạy lại bot hay bộ kiểm toàn chiến dịch.

HẾT NGHIỆM THU

## Bạn Máy trên Map v0.10

**Đã về bến ở cả 6 màn với hai seed `100001` và `777123`.** Bản trước khi chỉnh bot đạt 10/12 chuyến đường vòng nếu cho hồi sinh. Cả hai ca hết 90.000 bước đều ở màn 6, sau khi đổi seed. Với `46376391` xuồng kẹt gần gỗ ở 686,82 m. Với `36959647` xuồng dừng ở 765,76 m. Bản mới thắng ngay lượt đầu ở cả hai cách đi, giữ 90.000 bước mỗi lượt và tối đa 16 lượt trong bài kiểm.

### Kết quả kiểm

Mốc `33db4f4` đã chứa `292f1b6`. Mã đầu SHA-256 của các tệp trên máy lúc đo là `levels.js af96c07c`, `hull.mjs 95cc4982`, `river.mjs 5836d67d`, `run.mjs 7b1c914e`, `bot.mjs eca6dc58`. Từng bộ chạy riêng trong Node 22.19.0. Mỗi ô là số bước đến đích ở seed 100001 rồi 777123. Giữ nguyên API `act()`, `want()`, `route()` và các lệnh điều khiển của hai ghế.

| Lộ trình | Màn 1 | Màn 2 | Màn 3 | Màn 4 | Màn 5 | Màn 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Nhánh vòng mặc định | 27717 / 27459 | 31640 / 31712 | 35623 / 35812 | 39361 / 39388 | 42839 / 42773 | 46647 / 46259 |
| Cửa chính | 25242 / 24922 | 28317 / 28347 | 31754 / 31595 | 35194 / 35120 | 38946 / 38888 | 42527 / 42377 |

- **Nhánh vòng** đạt 12/12, qua cả 54 nhánh. Màn 1 được 3 sao, các màn 2–6 được 1 sao theo luật đi vòng. Khi bật `BOT_BUDGET=1`, 447.230 lần gọi `act()` trung bình 0,1040 ms, đỉnh 7,4321 ms, không lần nào vượt 12 ms.
- **Cửa chính** đạt 12/12 chuyến 3 sao, sạch 54/54 cửa đôi. Trong 403.229 lần gọi, trung bình 0,1235 ms, đỉnh 9,2366 ms. Ca cạ trụ màn 3 seed 100001 từng thấy trên trình duyệt đã qua sạch trong Node. Chưa kiểm lại trình duyệt ở đợt này.
- **Bộ `game:test`** đạt 187/187, không bỏ qua. Đọc đúng danh sách 11 tệp từ `package.json` và chạy với `--test-concurrency=1`. Ca hai ghế #165 đã qua F5, hồi sinh, Esc và nối lại, về đích ở bước 27.684 với 14.154 cặp trạng thái, 6 câu thoại.
- **Thời gian ngoài bộ kiểm.** Lượt riêng ghi quỹ đạo nhánh vòng có 2/447.347 lần trên 12 ms, lần lượt 15,500 ms ở màn 2 và 14,283 ms ở màn 5, cùng seed 100001. Các số đo trên máy này chưa bảo đảm đỉnh 12 ms ở mọi lượt.

### Bot đã thay đổi gì

[Bot](bot.mjs) dự báo dòng dọc qua năm mặt cắt trên dốc. Tại cửa chính, tính riêng năm vị trí theo góc thân xuồng. Ngoài bán kính hút của xoáy, chỉ giữ thành phần ngang thân của gia tốc dòng như [mô phỏng](hull.mjs#L109). Dự báo và lệnh thật dùng chung [quy tắc ga](bot.mjs#L177). Bắt đầu cân nhắc làm mát từ 110 m trước ghềnh, nhả sâu khi nước êm, giữ lực lái trong dòng ngang, lấy đà từ 8 m trước cửa vào và đặt ga mục tiêu 93–100% qua lõi. Không phân nhánh theo seed hoặc số màn.

Ở lượt ghi quỹ đạo, cả 30 ghềnh đều qua trong 5,85–9,83 giây tính từ đầu tới cuối 16 m. 178 mẫu cách nhau 0,2 giây trong các lõi đều từ 98,3% ga. Không có va chạm, lọc xọc hay điểm đáy chạm cát trong lượt này. Đó là thời gian đi có đà, có cả dòng lân cận.

### Chín tình huống đã chỉnh

Ba tệp kiểm [hành trình](../../scripts/game/test-spec-campaign.mjs), [dàn cảnh](../../scripts/game/test-spec-fixtures.mjs) và [chống chèo](../../scripts/game/test-spec-paddle.mjs) từ 81/90 lên **90/90**. Số thứ tự trong bộ đầy đủ dịch 5 vị trí. Đã đối chiếu từng tên. Giữ nguyên luật, giới hạn bước, thời điểm bẻ lái và các ngưỡng kiểm.

| Số cũ → số lúc kiểm | Dữ liệu vào và kết quả |
| --- | --- |
| 63, 64 → 68, 69 | Màn 3 seed 100008, từ trạm 4, ngắm lệch trái 1 m, đặt ga 75%. Va cửa ở bước 2060 với 3,446 m/s. Xuồng có 0 vết nứt cũ nhận F1 kèm F8. Có 2 vết nhận F2 kèm F1 và F8. |
| 68, 69 → 73, 74 | Màn 4 seed 20261223, giữ hai đường ngắm cũ. 80% ga gặp trâu ở bước 1015, 3,163 m/s, F1. 75% ga ở đường kia va bước 1011, 4,521 m/s, F2 kèm F1. |
| 93 → 98 | Màn 1 seed 20261223, góc đầu lệch tiếp tuyến 0,1 rad, vận tốc dọc thân −3,2 m/s, bán kính đầu 4,8 m. Xuồng tự trôi đủ 480 bước trong vành 1,5–5 m rồi F3. |
| 103, 104 → 108, 109 | Màn 2 cùng seed, hai ca cùng vận tốc dọc 2,15 và ngang 1,10 m/s hướng khe sau. Không bẻ lái, tâm lọt bước 278, đuôi cạ bước 280. Bẻ từ bước 219, tâm lọt bước 279 và ra sạch bước 341. |
| 131, 132 → 136, 137 | Màn 1 cùng seed, cửa 194 m. Cùng vận tốc đầu 2,605 m/s, cách hàng đá 4,42 và 4,40 m. Chống 24 bước va 2,497976 m/s, chèo nguyên. Chống 23 bước va 2,502204 m/s, chèo gãy. Cả hai đều kiểm sai số dưới 0,01 m/s quanh 2,5. |

Chín ca trên lệch do điều kiện xuất phát và đường lái cũ. Chưa thấy sai luật trong các ca này.

### Bốn cua sau xoáy cần người chơi thử

Ưu tiên **màn 5 ở 1.298 m** và **màn 6 ở 1.450 m**. Người lái phải đổi hướng khi dòng đẩy ngang vẫn tăng. Ở cả bốn cua, đầu cung mới chỉ cách đỉnh xoáy 12,5 m. Trên quỹ đạo nhánh vòng, khoảng này mất 3,2–4,6 giây. Nên báo trước chiều cua kế ngay khi thấy xoáy. Trái và phải tính khi nhìn xuôi dòng.

| Màn, mét dọc sông | Vì sao dễ sai | Cách phối hợp nên thử |
| --- | --- | --- |
| 5 · xoáy 371 → cua trái R24 ở 383,5–421,5 | Tâm xoáy bên phải, đá ở bên trái tại 406 m. Hai seed đều có đá. Ở seed 100001, dòng ngang đã đẩy sang phải 0,85 m/s ngay tại đá. | P1 báo đá bên trái khi qua đỉnh. P2 đưa xuồng từ lối ngoài bên trái về bên phải đá, rồi trả lái trước khi dạt vào bờ phải. |
| 5 · xoáy 1.298 → cua trái R26 ở 1.310,5–1.348,5 | Hai dòng đẩy sang phải liên tiếp. Đo ở 1.357 m được 3,24 m/s trên cả hai seed. Ở seed 777123, có lúc một góc ngoài của thân vượt mép nước sâu khoảng 23 cm ở 1.360,62 m, dù cả 21 điểm đo đáy vẫn sạch. | P1 chèo bù về trái, P2 giữ lực lái sau đỉnh cua. Theo dõi cả đuôi xuồng đến hết đoạn dòng thứ hai ở 1.382 m. |
| 6 · xoáy 401 → cua phải R25 ở 413,5–451,5 | Đá ở 436 m đổi bờ theo seed. Với 100001 đá bên trái, 777123 đá bên phải và có dòng đẩy sang phải khoảng 0,91 m/s. Học thuộc một đường né dễ đâm đá. | P1 gọi **phía có đá**. Với 100001 đi bên phải đá, với 777123 đi bên trái. P2 cần nhìn qua mũi trước khi tăng ga. |
| 6 · xoáy 1.450 → cua phải R23 ở 1.462,5–1.500,5 | Seed 100001, dòng ngang đẩy trái 3,34 m/s ở 1.499 m. Seed 777123 có đá trái ở 1.485 m, rồi chỉ còn 5,5 m từ cuối cua đến ghềnh 1.506–1.522 m. | Ở seed 100001 phối hợp giữ mũi về phải qua đuôi cua. Với 777123 hạ nhiệt sớm, tránh đá sang phải rồi lấy lại hướng thẳng và tăng ga trước khi vào eo. |

Khoảng hở trên đo từ sáu điểm ở hai mép thân đến đường cách bờ 1,5 m, tách riêng với lưới đáy 21 điểm dùng cho F5. Đây là đánh giá từ quỹ đạo và thao tác mô phỏng. Chưa có tỷ lệ hoàn thành của người chơi thật.

### Thử phối hợp hai ghế trên bốn cua

Phát lại lệnh đã chạy từ bến đến đỉnh xoáy. Đối chiếu bước, vị trí, góc, vận tốc, tốc độ quay và nhiệt trùng nhau ở đầu mỗi nhóm. Sau đó cho bot tiếp tục phản ứng với xuồng thật trong mô phỏng. Mỗi lượt quan sát 85 m từ đỉnh, tối đa 60 giây. Độ trễ dưới đây chỉ áp dụng cho lệnh góc P2, giữ nguyên xử lý ga và chân vịt.

- **P1 vẫn chèo.** Bốn cua × hai seed × trễ 0, 0,5 hoặc 1 giây. Cả 24 lượt qua hết 85 m, không va vật rắn. Một lượt trễ 0,5 giây, màn 5 seed 777123, có 1/21 điểm đáy chạm cát tại 1.374,31 m.
- **P2 chậm 0,5 giây, P1 nghỉ 0, 4 hoặc 8 giây ngay từ đỉnh.** Cả 24 lượt đi hết đoạn. Màn 6 seed 777123, khi P1 nghỉ 8 giây, xuồng đâm đá ở 1.482,01 m với 1,792 m/s và cạ lại ở 1.485,81 m. Hai lượt 0 và 4 giây cùng trạng thái đầu đều tránh được đá. Màn 5 seed 777123, P1 nghỉ 4 giây làm 4/21 điểm đáy chạm cát tại 1.373,09 m, nghỉ 8 giây có 2/21 điểm tại 1.372,03 m. Màn 5 seed 100001, nghỉ 8 giây có 4/21 điểm tại 414,21 m. Các lượt này chưa đến mức F5.
- **Gợi ý cho buổi thử người thật.** Đặt ưu tiên vào hai đoạn 1.298–1.383 m và 1.450–1.535 m. Theo dõi lúc P1 gọi phía có đá, P2 bắt đầu trả lái và thời điểm P1 ngừng chèo. Đếm riêng lượt về được và lượt qua sạch. Một lần nghỉ lâu hơn không nhất thiết luôn gây hậu quả nặng hơn.

### Chỗ cần đối chiếu với thông số dòng đã chốt

[Đặc tả dòng v0.10](../../docs/map/mechanics-and-parameters.md#L45) ghi tổng dòng lõi −5,04 m/s. [Hàm stream](river.mjs#L134) cộng cả phần chuyển tiếp của luồng kế bên. Đo độc lập ở trục giữa sông bằng `createRun({ level, seed: 100001 }).river.stream(s, 0)` cho thấy **2 trong 30 ghềnh** có dòng dọc mạnh hơn trị số này.

- **Màn 4, ghềnh 1.931–1.947 m.** Dòng ngược 1.961–1.995 m lên dần từ 1.927 m. Tại 1.941 m tổng là **−5,732 m/s**. Bot mất 9,83 giây để qua, nhiệt cao nhất trong ghềnh khoảng 90.
- **Màn 6, ghềnh 2.244–2.260 m.** Dòng ngược 2.277–2.311 m bắt đầu lên từ 2.243 m. Tại 2.254 m tổng là **−5,584 m/s**. Bot mất 9,17 giây, nhiệt lên gần 96. Người lái cần tranh thủ làm mát trước chuỗi xoáy 2.174 m, đá 2.204 và 2.222 m. Nếu nhả sâu ngay giữa dòng ngang 2.203–2.234 m, xuồng dễ mất lực lái. Bản thử đầu đã mắc ở 2.214,30 m.
- **Các đoạn khác nên thử tay.** Ở màn 6 seed 777123, ghềnh 133–149 m từng khiến bot cũ chạm nhiệt 100, chết máy và F5 tại 147,13 m. Ở màn 4 seed 100001, sau ghềnh 914–930 m còn gỗ trôi ngang ở 950 m. Bot cũ va ở 948,79 m, tốc độ va 3,327 m/s và F1. Cần nhìn đường ra khi vẫn đang vượt lõi.

Hai cặp dòng cua ở 1.357 m màn 5 và 1.499 m màn 6 có phần tăng và giảm lực chồng nhau dù khoảng chính rời nhau. Đây là số đo tổng tại mặt cắt, chưa có kết luận về chủ đích cộng dồn. Giữ nguyên toàn bộ tham số dòng, địa hình, vị trí vật cản và luật game.

### Chạy lại và chuyển changelog

```powershell
$files = ((Get-Content -Raw -Encoding UTF8 package.json | ConvertFrom-Json).scripts.'game:test' -split ' ') | Where-Object { $_ -like 'scripts/game/*.mjs' }
node --max-old-space-size=640 --test --test-concurrency=1 --test-reporter=tap $files
$env:BOT_MODE = 'checkpoint'
$env:BOT_GATE = 'bypass'
$env:BOT_BUDGET = '1'
node --max-old-space-size=640 --test --test-concurrency=1 --test-reporter=tap scripts/game/test-spec-bots.mjs
$env:BOT_GATE = 'main'
$env:BOT_BUDGET = '0'
node --max-old-space-size=640 --test --test-concurrency=1 --test-reporter=tap scripts/game/test-spec-bots.mjs
```

Trong lượt cửa chính, bài kiểm vẫn đo thời gian từng lệnh. Chỉ lượt nhánh vòng bật điều kiện đánh trượt theo thời gian. Nhật ký cục bộ ở `.motion-work/coop/v10/` gồm `checked.log`, `main.log`, `suite.log`, `r2.json`, `lag.ndjson` và `paddlepause.ndjson`.

Nhờ Claude ghi cùng thay đổi trong mục Chưa phát hành của `changelogs.md` theo [phân công](CONTRACT.md). Bạn Máy dự báo lực trên thân theo Map v0.10, làm mát trước ghềnh và giữ lái trong dòng xiên. Hiệu chỉnh đầu vào chín ca kiểm tra, giữ nguyên ngưỡng luật và giới hạn bước. Ghi số đo bốn cua sau xoáy và hai điểm dòng chồng tại `src/game/CODEX-REPLY.md`.

BOT v0.10 XONG

## Rà mạng sau bản sửa v0.10

Đợt này chỉ đọc mã. Không mở trình duyệt, chạy máy chủ, mô phỏng hay bộ kiểm thử trong lúc Claude đo sáu màn. Các bước dưới đây là tình huống suy ra từ mã để kiểm lại. Mốc rớt 6,2 giây rồi đi tiếp hơn 700 bước là kết quả Claude báo. Chưa đo lại độc lập.

### Đối chiếu năm lỗi cũ

| Tình huống | Xử lý hiện tại |
| --- | --- |
| Cứ 60 bước lại buông neo | [Máy khách](../../web/main.mjs#L213) đợi `welcome` mới phát thao tác chuột. [Phòng](../server/room.mjs#L225) chỉ nhận trong `count/run`, lọc theo epoch và [đặt lại seq](../server/room.mjs#L63) khi đếm. Gói sớm trong lúc dừng không còn chặn seq mới. |
| Còn một người trong `held` | [Bảng dừng](../../web/main.mjs#L162) hiện Rời phòng và ẩn hai nút chơi lại. [Về bến](../server/room.mjs#L202) chỉ cần người đang có mặt đồng ý. |
| P1 xác nhận rồi rớt lần hai | [leave](../server/room.mjs#L186) xóa P1 khỏi `pause.back` kể cả khi lý do dừng vẫn là mạng. P2 xác nhận riêng sẽ còn phải chờ P1. |
| Đổi từ trạm sang cả màn, xin đổi chỗ còn sót | [agree](../server/room.mjs#L196) gỡ phiếu cũ trong nhóm biểu quyết, trừ Bỏ qua. Đề nghị đổi chỗ được xóa lúc rời, xuất phát, đổi vai và về sảnh. Còn giao nhau với Chơi tiếp và Sẵn sàng, xem bên dưới. |
| Sai kiểu và xác nhận nhầm màn | [receive](../server/room.mjs#L234) kiểm kiểu `on`, `reason` và bỏ `ready` khác màn. [Các nút hiện tại](../../web/main.mjs#L88) gửi mã màn. Trường này vẫn tùy chọn cho các lệnh cũ, gồm [bài kiểm phòng](../../scripts/game/test-room.mjs#L22). |

Đã đối chiếu [các ca hồi quy](../../scripts/game/test-room.mjs#L164). [Hai lần mở tập](../../web/main.mjs#L75) đã có số thứ tự và đóng phòng khởi tạo muộn. [Nhánh lỗi mở cổng](../server/index.mjs#L170) đã dọn cả ba bộ hẹn giờ.

### Còn gì cần sửa theo thứ tự ưu tiên

1. **Ghế vắng có thể giữ chuột và tích lệnh.** P2 bấm Esc lúc đang chạy, giữ cửa sổ có tiêu điểm và để hết 30 giây. [Phòng](../server/room.mjs#L279) đánh dấu `away` rồi đếm. [Máy khách](../../web/main.mjs#L141) vẫn gọi `enterPlay`, [kích hoạt chuột](../../web/input.mjs#L88) và gửi tối đa khoảng 60 lệnh/giây. Trong `run`, [receive](../server/room.mjs#L230) vẫn thêm vào hàng đợi, còn [take](../server/room.mjs#L75) bỏ qua cả lấy lệnh lẫn giới hạn sáu gói khi `away`. Hàng đợi tăng cho đến khi ghế được đặt lại. Nhánh thứ hai là P2 mất tiêu điểm trong lúc đếm, rớt mạng rồi vào lại và bấm Chơi tiếp. [resume](../server/room.mjs#L170) ghi nhận `back` nhưng nhánh xóa `away` bị bỏ qua. Nên tắt khóa và gửi chuột khi vắng, bỏ lệnh của ghế vắng trước khi ghi đệm, xóa `away` và làm sạch lệnh khi người đó chủ động trở lại. Kiểm cả hai đường với điều kiện hàng đợi trống và chỉ cần một lần bấm.

2. **Phiếu cũ vẫn có thể quyết định thay cho lựa chọn cuối.** Ở thẻ kết quả, P1 bấm Về bến rồi Đi tiếp. P2 bấm Về bến. Hai phiếu vẫn đủ để đưa cả đội về sảnh, dù P1 đã sẵn sàng đi tiếp. Đảo thứ tự hai nút của P1 thì `ready` vẫn có thể khởi hành khi P2 chọn đi tiếp cùng màn. Trong lúc cả hai cùng dừng, P1 chọn trạm rồi Chơi tiếp, P2 chọn trạm thì phòng vẫn cộng một lần thua và về trạm. Phiếu trạm cũng còn nếu P1 rời rồi vào lại trước hạn chờ. [Các nút](../../web/main.mjs#L91) đi qua ba đường riêng là [resume](../server/room.mjs#L170), [agree](../server/room.mjs#L196) và [ready](../server/room.mjs#L237). Nên để lựa chọn mới hủy những xác nhận xung đột của chính ghế đó, xóa phiếu khi rời, giữ Bỏ qua độc lập.

3. **Bấm Chơi tiếp trong lúc nối lại có thể mất lệnh nhưng vẫn khóa chuột.** Đang ở bảng dừng, rớt mạng, bấm Chơi tiếp trước khi kết nối mở lại. [send](../../web/net.mjs#L53) bỏ lệnh, [nút](../../web/main.mjs#L91) vẫn gọi `hand.lock()`. Khi nhận lại cùng pha `pause`, [phase](../../web/main.mjs#L138) trả về trước khi nhả chuột. Điều kiện `seated` hiện chỉ bảo vệ gói chuột. Nên khóa các nút gửi lệnh phòng đến khi nhận ghế và trạng thái phòng mới, giữ Rời phòng dùng được. Nhả chuột khi mất kết nối hoặc khi lệnh không gửi được.

4. **Đúng màn nhưng sai vai khi hai bên bấm sát nhau.** P1 xin đổi chỗ. P2 đồng ý ngay khi P1 bấm Sẵn sàng trên giao diện cũ. Nếu [đổi ghế](../server/room.mjs#L212) đến trước, [máy chủ đã đổi vai](../server/index.mjs#L77) cho kết nối của P1. Lệnh sẵn sàng đến sau vẫn đúng mã màn nên tính cho vai mới. Nên gửi cả vai đang thấy hoặc số phiên sảnh và bỏ xác nhận đã cũ. Kiểm cả hai thứ tự nhận lệnh.

5. **Mốc thời gian còn dùng chung qua hai kết nối.** Trong [online](../../web/net.mjs#L16), nếu đã im hơn 7 giây và nhịp [kiểm tra](../../web/net.mjs#L45) rơi sau khi kết nối mới mở nhưng trước phản hồi đầu tiên, `heard` cũ có thể làm đóng ngay kết nối mới. Đặt lại mốc lúc mở từng kết nối. Riêng chế độ giả lập trễ, [tin chờ](../../web/net.mjs#L28) đã bị loại khi chủ động đóng hoặc thay socket. Giữa `onclose` bất ngờ và lần nối kế, `ws === mine` vẫn đúng nên tin cũ có thể lọt qua. Nên ngừng nhận tin chờ của kết nối đó ngay trong `onclose`.

### Khoa báo chiều cua sau xoáy

Đã thêm [hai câu](lines.mjs#L80) theo chiều xuôi dòng. [Hướng lấy từ cung kế tiếp](lines.mjs#L152) trong [dữ liệu bản đồ](../map/levels.js#L125). Đá và dòng đẩy có thể thay đổi theo seed nên câu chỉ báo hướng, không yêu cầu bẻ lái ngay giữa xoáy.

| Màn | Khoảng được phát theo mét dọc sông | Cua kế tiếp | Lời Khoa |
| --- | --- | --- | --- |
| 5 | 1.288–1.298 m | Trái R26 từ 1.310,5 m | V01 · “Qua xoáy là cua trái nghen!” |
| 6 | 1.440–1.450 m | Phải R23 từ 1.462,5 m | V02 · “Qua xoáy là cua phải nghen!” |

[Cửa sổ nhắc](lines.mjs#L324) tính theo vị trí dọc sông, kể cả khi đi lối ngoài. Còn 12,5–22,5 m trước cua khi bắt đầu nói. Mỗi lượt đề nghị tối đa một lần, dựng lại sông khi hồi sinh thì được nhắc lại. Giữ giãn cách 4 giây, khoảng im quanh lọc xọc và ưu tiên cao hơn cho Khoa bám mạn. Nếu hết khoảng nhắc mà chưa thể nói thì bỏ câu. [Phòng](../server/room.mjs#L113) gửi cùng sự kiện cho hai ghế, [trang chơi](../../web/main.mjs#L225) phát giọng 1,8 giây theo cấu hình và hiện phụ đề 2,4 giây. Chưa nghe thử hoặc đo thời điểm hiện thực tế.

Khi hết đợt đo, nên kiểm hai seed 100001 và 777123, đi lối ngoài, lùi qua mốc, hồi sinh và để máy lọc xọc đúng lúc sắp nhắc. Nhờ Claude bổ sung vào mục Chưa phát hành của `changelogs.md` theo [phân công](CONTRACT.md#L15) rằng Khoa báo trước chiều cua sau hai xoáy ở màn 5 và 6. Giữ nguyên vật lý, bản đồ và mã mạng.

RÀ MẠNG XONG

## Bạn Máy qua cửa chính và vòng vẽ Babylon.js · 2026-12-24

**Đã tái hiện và sửa cú cạ M1-GATE-941.** Chỉ bỏ đồng hồ thì seed 100001 vẫn cạ hàng đầu ở bước 15.879, tại 939,76 m. Lúc chuyển sang lái qua cửa ở 919,51 m, P1 vừa chèo được 0,033 giây, còn 22 bước tạo lực. Dự báo cũ chỉ tính phần còn lại của nhịp chèo khi có gió theo một hướng. Tại đây gió bằng 0. [Dự báo mới](bot.mjs#L624) tính lực và mômen của nhịp đang diễn ra ở cả hai hướng, kể cả lúc lặng gió.

- [Bot](bot.mjs#L601) lập bảng dòng nước từ 25,5 m trước hàng đầu, chuyển lái ở 21,5 m. [Số lần tính](bot.mjs#L650) phụ thuộc bước mô phỏng. Mỗi bước chạy tối đa tám phần của bộ giải, trong đó tối đa sáu lần dự báo quỹ đạo. Hai mảng sai số được dùng lại trong một nhịp. Không đọc đồng hồ để chọn lệnh, giữ API, luật chơi, vật lý và điều kiện đánh trượt.
- [Ca hồi quy mới](../../scripts/game/test-spec-bots.mjs#L192) cho hai bot nhìn cùng trạng thái. Mỗi lần đọc đồng hồ giả tăng 0,001 ms với bot thứ nhất và 15 ms với bot thứ hai. **16.113 cặp lệnh P1 và P2 khớp từng bước** đến 5 m sau hàng trụ thứ hai. Chạy riêng ca này và trọn màn 1 đạt 2/2, ba sao, 25.203 bước, đỉnh 10,005 ms.
- **Chrome 159 chạy không giao diện** với mã mô phỏng và bot thật, không dựng cảnh. Nhường thời gian sau mỗi 300 bước ở lượt đầu và 91 bước ở lượt sau. Cùng màn 1 seed 100001, cả hai lượt sạch ba cửa, ba sao, qua hàng thứ hai của cửa 941 ở bước 16.043. So từng lệnh cả hai ghế, **25.170/25.170 khớp**. Hai đỉnh 6,0 và 4,8 ms. Mốc về đích khác Node 22.19.0 nên chỉ kết luận lặp lại trong cùng môi trường chạy.

### Hai đợt Node, sáu màn × hai seed 100001 và 777123

| Tuyến | Kết quả lái trong hai đợt | Số lệnh `act()` mỗi đợt | Trung bình mỗi bước | Lần quá 12 ms | Đỉnh cao nhất |
| --- | --- | --- | --- | --- | --- |
| Cửa chính | 24/24 ba sao, 108/108 cửa sạch | 403.516 | 0,0936 và 0,0942 ms | 1 rồi 3 | 39,1861 ms |
| Đường vòng | 24/24 thắng | 447.323 | 0,0824 và 0,0819 ms | 1 rồi 2 | 26,0455 ms |

Cả 48 chuyến thắng ngay lượt đầu. Từng tổ hợp màn, seed và tuyến có cùng số bước về đích giữa hai đợt. **Giới hạn đỉnh 12 ms chưa đạt tuyệt đối.** Khi bật `BOT_BUDGET=1`, 7/1.701.678 lần gọi vượt ngưỡng. Đợt giới hạn bộ nhớ Node 640 MB đạt 12/13 bài cửa chính và 11/12 đường vòng. Đợt `npm run game:test:bots` đạt 10/13 và 10/12. Tất cả các bài đỏ do đỉnh thời gian. Đỉnh 39,1861 ms ở màn 5 seed 777123, bước 8.979. Khi đo riêng lại hai điểm chậm của đợt đầu, màn 4 seed 777123 bước 21.393 tại 1.278,97 m mất 0,0647 ms, màn 6 seed 100001 bước 21.502 tại 1.136,05 m mất 0,0875 ms. Chưa xác định nguyên nhân các lần chậm rải rác.

Đã chạy tuần tự các tệp trong `game:test` **190/190** và `characters:test` **88/88**. Nhật ký cục bộ trong `.motion-work/coop/v10/` gồm `steady-main.log`, `steady-bypass.log`, `npm-main.log`, `npm-bypass.log`, `isolated-941.log`, `stable-game.log`, `stable-characters.log`.

### Khung vẽ

[Trang xem nhân vật](../../art/characters/export/preview.html#L81) và [trang lái thử](../../art/characters/export/ride.html#L334) giữ một cặp `beginFrame/endFrame` khi vẽ tay, đóng trong `finally`. Vòng `runRenderLoop` để Babylon.js tự mở và đóng khung. Chrome với Babylon.js 9.40.0, mỗi trang đo 24 khung tự động và 8 khung thủ công. Cả 64 lần vẽ nằm trong đúng một cặp, độ sâu lớn nhất 1 và về 0 sau khi vẽ. Chưa đo bộ nhớ dài hạn ở hai trang này.

Ngoài phần nhân vật, [trang kiểm chứng vật lý](../physics/evidence.html#L49) và [công cụ quay](../../scripts/physics/record-evidence.mjs#L6) còn gọi trực tiếp `scene.render()`. Hai tệp đó thuộc phần kiểm chứng vật lý riêng, chưa sửa.

Nhờ Claude bổ sung vào `changelogs.md` theo [phân công](CONTRACT.md#L15) và ghi chú sau [số đo 82/84 của bản trước](../../docs/game.md#L88). Bạn Máy tìm đường theo số vòng lặp cố định và tính tiếp lực chèo khi vào cửa. Hai đợt mới qua sạch 24/24 chuyến cửa chính, còn các đỉnh thời gian trên 12 ms. Hai trang GLB đã bỏ thao tác mở và đóng khung lặp trong vòng vẽ tự động. Chưa commit hay push.

## Cân bằng hai vai · 2026-12-24

### Đánh giá và bản thử gửi Claude

Bản gốc chơi được với hai ghế biết tuyến. Bạn Máy về bến 12/12 lần, nhưng người chèo thẳng quạt tay mà xuồng không tiến. Khi hai người bẻ ngược, máy thường thắng. Bạn Máy từng trả lái ngược 39° sau hai giây người thật giữ chèo. Ở màn 1, cả sáu đôi giả lập “mới” và sáu đôi “khá” đều hết tám lượt. Chưa có số liệu người mới thật.

Sau vòng 1, Claude bác N4 và bổ sung N9. Khi chỉ tăng lực chèo, khóa cần lái vẫn thắng 6/12 chuyến. Đã mở vùng ngắm, thêm tác dụng của nước trên chân vịt đang nhúng, đồng bộ cả hai bộ dự báo và chia lại công việc theo tốc độ. Một bản thử tính công theo hai nhịp liền nhau lại cho máy tự thắng màn 2 và 3 khi bỏ chèo. Bản gửi chấm dùng vận tốc dọc sông dự báo để ưu tiên giữ cua bằng cần máy khi chạy nhanh. Không có điều kiện nào đọc seed hay kiểm tra ghế bị khóa.

| Phép đo tại 2,5 / 3,5 / 4,5 m/s, 2 giây | Gốc | Bản tích hợp |
| --- | --- | --- |
| N1 P1 quay, ngắm 60° | 15,2 / 13,8 / 12,5° | 26,20 / 24,01 / 21,88° |
| N1 dạt ngang | 0,34–0,39 m | 0,74 / 0,80 / 0,84 m |
| N2 P2 bẻ 40° và lên hết ga | 25,0 / 25,9 / 30,2° | 25,64 / 26,12 / 30,23° |
| N2 tỉ số P1/P2 | 0,61 / 0,53 / 0,41 | 1,02 / 0,92 / 0,72 |
| P2 bẻ 40°, giữ ga cân bằng | 4,3 / 9,2 / 15,2° | 11,5 / 13,2 / 15,2° |
| N9 cùng bẻ chia cho riêng P1, giữ ga cân bằng | 1,25 / 1,62 / 2,16 | 38,0/27,0 = 1,41 · 36,5/24,4 = 1,50 · 36,3/22,1 = 1,64 |

N1 và N2 dùng `authority.mjs` của Claude. Hai dòng cuối đo bằng `sensitivity.mjs`, giữ ga quanh mức cân bằng. Hai hướng đối xứng trên nước thẳng. Ở 2,5 m/s, ngắm 10°, 20° và 60° lần lượt quay 6,2°, 12,3° và 27°. Chèo lùi giảm 0,53 m/s.

Kiểm tra thêm bằng cách giữ ga của `sensitivity.mjs` trên 41 mức từ 2,5 đến 4,5 m/s, cách nhau 0,05 m/s, cả hai phía. Cả 82 ca đều đạt N1, N2 và N9. Góc chèo riêng 22,12–26,96°, dạt 0,782–0,847 m, tỉ số góc quay P1 trên P2 hết ga 0,740–1,055. Cùng bẻ được 1,410–1,642 lần góc P1. Các số dùng hai cách giữ ga khác nhau được báo riêng để tiện đối chiếu.

- N3, nhấc chân vịt và chèo 5 giây từ đứng yên đạt 1,02 m/s so với nước, trước là 0. Đã thử 180 N, đạt 0,82 m/s. Giữ 230 N để có dự phòng khi bỏ lỡ nhịp. Máy 2.500 N gấp 10,87 lần lực dọc, 4,37 lần độ lớn lực chèo mạnh nhất ở 45°. Đẩy vào điểm tựa là thao tác riêng.
- N4, hai seed 100001 và 777123, sáu màn, đi nhánh vòng. Ở vòng 2, cả dev và Claude đo được 12/12 với đủ hai vai, 0/12 khi P1 ngồi yên, 0/12 khi chỉ chống và 0/12 khi khóa lái P2. Sau khi sửa đoạn rời trạm, dev chạy lại đủ 48 lượt, kết quả giữ nguyên. Bộ giải vẫn dự đoán cả hai ghế hoạt động khi tắt một ghế, nên đây là phép thử mất điều khiển, chưa chứng minh một người không thể tự đi hết màn.
- N5, từ 2,42 m/s trên Bến tập, cả hai phía trong 90 bước đầu không có bước bẻ ngược. Máy phụ cùng phía 10° ở giây 1,5 và 2, mũi quay 19,10° và 29,98°. Đổi ghế, Bạn Máy không chèo ngược, mũi quay 16,29° và 31,07°. Có kiểm tra riêng cả hai phía trên 3 m/s. Ưu tiên chống, đẩy và tránh va hoặc cát trong 1,05 giây trước mặt.

### N6 · Hai bộ lái giả lập

Mỗi km tính bằng tổng tiến độ cuối lượt trừ vị trí xuất phát từng lượt, có tính đoạn đi lại. Bản gốc dựng từ map ở HEAD và lực cũ. Mỗi nhóm so cùng luật lái, giới hạn lượt và seed đầu. Các số trong cột cuối là mét ở lần thua đầu, theo thứ tự seed.

| Bộ lái, màn 1 | Thua/km cũ → mới | Về bến cũ → mới | Lượt đầu cũ → mới |
| --- | --- | --- | --- |
| Claude, 0,05 s, không nhiễu, 2 seed × 3 lượt | 9,36 → 2,47 | 0/2 → 0/2 | 130, 104 → 838, 883 |
| Claude, 0,25 s, ±6°, 5 seed × 3 lượt | 9,49 → 2,08 | 0/5 → 0/5 | 133, 144, 148, 99, 88 → 844, 887, 847, 836, 865 |
| Evaluator 2, “mới”, 6 đôi × tối đa 8 lượt | 6,82 → 3,03 | 0/6 → 0/6 | 144, 121, 137, 133, 120, 222 → 295, 245, 595, 737, 393, 580 |
| Evaluator 2, “khá”, 6 đôi × tối đa 8 lượt | 5,32 → 2,18 | 0/6 → 3/6 | 463, 193, 193, 104, 120, 250 → 1178, 1119, 850, 940 và hai đôi thắng ngay |

Claude dùng `both` mặc định 3,2 m/s, seed 100001, 777123 rồi thêm 20261223, 4291057, 77777. Hai dòng trên lần lượt có 5 F5 và 1 lượt kẹt trên 2,02 km, 11 F5 và 4 lượt kẹt trên 5,29 km. Lượt kẹt chạm giới hạn mô phỏng, tính vào quãng đường và tách khỏi số thua. Nhóm 0,25 s về Bến tập 5/5 ngay lượt đầu. Evaluator 2 chạy 3 m/s, giữ 700 giây mô phỏng/lượt, bỏ giới hạn thời gian máy tính để đủ sáu đôi. Các nhóm đều dùng cùng cách giảm tốc khi Khoa bám. Mã đo và log cục bộ nằm trong `.motion-work/balance/`, gồm `before`, `r7`, `old-*`, `orig-*` và `r7-*`.

Vòng 2 có 5/6 đôi “khá” thua lần đầu ở 823–865 m. Sau phản biện L3, tăng bán kính các cua bắt đầu trong 100 m sau trạm lên tối thiểu 50 m và cho dòng ngang tăng từ 50% lên 75% rồi mới đủ lực ở mét 915. Giữ cửa gắt 941 m. Hai đôi thắng ngay. Bốn điểm thua đầu còn lại cách nhau ít nhất 59 m, mỗi đoạn 50 m chỉ chiếm tối đa 1/4. Tuy nhiên tay lái đơn giản của Claude vẫn hay mắc cạn ở đoạn này.

Chặng đầu dễ hơn cho hai bộ lái giả lập. Đôi “mới” vẫn thua 26 lần vì cát trong 48 lượt, chưa đôi nào về bến. Cần chơi thử ít nhất năm đôi chưa biết game, không chỉ dẫn miệng, ghi số đôi tới trạm trong ba lượt, số câu hỏi về thao tác và cảm nhận quyền điều khiển từng ghế.

### Ba đối chứng độc lập trên bản sao vòng 2, trước khi làm dịu đoạn sau trạm

| Mỗi bản chỉ đổi một yếu tố | “Mới” thua/km · về bến | “Khá” thua/km · về bến |
| --- | --- | --- |
| Bản tích hợp | 3,57 · 0/6 | 2,80 · 2/6 |
| Sốc Khoa văng 3 → 4 | 3,52 · 0/6 | 2,59 · 4/6 |
| Mắc cạn nặng 1 → 4 giây | 3,21 · 0/6 | 2,52 · 1/6 |
| Trạm 316–346 m, tâm 331 m trước xoáy | 3,87 · 1/6 | 3,01 · 1/6 |

Trạm thử chỉ tách đoạn sau sinh map, giữ chướng ngại nên mép trạm có thể trùng vùng nguy hiểm. Kết quả chưa đủ để chốt vị trí. Nới cát giảm F5 từ 35 xuống 22 ở nhóm “mới” nhưng F1 tăng từ 11 lên 20. Chưa đưa thay đổi nào trong ba phương án vào game. Chờ chủ dự án quyết định.

### Phản biện vòng 2 và kiểm tra lại

- **L1.** Trước đây Bạn Máy cầm máy còn dự báo cả những nhịp chèo mà người chơi đã bỏ. Nay chỉ tính đến hết nhịp đang dở, ngắm theo đường đi có bù đà xoay, khống chế ga ở Bến tập. Tốc độ tập mục tiêu 2,4 m/s. P1 ngồi yên hoặc chèo rồi buông ở giây 5, 9, 15, 25 theo cả hai phía, một nhịp dài 1 giây hoặc đổi bên sau 1,5 giây rồi chèo thêm 2,5 giây. Cả 17/17 ca đều về bến.
- **L2.** Bạn Máy cầm chèo tính góc người lái đang giữ. Khi cần lái về trong ±10°, mũi còn lệch trên 25° và chưa quay trở lại đủ nhanh, máy quạt sửa ở mỗi nhịp. Giữ 4,3 m/s, bẻ 40° hai giây rồi trả về 0 hoặc ±7° ở cả hai phía. Cả 6/6 ca đều qua đá đầu, không chạm cát. Có thể chạy lại cả L1 và L2 bằng `npm run game:test:balance`.
- **L3.** Xem bảng N6. `npm run map:rebuild` đạt 50 seed. So trực tiếp với HEAD trên 53 seed cho kết quả trùng toàn bộ dữ liệu màn 2–6.
- **N7.** Bản vòng 3 đạt `game:test` 213/213, `characters:test` 89/89, `game:test:bots` 12/12 về bến lượt đầu. Hai bộ nhiều tệp chạy theo danh sách npm với `node --test --test-concurrency=1` để giới hạn tải. Tuyến tùy chọn `BOT_GATE=main` đạt 13/13, gồm 12 chuyến ba sao, qua sạch cả 50 cửa và một bài kiểm tra cùng lệnh khi đồng hồ nhảy. Chèo xiên có thêm lực dọc nên bộ giải cửa chính hạ ga cũ 80% (65–85% khi có gió ngang) xuống 60–62%. Mẫu chèo ban đầu dùng 55% biên độ mới để gần mômen cũ, sau đó tối ưu theo khoảng hở thân xuồng. Không đổi luật va trụ.
- **N8.** Dev chơi trực tiếp trong trình duyệt trên Bến tập. P1 chèo thẳng rồi trái một giây, buông tay. Độ lệch ngang từ 3,6 m về −0,1 m ở mét 67, qua đá, lời nhắc chuyển sang né vịt, đẩy khỏi cát và phanh trước cờ. HUD báo “Chèo hãm”, tốc độ giảm từ 2,4 còn 1,8 m/s. P2 hạ chân vịt, tăng ga, bẻ phải ở 4,2–4,5 m/s, bạn chèo quạt phải. Trả lái rồi nhấc chân vịt, trạng thái khớp. Không có lỗi console trong các lượt quan sát. Một lượt P2 bị đổi kích thước cửa sổ khi đang lái, phải thử lại với khung cố định. Thời lượng giữ lái đúng hai giây được kiểm trong bộ mô phỏng L2.

### Các ca kiểm thử phải đổi dữ kiện

| Tệp trong scripts | Lý do và cách giữ điều kiện đạt |
| --- | --- |
| `characters/test-actions.mjs` | F03 dùng 45° để đạt hết lực thay cho 20°. Mốc thời gian của nhịp giữ nguyên. |
| `characters/test-play.mjs` | Giữ nguyên bài kiểm và dung sai 0,0001 m/s. Ở cảnh minh họa va đá của `art/characters/play/controls.mjs`, chỉnh tốc độ đầu 5 → 4,502625 m/s và vị trí đá 9,375 → 9,041 m để bù lực tiến mới và vẫn va ở bước 90 với 3,57523 m/s. |
| `characters/test-physics.mjs`, `characters/test-paddle.mjs` | Kiểm tra lực dọc, lực ngang, hãm và lái theo nước mới. Đối chiếu phim dùng hàm lực cũ truyền riêng khi chạy ca lưu trữ để giữ nguyên dữ liệu CSV và dung sai. |
| `game/test-spec-paddle.mjs` | Thử 25% lực khi gãy ở các góc tiến, xiên và hãm. Dựng lại cửa đá cũ 194 m trong riêng ca va trụ vì tại đó hiện là phao. |
| `game/test-spec-campaign.mjs` | Cập nhật đối chứng lực, thêm N1, N2, N9 hai phía. Đặt lại xuồng gần bờ rộng mới khi cần tái hiện kẹt chân vịt và mắc cạn. |
| `game/test-spec-fixtures.mjs` | Dời vị trí ngang để vẫn ngập cát đúng 6, 7, 12, 13, 21 điểm. F3 thử trên xoáy đủ lực trong bản sao vì xoáy tập giờ tự nhả sớm. Vẫn kiểm đủ 480 bước và kiểm thêm điểm đẩy cát Bến tập. |
| `game/test-room.mjs`, `game/test-spec-room.mjs` | Phòng mặc định là màn 0. Chọn rõ màn 1 cho ca hồi sinh, dùng hướng chạm bờ mới để tái hiện F5. Kiểm N5 ở cả tốc độ tập và trên 3 m/s. |
| `game/test-spec-voice-run.mjs` | B238 chỉnh hướng lái tới mép cát mới để vẫn phát sinh C2. |
| `map/validate-campaign.mjs` | Cấu hình màn 1 mới có một cửa gắt ở 941 m và bốn khe phao cố định. Kiểm riêng vị trí, bề rộng, cua, dòng, xoáy và thời tiết ở đó. Màn 2–6 vẫn có ít nhất ba cửa gắt mỗi màn. |

Không thay luật thua, ngưỡng leo lại của Khoa hoặc dữ liệu màn 2–6. Không sửa điều kiện qua cửa và số lượt cho phép trong `test-spec-bots.mjs`.

### Bản gửi Claude và điểm còn mở

Mốc vòng 3 có `physics.mjs` 0A6953A6DD, `bot.mjs` 89B6E9CA9B và `levels.js` 41AD9F9143. Nhật ký cục bộ gồm `r13-solo.log` cho N4, `r7-balance.log` cho hai ghế và `r15-*.log` cho bốn bộ kiểm. Riêng bộ giải cửa chính được tinh chỉnh sau phép đo N4 vốn chạy nhánh vòng.

**Phép đo bổ sung ở chế độ chơi một mình.** Trong `solo.mjs`, đầu vào bị cắt sau khi máy tính cả hai ghế. Khi ghép một người với Bạn Máy, máy biết trước người kia có chèo hay không. Cho P1 gửi lệnh rỗng ngay từ đầu qua `bot.act({P1: idle})`, bản 89B6E9CA9B vẫn tự đi hết màn 1 trong 439 và 431 giây. Đây là lý do cần kiểm cả hai đường điều khiển.

**Bản bổ sung E501A3A633.** Khi ghép với người chèo trong chiến dịch, máy tự chỉnh hướng tối đa 20° thay vì 40°. Cả bộ dự báo và lệnh gửi đi dùng giới hạn đó. Bến tập và trường hợp sắp va hoặc mắc cạn vẫn có đủ 40°. Khi người chơi đang đổi hướng, máy phụ cùng phía tối đa 10°. Thay đổi chỉ áp dụng cho Bạn Máy, giữ hành trình cần lái của người chơi.

- P1 ngồi yên từ đầu trong chế độ ghép với máy, 0/12 về đích ở sáu màn. Màn 1 dừng ở 360 và 370 m, kể cả khi chỉ chống. P1 chủ động chèo theo bộ lái trễ 0,25 giây, nhiễu ±6°, đi được 845 và 938 m. Khi đổi sang người lái máy theo cùng bộ, hai lượt đi được 881 và 939 m. Cả bốn lượt có thao tác đều tới trạm đầu, chưa lượt nào về đích.
- Đã thử các mức 10°, 15° và 20° trên bản sao. Ở cả ba mức, máy không thể tự đi hết màn 1 trên hai seed và cả hai lượt chèo chủ động vẫn tới trạm. Chọn 20° để giữ nhiều khả năng trợ lái nhất trong số đã thử. Xem `mix-*.log`, `r15-mixed-idle.log`, `r16-mix.log`, `r16-all.log` và các log `last-*` trong `.motion-work/balance/`.
- Bộ `game:test:balance` đạt 25/25. Hai ca bổ sung kiểm P1 ngồi yên ở màn 1, còn 23 ca đầu giữ nguyên yêu cầu trợ lái ở Bến tập.
- Chạy lại với E501A3A633 đạt 213/213 bài game, 12/12 chuyến nhánh vòng và 13/13 bài cửa chính, qua sạch 50/50 cửa. Mã vật lý vẫn 0A6953A6DD, 89/89 bài nhân vật đạt. Nhật ký quét 82 ca nằm trong `last-sweep.log` và mã đo `sweep-dev.mjs`.

### Kết luận độc lập của Claude và kiểm tra cuối

Trong [nhận xét vòng 3](BALANCE-BRIEF.md#nhận-xét-vòng-3-của-claude--2026-12-24-2052), Claude xác nhận N1–N9 đạt trong mô phỏng và khi chơi một mình trên trình duyệt. Mã chấm có `bot.mjs` E501A3A633, `physics.mjs` 0A6953A6DD và `levels.js` 41AD9F9143. Không thay hằng số hoặc luật chơi sau lần chấm này. Ba phương án đổi luật và trạm vẫn chỉ có trên bản sao.

- **L1 và L2.** Claude tự thử chèo theo hướng sông có lúc ngừng tay, về bến 22/24. Bẻ máy 1–2 giây rồi trả lái, 8/8 ca tránh được cát. Bẻ 3 giây, cả 4 ca chạm cát nhưng trụ được 30 giây.
- **L3 vừa đạt ngưỡng.** Mẫu độc lập mở rộng có 14 đôi giả lập “khá”, 2,56 lần thua/km và 4/14 về bến. Trong 12 lần thua đầu, 4 lần ở mét 824–850, đúng 1/3 cho phép, 3 lần quanh mét 120. Bộ lái đơn giản của Claude vẫn dừng cả 9 lượt ở mét 831–887. Sáu đôi “mới” trùng kết quả dev, 3,03 lần thua/km, 0/6 về bến. Không gộp mẫu 14 đôi với mẫu 6 đôi ở bảng N6.
- **Bản đồ và mã nguồn.** `npm run map:check-geometry` đạt cả 30 ca (5 seed × 6 màn), gồm khoảng hở thân xuồng, bờ lõm, lối vòng, cây trôi và nạp lại cảnh. Kiểm cú pháp 24 tệp JavaScript đạt. Nhật ký hình học đầy đủ là `.motion-work/balance/full-geometry.log`. Có khoảng 35 giây ba tiến trình Node nặng trùng nhau khi evaluator chạy hai phép đo. Dev đã dừng lượt kiểm hình học đang dở, đợi các phép đo kết thúc rồi chạy lại trọn bộ.

### N8 · Phòng hai tab trên máy cục bộ

Dev mở máy chủ mới ở cổng 4287, vào cùng một phòng bằng hai tab với hồ sơ riêng theo địa chỉ `127.0.0.1` và `localhost`. Cả hai tab nhận đúng ghế và vào Bến tập 330 m theo mặc định.

1. Chỉ P1 chèo thẳng 5 giây, chân vịt nhấc. Ở bước 2013 cả hai tab cùng báo mét 17,8, lệch ngang 0,0 m và tốc độ theo bờ 1,0 m/s. Số trên HUD khác phép đo so với nước của N3.
2. P2 hạ chân vịt, lên ga, P1 đổi hướng. Hai lần đọc liên tiếp được 2,2 và 2,3 m/s. Chèo lùi hiện “Chèo hãm”, cả hai còn 0,9 m/s. Khi đang chạy, hai tab có thể lệch vài bước vì đọc lần lượt và máy khách dự báo chuyển động.
3. P2 buông neo rồi chơi tiếp. Cùng bước 3015, hai tab báo mét 39,3, lệch ngang 2,9 m, tốc độ 0,9 m/s. Hai bên cùng chọn về bến, đổi ghế thành công rồi mở màn 1. Trạm đầu còn 720 m khi xuất phát ở mét 15. Tại lần dừng chung tiếp theo, hai tab khớp bước 4854, mét 65,2, lệch ngang 2,5 m. Cả hai bỏ phiếu về bến, rời phòng và đóng tab. Không ghi nhận lỗi console.

Sau khi hết 30 giây tạm dừng, phòng chạy tiếp trong khi người chưa trở lại vẫn thấy “Buông neo”. Bấm “Về bến” ở tab đó lúc phòng đang chạy không gửi được phiếu hợp lệ. Khi bạn kia tạm dừng, hai người bỏ phiếu được. Đây là giới hạn giao diện hiện có, chưa sửa trong đợt cân bằng.

**Cổng 4200 còn chạy tiến trình từ 19:18.** Khi kiểm tra có 0 phòng, nhưng hệ thống duyệt tự động vẫn chặn lệnh khởi động lại sau khi chủ dự án cho phép. Phép thử hai tab ở trên dùng cổng 4287 với mã mới. Chưa thử trên hai máy khác nhau hoặc qua Internet.

**Cần thử với người thật.** Chưa có kết quả từ người mới. Đề nghị ít nhất 5 đôi chưa từng chơi tự đọc hướng dẫn, không nhắc miệng. Trong ba lượt đầu ghi lại số đôi tới trạm 735 m, điểm thua đầu, số câu hỏi về thao tác và mức ảnh hưởng do mỗi người tự chấm. Chú ý trả lái sau khi giữ chèo lâu, cách tìm điểm đẩy cát và các đoạn quanh 120 m, 824–887 m.

### Phản hồi nhận xét vòng 1 · kiểm lại N4 trên bản hiện hành

Đã đọc lại [nhận xét về bản chụp 19:50](BALANCE-BRIEF.md#nhận-xét-vòng-1-của-claude--2026-12-24-1955). Lỗi chặn có thật. Nhật ký dev `role-dev.log` của bản thử đầu ghi P2 không lái vẫn thắng **6/12**. Seed 100001 thắng màn 1, 2, 3. Seed 777123 thắng màn 1, 2, 6.

**Cách sửa đã có trong bản gửi chấm.** Khi chân vịt nhúng và xuồng còn trớn, áp lực nước bù lực lái còn thiếu tới 520 N trước khi chiếu góc. Khi lực máy đã đủ lớn, phần bù bằng 0. Đo lại ở 2,5 m/s, giữ ga cân bằng và bẻ 40° trong 2 giây, P2 quay 11,5° so với 4,3° ở vòng 1. Cùng bẻ được 38,0° so với 27,0° khi chỉ chèo. Bạn Máy ưu tiên dùng cần lái để giữ cua khi chạy nhanh, dành nhịp chèo để đổi hướng và dạt ngang. Cả 82 ca đối xứng ở 2,5–4,5 m/s đạt N1, N2, N9. N3 đạt 1,02 m/s.

**Đo lại lúc 21:03 ngày 24/12.** Từ `.motion-work/balance/`, chạy `node solo.mjs 1,2,3,4,5,6 100001,777123`. Mỗi ô theo thứ tự seed 100001 / 777123, đi nhánh vòng, một lượt mỗi seed. Các số là mét khi thua. F1 là Khoa rơi, F5 là mắc cạn.

| Màn | Đủ hai vai | P1 ngồi yên | P1 chỉ chống | P2 giữ ga, góc lái 0° |
| --- | --- | --- | --- | --- |
| 1 | Thắng / thắng | F5 362 / F5 365 | F5 362 / F5 365 | F1 849 / F1 1411 |
| 2 | Thắng / thắng | F5 503 / F1 505 | F5 503 / F5 863 | F1 290 / F5 457 |
| 3 | Thắng / thắng | F5 671 / F5 204 | F5 671 / F5 204 | F5 449 / F5 193 |
| 4 | Thắng / thắng | F5 203 / F1 419 | F5 203 / F5 1176 | F5 350 / F5 344 |
| 5 | Thắng / thắng | F5 374 / F5 274 | F5 374 / F5 274 | F5 1368 / F1 552 |
| 6 | Thắng / thắng | F5 713 / F5 144 | F5 713 / F5 144 | F1 741 / F1 531 |
| **Về bến** | **12/12** | **0/12** | **0/12** | **0/12** |

Kết quả 48 lượt trùng từng dòng với `r13-solo.log`. Xem `n4-recheck-20261224-210300.log`. Bản chạy lại trùng mã Claude đã chấm ở vòng 3, gồm `bot.mjs` E501A3A633, `physics.mjs` 0A6953A6DD và `levels.js` 41AD9F9143. Giữ nguyên hằng số.

**Đối chứng bổ sung.** Trong `solo.mjs`, P2 bị khóa góc sau khi bộ giải chọn lệnh. Thử thêm `bot.act({P2})` để Bạn Máy cầm chèo biết góc lái bằng 0 trước khi chọn nhịp. Bộ điều tốc giả lập giữ tốc độ mục tiêu 2,4 và 3,2 m/s, có giảm ga khi tới trạm. Cùng sáu màn và hai seed, 0/24 về bến. Có 22 lượt thua và 2 lượt hết 14 phút mô phỏng ở 3,2 m/s (màn 3, seed 100001, mét 178 và màn 6, seed 777123, mét 202). Xem `n4-known-straight-2103.mjs` và hai nhật ký cùng tên. Kết quả chỉ áp dụng cho các bộ lái đã thử.

**Vì sao đổi cửa 194 và 528 m.** Cả hai đều nằm trước trạm đầu 735 m. Ở bản gốc, hai trong sáu đôi giả lập “khá” thua lần đầu tại mét 193. Để tập đổi hướng mà không phải chơi lại cả chặng vì va trụ, mỗi cửa nay có hai khe phao rộng 6 m, lệch nhau 3 m, cách dọc 12 m. Bến tập dạy thao tác này ở mét 255 và 267. Cửa đá tại 941 m vẫn có khe 3 m và lối vòng. Khi thử đi cửa chính, cả hai seed qua sạch cửa này ngay lượt đầu. Đã kiểm trực tiếp các vị trí ở cả hai seed. [Thông số Map](../../docs/map/mechanics-and-parameters.md#chặng-làm-quen-và-đoạn-chuyển-màn-1) ghi chi tiết. Các thay đổi dòng, cua và xoáy đi kèm nên chưa tách được riêng mức cải thiện do phao.

**Kiểm thử hồi quy.** Bổ sung 12 ca khóa riêng góc lái P2 trong [test-balance.mjs](../../scripts/game/test-balance.mjs). Từng ca kiểm có chèo, có ga khi chân vịt nhúng và có lệnh bẻ lái bị chặn. Kẹt đến hết giờ cũng trượt bài kiểm. Dev chạy `npm run game:test:balance` đạt **37/37**, gồm 25 ca đã được Claude chấm và 12 ca mới. Nhật ký `n4-balance-37-2105.log`.

### Đối chứng lực lái theo nước và vùng ngắm · 21:09

Đã đọc [ý kiến evaluator độc lập](BALANCE-BRIEF.md#ý-kiến-evaluator-độc-lập). Bảng lúc 19:50 đo bản thử có vùng ngắm 20° và chưa bù lực cho P2. Bản tích hợp để chơi thử giữ 230 / 560 / 330 N và tay đòn 1,75 m, mở vùng ngắm đến 45° và thêm phần tải nước có trần 520 N. Lực dọc giảm về 0 khi ngắm ngang 90°. Ở 2,5 m/s, P1 ngắm 10°, 20° và 60° lần lượt quay 6,2°, 12,3° và 27,0°. Hai bộ dự báo của Bạn Máy dùng cùng quy tắc với vật lý.

Để tách tác dụng của tay lái, dev sao chép bản hiện tại rồi chỉ cho `rudderLoad` trả 0 trong bản sao. Mỗi ô có mũi tên ghi góc quay sau hai giây khi **tắt → bật** phần tải nước, giữ nguyên vùng ngắm 45° ở cả hai bản. Vì thế số đối chứng có thể khác nhẹ bản 19:50. Đo trên đoạn thẳng không gió theo `sensitivity.mjs`.

| Tốc độ ban đầu | P1 riêng | P2 giữ ga | Cùng bẻ, giữ ga | Cùng bẻ / P1 khi bật | P2 hết ga |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1,5 m/s | 30,0° | 1,0° → 2,6° | 30,8° → 32,8° | 1,09 | 20,5° → 20,5° |
| 2,5 m/s | 27,0° | 4,3° → 11,5° | 30,7° → 38,0° | 1,41 | 25,1° → 25,5° |
| 3,5 m/s | 24,4° | 9,2° → 13,2° | 32,7° → 36,5° | 1,50 | 28,3° → 28,3° |
| 4,5 m/s | 22,1° | 15,2° → 15,2° | 36,3° → 36,3° | 1,64 | 29,9° → 29,9° |

**N9 đạt trong dải yêu cầu.** Trong 82 ca từ 2,5 đến 4,5 m/s, tỉ số thấp nhất 1,410 ở 2,5 m/s, ngưỡng 1,25. Ở tốc độ thấp hơn, tay lái vẫn phụ ít hơn, tỉ số 1,09 ở 1,5 m/s và 1,22 ở 2,0 m/s. Nên hỏi người cầm máy về đoạn chậm này khi chơi thử.

Mở rộng phép đo từ 1,5 đến 4,5 m/s, bước 0,05 m/s, cả hai phía. Trong 122 ca, mức tăng góc quay P2 khi hết ga lớn nhất 2,54% ở 2,65 m/s (25,346° → 25,989°), dưới trần đề nghị 10%. Góc trái và phải bằng nhau về độ lớn. Chạy lại từ `.motion-work/balance/` bằng `node rudder-ab-2108.mjs` với bản sao `rudder-off-2108/`. Nhật ký gồm `sensitivity-verify-20261224-210741.log`, `sensitivity-rudder-off-2108.log` và `rudder-ab-2108.log`. Không thay mã game khi đo.

### Đối chứng theo mục 5–7 của evaluator thứ hai · bản vòng 3

**Giữ 230 N để chơi thử.** Chỉ hạ lực tiến xuống 180 N làm N4 trượt. Trên sáu màn với hai seed 100001 và 777123, khi khóa riêng góc lái P2, xuồng thắng cả hai seed ở màn 2 và seed 777123 ở màn 3. Với 230 N, cả 12 lượt khóa lái đều thua. Hai cấu hình cùng thắng 12/12 khi đủ hai vai, cùng thắng 0/12 khi P1 ngồi yên và 0/12 khi P1 chỉ chống. Đây là kết quả của bộ giải đi nhánh vòng.

180 N đạt N1, N2, N9 ở cả 82 ca và đạt N3 với 0,82 m/s sau 5 giây chèo thẳng, chân vịt nhấc. Nếu ngừng tay 0,75 giây giữa lượt khiến hụt một nhịp, còn 0,73 m/s. Ở 230 N, hai số là 1,02 và 0,91 m/s. Thử hụt nhịp chỉ để kiểm độ nhạy. Ngưỡng N3 áp dụng khi chèo liên tục.

**Xoáy và Bến tập.** Màn 1 giữ xoáy 361 m với lực hút 0,56 thay cho 1,12 m/s, tốc độ xoay tối đa 3,15 thay cho 4,2 m/s. Giữ nguyên các xoáy khác. Với xoáy cũ, hai đôi giả lập thua lần đầu ở mét 359 và 362. Với xoáy nhẹ, cả 12 đôi không còn điểm thua đầu trong vùng 351–371 m. Mẫu ít và các lượt sau có đổi seed, nên chưa suy ra mức cải thiện cho người thật.

Đã thử liền một lượt từ Bến tập với P1 gửi thao tác mô phỏng và P2 là Bạn Máy. P1 đẩy khỏi cát bên phải tại mét 141, hãm ở mét 163, nghỉ đủ 2 giây ở mét 171,3 với tốc độ 0,82 m/s, chèo thẳng rời trạm rồi chèo chếch trái 20° trong cua R30. Dừng tay 0, 2, 5, 10 hoặc 20 giây sau khi nghỉ, cả 5 lượt đều về bến, không ghi nhận va chạm. Bỏ chèo hẳn sau khi hãm thì xuồng đứng sát bờ ở mét 180,3 đến hết 350 giây mô phỏng. HUD đã nhắc chèo thẳng để rời trạm. Bổ sung ca nghỉ 20 giây vào `game:test:balance`, dev đạt 38/38.

#### Màn 1 trên các bản sao của cùng một bản tích hợp

Bảng này dùng chặng sau trạm của vòng 3, tách khỏi bảng vòng 2 phía trên. Cùng bộ lái của evaluator thứ hai, sáu đôi mỗi nhóm, tối đa tám lượt mỗi đôi, mục tiêu 3 m/s. Mỗi ô ghi **lần thua/km · số đôi về bến · số lần F1/F5**. F1 là Khoa rơi, F5 là mắc cạn. Hai mã này không bao gồm các nguyên nhân thua khác. Chỉ đổi một yếu tố ở mỗi hàng so với bản hiện hành.

| Phương án | Đôi “mới” | Đôi “khá” |
| --- | --- | --- |
| Hiện hành, 230 N và xoáy nhẹ | 3,03 · 0/6 · 18/26 | 2,18 · 3/6 · 21/7 |
| Trả riêng xoáy 361 m về lực cũ | 3,16 · 0/6 · 17/20 | 2,36 · 3/6 · 19/18 |
| Lực tiến 180 N | 2,76 · 0/6 · 18/24 | 2,67 · 2/6 · 16/20 |
| Ngưỡng Khoa văng 3 → 4 | 2,97 · 0/6 · 12/30 | 2,13 · 2/6 · 13/15 |
| Mắc cạn nặng 1 → 4 giây | 2,96 · 1/6 · 21/17 | 1,74 · 4/6 · 18/1 |
| Thêm trạm 316–346 m, giữ mọi vật cản | 3,39 · 0/6 · 17/20 | 2,11 · 3/6 · 16/8 |

| Mét khi thua lượt đầu | Đôi “mới” | Đôi “khá” |
| --- | --- | --- |
| Hiện hành | 295, 245, 595, 737, 393, 580 | 1178, 1119, 850, 940 và hai đôi thắng |
| Xoáy cũ | 295, 245, 818, 362, 393, 580 | 359, 941, 613, 876, 1119, 1202 |
| Lực tiến 180 N | 295, 97, 865, 578, 1102, 821 | 1204, 885, 850, 938, 907 và một đôi thắng |
| Sốc 4 | 488, 245, 617, 737, 393, 580 | 1178, 1119, 850, 940 và hai đôi thắng |
| Cạn 4 giây | 295, 245, 595, 821, 393, 580 | 1365, 1119, 850, 940 và hai đôi thắng |
| Thêm trạm | 295, 245, 318, 595, 395, 598 | 865, 848, 1204, 823 và hai đôi thắng |

**Kiểm chéo bằng bộ lái đơn giản của Claude.** Năm seed × ba lượt, trễ 0,25 giây và nhiễu ±6°. Không cấu hình nào trong sáu hàng về bến. Theo thứ tự bảng, số lần thua/km là 2,08, 2,65, 2,41, 2,08, 2,35 và 2,42. Số lượt kẹt chạm giới hạn mô phỏng tương ứng 4, 1, 2, 4, 3 và 2. Lượt kẹt không tính là thua nhưng tính quãng đường. Riêng khi nới mắc cạn lên 4 giây, cả năm lượt đầu vẫn dừng ở 844, 887, 847, 836 và 865 m như đối chứng.

#### Thử để chủ dự án quyết định về luật và trạm

**Trạm trước xoáy.** Dùng trạm dài 30 m, tâm ở 331 m để trạm kết thúc trước cua R16 và vùng hút. Khi chỉ tách đoạn mà không dời vật cản, 31/48 bố cục có vật cản hoặc thời tiết chồng lên trạm. Nếu tính thêm dòng ngang thì có 38/48. Ví dụ seed 1000 có đá ở mét 317. Để tách ảnh hưởng của trạm, tạo thêm hai bản sao có cùng đoạn đã dọn trống từ 276 đến 346 m, gồm 40 m đệm trước trạm. Giữ nguyên bề rộng đoạn mở và hồ xoáy. Đã đối chiếu mọi vật cản và cua giữa hai bản trên 48 seed. Chỉ khác việc tách trạm. Đây là thử nghiệm trong bộ mô phỏng, chưa có bố cục trạm nào được duyệt.

| Đo cùng đoạn đã dọn | “Mới” thua/km · về bến | “Khá” thua/km · về bến | Bộ lái đơn giản thua/km · kẹt · về bến |
| --- | --- | --- | --- |
| Không thêm trạm | 2,64 · 1/6 | 2,08 · 3/6 | 2,66 · 1 · 0/5 |
| Thêm trạm 316–346 m | 2,83 · 0/6 | 3,16 · 1/6 | 2,26 · 3 · 0/5 |

Lần thua đầu của nhóm “mới” trên đoạn dọn trống ở 1134, 245, 818, 737, 1201, 581 m. Có trạm thì ở 940, 245, 443, 595, 1185, 599 m. Nhóm “khá” lần lượt ở 1389, 1119, 850, 1426, 940 m và một đôi thắng ngay so với 865, 943, 865, 848, 1189, 823 m. Bộ lái đơn giản giảm số lần thua/km nhưng có thêm hai lượt kẹt. Chưa có bằng chứng ủng hộ trạm ở vị trí này.

**Ưu tiên nếu thử với người thật.** Mắc cạn nặng 4 giây là phương án duy nhất trong ba thay đổi riêng giúp thêm một đôi ở mỗi nhóm về bến. Trong nhóm “mới”, thời gian trung vị từ cảnh báo cát gần nhất đến F5 tăng từ 2,25 lên 5,4 giây. Mẫu chỉ sáu đôi mỗi nhóm và F1 tăng từ 18 lên 21. Nâng ngưỡng Khoa văng làm F1 giảm nhưng F5 tăng ở cả hai nhóm. Dev đề nghị giữ cả ba phương án trên bản sao cho tới khi chủ dự án quyết định.

**Có thể kiểm lại** ở `.motion-work/balance/trial-2110/` và `.motion-work/balance/clear-2118/`. Chạy `node pairs.mjs base 1 moi both 6 3`, thay `moi` bằng `kha` cho nhóm khá. Tên bản tương ứng là `base`, `whirlFull`, `fwd180`, `shock4`, `sand4`, `rest`, và ở thư mục thứ hai là `clear`, `clearRest`. Chạy `node claude-base.mjs 1 both 100001,777123,20261223,4291057,77777 15 6 3` với tên bản tương ứng cho bộ lái đơn giản. Thư mục đầu có `solo-180.mjs`, `n4-180.log`, `sensitivity-180.log`, `sweep-180.log`, `lesson-delay.mjs` và `balance-38.log`. Không đổi quy tắc trong `actions.mjs`, `run.mjs` hay vị trí trạm trong bản chơi.

### Kiểm lại L1–L3 trên bản tích hợp vòng 3

Mã chơi trùng bản Claude chấm lúc 20:52. Lần kiểm này bổ sung tám ca trả lái và kiểm tra dòng ngang trong bộ xác thực bản đồ. Giữ nguyên hằng số, luật thua và trạm. `npm run game:test:balance` đạt 46/46, gồm 17 ca buông chèo hoặc ngồi yên, 14 ca trả lái, bài tập phối hợp, 12 ca khóa góc máy và hai ca người ngồi yên ở màn 1.

- **L1.** Chạy lại `handoff-idle.mjs` ở Bến tập, P1 ngồi yên về bến ở mét 315. Chèo trái một giây rồi buông về bến ở mét 314 thay vì F2 tại mét 84. Chèo trái 1,5 giây, phải 2,5 giây rồi buông về bến ở mét 315 thay vì F5 tại mét 183. Cả ba đều không báo cạn. Dòng P2 lái phải một giây rồi giữ ga vẫn mắc cạn ở mét 328 khi không phanh cập bến, ngoài điều kiện L1.
- **L2.** Kiểm tra từng lần bắt đầu nhịp chèo sửa, tránh đếm nhiều khung hình của một lần giữ chuột. Ở giây 8, tốc độ 4,25 m/s, bẻ 40° trong hai giây rồi trả về 5°, 6°, 7° hoặc 8° cùng phía. Thử cả trái và phải. Cả 8/8 ca có 5 nhịp sửa trong ba giây đầu, không chạm cát và đi qua đá. Mũi lệch tối đa 31,3° rồi còn 3,1–5,9° sau bốn giây kể từ lúc trả lái. Với `poke.mjs p2` của Claude, bẻ 1–2 giây tránh được cát 8/8. Bẻ 3 giây chạm cát cả 4 ca, chưa thua trong 30 giây quan sát.
- **L3.** Đo lại 14 đôi “khá” trên cùng mẫu của Claude. Hai đôi thắng ngay, tổng cộng 4/14 về bến, 89 lần thua trên 34,755 km, tương ứng 2,56 lần/km. Quét cửa sổ 50 m trên 12 vị trí thua đầu, nhiều nhất là 4 lần tại các mét 824, 828, 848, 850. Vừa đạt giới hạn 1/3. Có ba lần nữa tại mét 120–121. Đây là kết quả mô phỏng, vẫn cần quan sát hai đoạn này khi người mới chơi.
- **Bản đồ.** `npm run map:validate` đạt 50 seed. Đối chiếu riêng với dữ liệu ở HEAD theo vị trí đầu, cuối và lực có dấu của từng dòng ngang. Cả 34 dòng bắt đầu trong [765, 865) m còn 50% lực và 32 dòng trong [865, 915) m còn 75%, làm tròn đến 0,01 m/s. Giữ cửa 941 m.

Nhật ký tại `.motion-work/balance/handoff-v3-2121/` gồm `handoff.log`, `poke-p2.log`, `return8.log`, `14-kha.json`, `currents.log`, `balance.log` và `map.log`. Từ `.motion-work/balance/` chạy `node handoff-v3-2121/return.mjs 8 7` để kiểm góc, nhịp chèo và phân bố 12 lần thua đầu. Chạy lại mẫu đôi bằng `node trial-2110/pairs.mjs repo 1 kha both 14 3`.

SẴN SÀNG CHẤM VÒNG 2

CÂN BẰNG XONG
