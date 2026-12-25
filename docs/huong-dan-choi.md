# Nothing to Say — Hướng dẫn mở game và chơi

Hai người cùng lái một chiếc xuồng qua rạch dừa Bến Tre. Người ngồi mũi cầm chèo, người ngồi đuôi cầm máy. Anh Khoa ngồi giữa là hành khách. Mục tiêu là đưa Khoa tới bến an toàn, đúng giờ và giữ cho anh ấy bớt giận.

## 1. Mở game trên Windows

Mỗi người chơi cần trình duyệt hỗ trợ WebGL2, chẳng hạn Chrome hoặc Edge, cùng chuột hai nút. Có thể đóng Blender khi chơi.

**Bản Windows đóng gói** có sẵn máy chủ. Giải nén toàn bộ `Nothing-to-Say-Coop-Windows.zip` (hoặc `Nothing-to-Say-Windows.zip` nếu tự đóng gói mặc định) và nhấp đúp `Choi.cmd`. Giữ cửa sổ máy chủ mở trong lúc chơi. Nhấn Enter ở cửa sổ đó để dừng. Nếu cổng 4200 đã có người dùng, trình khởi động tự tìm cổng khác. Trình duyệt lưu cài đặt và sao riêng cho từng địa chỉ và cổng.

**Chạy từ mã nguồn** cần Node.js từ 18 trở lên và npm trên máy chủ.

Mở PowerShell trên máy chủ. Lần đầu chạy các lệnh sau.

```powershell
Set-Location 'D:\ManhProject\Gaygame'
npm install
npm run play
```

Mở [trang chơi trên máy này](http://127.0.0.1:4200/). Giữ cửa sổ PowerShell mở suốt buổi chơi. Những lần sau chỉ cần vào thư mục dự án và chạy `npm run play`. Nhấn **Ctrl+C** trong PowerShell để dừng máy chủ.

## 2. Vào xuồng

**Muốn tập một tình huống ngay?** Mở [sổ tay chơi thử](../web/field-guide.html) hoặc tệp `Nothing-to-Say-Playtest.html` trong bản Windows co-op. Chọn một đoạn dưới đây khi máy chủ đang chạy ở cổng 4200. Nếu dùng cổng khác, vào **Khám phá 12 km**, chọn màn rồi kéo thanh vị trí tới số mét tương ứng.

| Vị trí xem | Bài lái thử | Việc cần làm |
| :--- | :--- | :--- |
| [Màn 1 · 32 m](http://127.0.0.1:4200/?map=1&s=32) | Phao khởi động | Rời bến, qua hàng A chậm rồi đổi làn và tăng tốc qua B |
| [Màn 1 · 70 m](http://127.0.0.1:4200/?map=1&s=70) | Gỡ đuôi khỏi cát | Chọn **Cầm máy**, đợi hết đếm ngược rồi bấm trái một lần để nhấc chân vịt. Bạn Máy ở mũi sẽ quạt ra |
| [Màn 1 · 183 m](http://127.0.0.1:4200/?map=1&s=183) | Cặp phao 1 | Tập đổi làn và ga theo yêu cầu của cặp phao tính sao đầu tiên |
| [Màn 3 · 15 m](http://127.0.0.1:4200/?map=3&s=15) | Giật máy | Chọn **Cầm máy** để tập giật dây đủ bốn nấc. Chọn **Cầm chèo** để quan sát Bạn Máy làm mẫu |

**Khám phá 12 km** có 23 bài gồm 18 xoáy, 3 cặp phao, 1 lần gỡ đuôi và 1 lần giật máy. Chọn **Cầm chèo** hoặc **Cầm máy** để thử cùng Bạn Máy. Sau hai giây đếm ngược, mỗi lượt kéo dài tối đa một phút. Nhấn **Esc** để tạm dừng, đổi vai, thử lại hoặc quay về tuyến. Xem tuyến và lái thử đều không ghi sao hay thay đổi trạm đã lưu.

Chọn **Đi dọc sông** để xem cảnh, **Trạm 1**, **Trạm 2** hoặc **Về đích** để xem lại hiệu ứng và **Về bến** để chơi. **Bản cập nhật co-op** trên màn chào mở trang so sánh, bản phát lại và phiếu thử.

**Chơi cùng Bạn Máy** cho phép chọn **Cầm máy** để tập điều tốc hoặc **Cầm chèo** để tập điều hướng. Bạn Máy đảm nhiệm ghế còn lại. Phòng mới chọn sẵn **Tập**. Bấm **Sẵn sàng** để vào Bến tập dài 330 m.

Bạn Máy giữ đúng vai của mình. Khi bạn giữ mũi, Bạn Máy có thể nhả ga để đợi bạn trỏ về giữa luồng. Khi bạn cầm máy, Bạn Máy ở mũi ưu tiên đường vòng. Đi vòng từ màn 2 chỉ nhận được tối đa một sao. Chọn hai người để chủ động thử cửa chính.

**Hai máy cùng Wi-Fi hoặc mạng LAN** chỉ cần một máy chủ. Với bản đóng gói, mở PowerShell trong thư mục đã giải nén và chạy `.\Choi.cmd --lan`. Với mã nguồn, dùng lệnh dưới đây trong thư mục dự án.

```powershell
npm run play:lan
```

1. Chủ phòng mở **địa chỉ LAN in trong PowerShell**. Địa chỉ 127.0.0.1 luôn trỏ về chính máy đang mở trình duyệt.
2. Chọn **Tạo phòng hai người** → **Sao chép link mời** rồi gửi cho bạn.
3. Người kia mở link trên máy mình và bấm **Vào phòng**.
4. Thống nhất vai, dùng **Đổi chỗ** nếu cần, chọn màn rồi cả hai bấm **Sẵn sàng**. Nếu đổi màn hoặc đổi vai, xác nhận lại.

Nếu hai người ở hai mạng khác nhau, cần máy chủ công khai hỗ trợ HTTPS và WebSocket. Lệnh LAN chỉ phục vụ chơi trong mạng nội bộ.

## 3. Điều khiển

| Thao tác | P1 · Điều hướng ở mũi | P2 · Điều tốc ở đuôi |
| --- | --- | --- |
| Di chuột | Trỏ về hướng muốn lái, tối đa 40° mỗi bên. Đưa về chữ “thẳng” để trả lái | Gọi bạn hoặc giật dây khi máy tắt. Rê chuột không đổi hướng |
| Bấm trái | Có đà thì bấm lệch bên để quạt mũi. Bấm thẳng để ghìm đà xoay. Chèo tự do không đẩy xuồng tiến hoặc lùi | Hạ hay nhấc chân vịt. Nhả ga rồi nhấc để hãm. Hạ lại để P1 lấy lái |
| Giữ phải | Chống chèo trước khi va | Tăng ga dọc thân xuồng. Thả ra để giảm ga. Chỉ người cầm chèo chọn hướng |
| Phối hợp | Khi sát đá hoặc bờ cát, trỏ vào điểm tựa, giữ phải rồi bấm trái để đẩy xuồng ra | Khi máy chết, giữ phải và giật chuột nhanh 4 nhịp riêng biệt |

Khi lái, mỗi người thấy một vòng tròn ở điểm trỏ của mình. Khi giật dây, ghế máy ẩn vòng trỏ và hiện thanh lực. Giữ chuột phải ở mũi để xem tầm với của chèo. **Q hoặc chuột giữa** gọi bạn nhìn vào điểm trỏ. Giữ lâu để xin đi chậm. **Space** thay chuột phải. **Esc** tạm dừng và trả lại con trỏ hệ thống. Bấm **Chơi tiếp** để trở lại. **F3** hiện hiệu năng và độ trễ. Trong **Cài đặt** có thể chỉnh độ nhạy, độ dài cú giật dây và âm lượng.

### Đổi bên chèo và xử lý khi gãy chèo

- **Muốn quạt trái hay phải**, trỏ lệch bên đó rồi bấm trái. Mỗi nhịp giữ nguyên bên từ lúc bắt đầu. Nếu đang quạt trái mà muốn quạt phải, rê sang phải trước nhịp sau. Giữ trái để quạt liên tiếp. Khi trỏ thẳng, P1 luân phiên hai bên để ghìm xoay.
- **Muốn chống va**, giữ phải trước khi tới vật cản ít nhất khoảng một phần tư giây. Nếu mũi đã có điểm tựa, bấm thêm trái để đẩy. Nhả rồi bấm trái lần nữa khi chèo hồi xong nếu cần đẩy tiếp.
- **Nếu chèo gãy**, chờ nửa giây để P1 buông cán, thả phải rồi trỏ về phía muốn quạt và giữ trái. P1 cúi xuống quạt bằng bàn tay bên đó, chỉ còn một phần tư lực ngang. Nhờ P2 giảm ga, chừa chỗ để xoay và đưa xuồng vào trạm nghỉ. Duy trì tốc độ tối đa 1 m/s trong hai giây ở trạm để nhận chèo mới.

### Giật dây khi máy tắt

Ở đầu màn 3, máy chưa nổ. Để tập riêng, vào **Khám phá 12 km → Màn 3 → Giật máy → Cầm máy**, đợi hết hai giây đếm ngược.

1. **Giữ chuột phải** để nắm dây. Khi thấy **Sẵn sàng**, kéo chuột thẳng theo một hướng trong một nhịp ngắn, dứt khoát. Thử kéo trong khoảng 0,1 giây. Vạch xanh **80%** là mức đạt.
2. **Dừng tay**, vẫn giữ phải. Thanh chuyển xanh và một nấc sáng lên. Chờ dây thu về khoảng 0,3 giây, đợi hiện **Sẵn sàng** rồi kéo tiếp. Có thể đổi hướng giữa hai nhịp đã tách hẳn.
3. **Đủ bốn nấc** thì máy nổ. Bài tập kết thúc tại đây. Trong chuyến thật, thả phải, kiểm tra chân vịt rồi bấm trái nếu cần hạ xuống nước trước khi lên ga.

Nếu thấy **Hụt lực**, kéo dài hơn trong một nhịp. Nếu thấy **Dừng chuột để lấy đà**, để yên chuột rồi mới kéo lại. Rung tại chỗ, rê chậm hoặc kéo liên tục sẽ không giúp tích đủ bốn nấc. Có thể giảm **Độ dài cú giật dây** trong **Cài đặt** nếu bàn rê hẹp. [Xem thanh lực sau cú kéo thứ hai](../web/review/cord.jpg).

### Khi mũi đã ra luồng nhưng đuôi còn mắc cát

1. **Người cầm máy** nhả ga. Nếu chân vịt còn dưới nước, bấm trái một lần để nhấc lên. Giữ chân vịt trên nước trong lúc bạn quạt.
2. **Người cầm chèo** trỏ về phía nước sâu, thả chuột phải rồi giữ chuột trái để quạt liên tiếp. Mũi không cần chạm được bờ. Nếu xuồng chưa nhúc nhích, kiểm tra lại hướng quạt và xem chân vịt đã nhấc hẳn chưa.
3. Khi đuôi nổi và thanh **Đáy trên cát** biến mất, người cầm máy hạ chân vịt và lên ga nhẹ. Nếu mũi cũng tì vào bờ, dùng cách chống đẩy ở bước 2 của chuyến đầu tiên.

## 4. Chuyến đầu tiên

1. **Rời bến và qua phao khởi động.** P1 trỏ thẳng về phía trước. P2 bấm trái hạ chân vịt rồi giữ phải tăng ga. Từ mốc 24 m, nhìn dải sáng và tốc độ gợi ý. Qua hàng A ở 42 m với tốc độ 1,5–2,8 m/s. P1 chuyển sang làn B, P2 tăng tốc lên 3–4,5 m/s để qua mốc 54 m. Ở Bến tập, trượt hàng chỉ hiện lời nhắc.
2. **Thử đẩy khỏi cát.** Bãi cát tập nằm bên phải, khoảng 135–154 m. P2 nhả ga và nhấc chân vịt nếu chạm cát. Khi mũi sát mép cát, P1 trỏ về điểm tựa, giữ phải rồi bấm trái để đẩy ra chỗ sâu.
3. **Hãm khi tới vùng cờ.** P1 giữ thẳng. Trong Bến tập, giữ đà tới vạch 170 m hoặc 300 m rồi P2 nhả ga và bấm trái nhấc chân vịt. Nếu hãm quá sớm, hạ chân vịt và nhấp ga nhẹ. Vào vùng trạm là lưu mốc ngay. Giữ tốc độ so với bờ không quá 1 m/s liên tục 2 giây để vá xuồng và giúp Khoa bớt giận. Nếu Khoa đang bám mạn, giữ xuồng êm ở tốc độ đó ít nhất 3 giây để anh ấy leo lên. Khoa có thể leo ở trạm nghỉ hoặc bến cuối.
4. **Tập cua và phao.** Qua trạm là cua trái bán kính 30 m. P1 trỏ chếch trái rồi trả dần về thẳng. P2 nhả bớt ga trước cua và tăng trở lại khi mũi đã ổn. Chừa chỗ cho đuôi xuồng văng ra ngoài cua. Sau cua, qua hai cổng phao lệch nhau. Đợi cả đuôi lọt qua cổng đầu rồi đổi hướng. Phao tập chạm được mà không làm hư xuồng.
5. **Cập bến cuối.** Hãm như khi ghé trạm, giữ tối đa 1 m/s so với bờ trong 2 giây và chờ Khoa ngồi lại nếu anh ấy đang bám mạn.

Khi thấy **Xong chặng**, phòng đã lưu trạm mới. Thanh neo đo riêng thời gian dừng. Vượt 1 m/s sẽ phải đếm lại 2 giây. Quay về trạm cũ vẫn giữ mốc hồi sinh xa nhất trong màn. Nếu muốn tắt pháo giấy, bật **Giảm rung** trong **Cài đặt**.

**Vật nào có thể chạm?** Lục bình, phao vịt và bè dạt sang bên, nhún nhẹ rồi trôi về. Lưới võng ở chỗ mạn xuồng đi qua. Gợn nước và bọt cho biết điểm chạm. Chạm chúng không làm hư xuồng hay khiến Khoa giận. Hãy tránh đá, gỗ trôi, trâu và đàn vịt thật. Trước ghềnh, để máy nguội rồi lấy đà. Nghe máy lọc xọc thì kiểm tra nhiệt và chân vịt. Nếu máy đã tắt, giữ phải và giật dây bốn nhịp.

## 5. Sáu màn chính · 12 km

| Màn | Quãng đường | Việc cần nhớ |
| --- | --- | --- |
| 1 · Hạ lưu cửa sông | 1,5 km | Chuyển làn và đổi tốc giữa hai hàng phao, thử lấy đà ở xoáy Chill 361 m, ghé trạm 735 m rồi chọn khe hoặc lối vòng ở cửa đá 941 m |
| 2 · Khúc quanh cù lao | 1,7 km | Canh đuôi khi qua cửa và tránh xoáy |
| 3 · Vàm nước xiết | 1,9 km | Khởi đầu với máy tắt. Giật dây để nổ máy và chú ý giờ hẹn |
| 4 · Rạch bãi bồi | 2,1 km | Giữ lối sâu giữa ống xả và bãi cạn |
| 5 · Ngã ba gió chướng | 2,3 km | Sau xoáy 1.298 m là cua trái |
| 6 · Thượng nguồn xoáy sâu | 2,5 km | Sau xoáy 1.450 m là cua phải |

### Ba cặp phao trước trạm đầu

**Phao khởi động ở 42 và 54 m** giữ dải tốc độ như Bến tập. Làn trái và phải có thể đảo nhau, hãy nhìn dải sáng. Trong màn 1, sai làn hoặc sai tốc độ khiến xuồng mất 18% đà một lần cho hàng đó. Khoa không tăng giận và cặp này không tính sao.

**Hai cặp phao tính sao** đều có hai hàng cách nhau 12 m. P1 trỏ vào dải sáng. P2 theo dõi vận tốc so với bờ. Cặp 1 ở 194 và 206 m cần lần lượt 1,5–2,8 rồi 3–4,5 m/s. Cặp 2 ở 528 và 540 m cần 1,8–2,6 rồi 3,3–4,3 m/s. Hướng trái và phải có thể đổi theo mã tạo bản đồ (seed).

Qua đúng một hàng, Khoa bớt giận 6 điểm, thấp nhất là 10. Trượt hàng tăng 12 điểm. Lệch làn làm mũi xoay về khe, sai tốc làm mất 18% đà. Bạn có thể chỉnh ngay. Một hàng chỉ tính lần đầu qua. Trạm lưu cả hàng đã trượt.

### Nhìn cấp xoáy trước khi chọn đường

Đọc cấp trên bảng báo trước từ 45 m rồi nhìn dòng bọt đang xoay. Nước xoay trong phạm vi 10 m tính từ tâm. Từ cấp II, nước lõm và bọt đổi theo màu cờ trong vùng kẹt dưới 5 m. Chỉ cấp III và IV có lõi nguy hiểm dưới 1,5 m. Khoảng cách tính từ tâm xuồng. Bọt ở mép ngoài chưa có nghĩa là xuồng đã lọt lõi.

| Cấp | Cách xử lý |
| --- | --- |
| I · Chill | Nước xanh có hai mũi tên, lướt xuyên được. Mũi hướng xuôi, máy còn đẩy và xuồng chạy từ 1 m/s trong vòng 8 m thì nhận một lần tăng tốc tối đa 0,9 giây |
| II · Vừa | Cờ vàng, phễu nông. Nhắm lối ngoài. Nếu cách tâm dưới 5 m, bạn có từ 11 đến 8 giây tùy chặng để thoát trước khi thua F3 |
| III · Lớn | Cờ cam, lõi cam sẫm. Ngoài giới hạn kẹt 8–6 giây, lọt lõi dưới 1,5 m chỉ còn 1–0,6 giây liên tục để quay ra trước khi thua F7 |
| IV · Tử thần | Cờ đỏ, lõi đỏ sẫm. Chọn lối ngoài từ sớm. Lọt lõi là thua ngay dù đồng hồ kẹt còn thời gian. Giới hạn kẹt giảm từ 5,75 xuống 4,5 giây |

Khi bị cuốn, P1 quạt ra ngoài, P2 tăng ga khi mũi đã quay đúng phía. Giữ khoảng cách với tâm từ 5 m trở lên liên tục một giây để xóa thời gian kẹt. Thoát lõi cấp III sẽ xóa riêng thời gian trong lõi. Mỗi trạm dẫn sang một chặng có dòng mạnh hơn, kể cả khi bạn không dừng nghỉ.

## 6. Thua, chơi lại và tính sao

Có thể thua khi Khoa rơi, xuồng vỡ, mắc cạn quá mức, lọt lõi nguy hiểm, kẹt quá giới hạn của chặng, làm chết 3 con vịt hoặc để Khoa giận tới 100. Xem đoạn phát lại và thẻ thua để biết nguyên nhân, sau đó thử lại từ mốc đã lưu. Vị trí một số chướng ngại có thể thay đổi khi hồi sinh.

| Kết quả | Điều kiện |
| --- | --- |
| ★ | Về bến nhưng thiếu điều kiện cửa sạch hoặc đúng giờ ở màn có áp dụng |
| ★★ | Đạt yêu cầu cửa và giờ, nhưng từng thua, làm chết vịt, Khoa còn giận trên 40 hoặc chưa đạt trọn cặp phao tính sao nào ở màn 1 |
| ★★★ | Đạt yêu cầu cửa và giờ, không thua, không làm chết vịt và mức giận cuối màn không quá 40. Riêng màn 1 cần đúng cả hai hàng A và B trong cặp 1 hoặc cặp 2 |

Từ **màn 2**, muốn từ hai sao phải qua sạch mọi cửa chính, không cạ trụ hoặc đi đường vòng. Từ **màn 3**, thời gian xét sao bằng thời gian chuyến đi cộng 10 giây mỗi lần thua và phải nằm trong giờ hẹn. Sau khi thắng, cả hai cùng chọn **Đi tiếp**, **Đi lại màn này** hoặc **Về bến**.

Xem thêm [hướng dẫn kỹ thuật của bản web](game.md).
