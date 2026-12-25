# Nothing to Say — Hướng dẫn mở game và chơi

Hai người cùng lái một chiếc xuồng qua rạch dừa Bến Tre. Người ngồi mũi cầm chèo, người ngồi đuôi cầm máy. Anh Khoa ngồi giữa là hành khách. Mục tiêu là đưa Khoa tới bến an toàn, đúng giờ và giữ cho anh ấy bớt giận.

## 1. Mở game trên Windows

Máy chủ cần Node.js từ 18 trở lên, npm và mã nguồn dự án. Mỗi người chơi cần trình duyệt hỗ trợ WebGL2, chẳng hạn Chrome hoặc Edge, cùng chuột hai nút. Các mô hình đã được xuất sẵn nên khi chơi có thể đóng Blender.

Mở PowerShell trên máy chủ. Lần đầu chạy các lệnh sau.

```powershell
Set-Location 'D:\ManhProject\Gaygame'
npm install
npm run play
```

Mở [trang chơi trên máy này](http://127.0.0.1:4200/). Giữ cửa sổ PowerShell mở suốt buổi chơi. Những lần sau chỉ cần vào thư mục dự án và chạy `npm run play`. Nhấn **Ctrl+C** trong PowerShell để dừng máy chủ.

## 2. Vào xuồng

**Tập một mình.** Trong mục **Tập một mình với Bạn Máy**, chọn **Cầm máy** để học giữ ga hoặc **Cầm chèo** để tập điều hướng. Bạn Máy đảm nhiệm ghế còn lại. Phòng mới chọn sẵn **Tập**. Bấm **Sẵn sàng** để vào Bến tập dài 330 m.

Ở Bến tập, bạn có thể ngừng chèo để đọc lời nhắc, Bạn Máy sẽ giúp giữ xuồng trong luồng. Khi sang màn 1, bạn cầm chèo cần chủ động chọn đường. Chèo sớm trước khúc cua, nhất là khi đi vòng ngoài xoáy.

**Hai máy cùng Wi-Fi hoặc mạng LAN.** Chỉ máy chủ cần cài dự án. Nếu đang chạy chế độ cục bộ, dừng bằng Ctrl+C rồi chạy lệnh dưới đây trong thư mục dự án.

```powershell
npm run play:lan
```

1. Chủ phòng mở **địa chỉ LAN in trong PowerShell**. Địa chỉ 127.0.0.1 luôn trỏ về chính máy đang mở trình duyệt.
2. Chọn **Tạo phòng cho hai người** → **Sao chép link mời** rồi gửi cho bạn.
3. Người kia mở link trên máy mình và bấm **Vào phòng**.
4. Thống nhất vai, dùng **Đổi chỗ** nếu cần, chọn màn rồi cả hai bấm **Sẵn sàng**. Nếu đổi màn hoặc đổi vai, xác nhận lại.

Nếu hai người ở hai mạng khác nhau, cần máy chủ công khai hỗ trợ HTTPS và WebSocket. Lệnh LAN chỉ phục vụ chơi trong mạng nội bộ.

## 3. Điều khiển

| Thao tác | P1 · Điều hướng ở mũi | P2 · Điều tốc ở đuôi |
| --- | --- | --- |
| Di chuột | Trỏ về hướng muốn chèo. Trỏ ra sau để chèo lùi | Không lái xuồng. Chỉ dùng để gọi bạn nhìn |
| Bấm trái | Chèo thẳng để đẩy xuồng, chèo chếch để vừa đẩy vừa quay, chèo ngang để dạt và quay, chèo lùi để hãm | Hạ hoặc nhấc chân vịt. Nhấc lên để xuồng chậm lại |
| Giữ phải | Chống chèo trước khi va | Tăng ga, xuồng được đẩy thẳng. Thả ra để giảm ga |
| Phối hợp | Khi sát đá hoặc bờ cát, trỏ vào điểm tựa, giữ phải rồi bấm trái để đẩy xuồng ra | Khi máy chết, giữ phải và giật chuột nhanh 4 nhịp riêng biệt |

Chỉ người chèo đổi được hướng xuồng. Người cầm máy giúp bằng cách chỉnh tốc độ: nhả ga hoặc nhấc chân vịt trước cua gắt và vật cản để bạn kịp quay mũi.

**Q hoặc chuột giữa** gọi bạn nhìn vào con trỏ. Giữ lâu để xin đi chậm. **Space** thay chuột phải. **Esc** tạm dừng và nhả chuột. Bấm **Chơi tiếp** để trở lại. **F3** hiện hiệu năng và độ trễ. Trong **Cài đặt** có thể chỉnh độ nhạy, độ dài cú giật dây và âm lượng.

## 4. Chuyến đầu tiên

1. **Rời bến.** P2 bấm trái hạ chân vịt rồi giữ phải tăng ga. P1 trỏ phía trước và chèo từng nhịp. Tập chạy khoảng 2–2,5 m/s để còn thời gian chỉnh hướng.
2. **Thử đẩy khỏi cát.** Bãi cát tập nằm bên phải, khoảng 135–154 m. P2 nhả ga và nhấc chân vịt nếu chạm cát. Khi mũi sát mép cát, P1 trỏ về điểm tựa, giữ phải rồi bấm trái để đẩy ra chỗ sâu.
3. **Phanh trước cờ xanh.** P2 nhả ga và nhấc chân vịt, P1 trỏ ra sau và chèo lùi. Vào vùng trạm là lưu mốc ngay. Giữ tốc độ so với bờ không quá 1 m/s liên tục 2 giây để vá xuồng và giúp Khoa bớt giận. Nếu Khoa đang bám mạn, giữ xuồng êm ở tốc độ đó ít nhất 3 giây để anh ấy leo lên. Khoa có thể leo ở trạm nghỉ hoặc bến cuối.
4. **Tập cua và phao.** Qua trạm là cua trái bán kính 30 m. P1 chèo chếch trái rồi trả dần về thẳng, P2 nhả ga hoặc nhấc chân vịt cho bạn quay mũi, qua cua thì hạ lại. Chừa chỗ cho đuôi xuồng văng ra ngoài cua. Sau cua, qua hai cổng phao lệch nhau. Đợi cả đuôi lọt qua cổng đầu rồi đổi hướng. Phao tập chạm được mà không làm hư xuồng.
5. **Cập bến cuối.** Hãm như khi ghé trạm, giữ tối đa 1 m/s so với bờ trong 2 giây và chờ Khoa ngồi lại nếu anh ấy đang bám mạn.

Khi vào chiến dịch, tránh lõi xoáy, đá, gỗ trôi, trâu và đàn vịt. Trước ghềnh, để máy nguội rồi lấy đà. Nghe máy lọc xọc thì kiểm tra nhiệt và chân vịt. Nếu máy đã tắt, giữ phải và giật dây bốn nhịp.

## 5. Sáu màn chính · 12 km

| Màn | Quãng đường | Việc cần nhớ |
| --- | --- | --- |
| 1 · Hạ lưu cửa sông | 1,5 km | Luyện đổi hướng qua phao mềm, đi lối ngoài xoáy nhẹ ở 361 m, ghé trạm 735 m rồi chọn khe hoặc lối vòng ở cửa đá 941 m |
| 2 · Khúc quanh cù lao | 1,7 km | Canh đuôi khi qua cửa và tránh xoáy |
| 3 · Vàm nước xiết | 1,9 km | Khởi đầu với máy tắt. Giật dây để nổ máy và chú ý giờ hẹn |
| 4 · Rạch bãi bồi | 2,1 km | Giữ lối sâu giữa ống xả và bãi cạn |
| 5 · Ngã ba gió chướng | 2,3 km | Sau xoáy 1.298 m là cua trái |
| 6 · Thượng nguồn xoáy sâu | 2,5 km | Sau xoáy 1.450 m là cua phải |

## 6. Thua, chơi lại và tính sao

Có thể thua khi Khoa rơi, xuồng vỡ, mắc cạn quá mức, bị cuốn vào lõi xoáy, kẹt trong xoáy 8 giây, làm chết 3 con vịt hoặc để Khoa giận tới 100. Xem đoạn phát lại và thẻ thua để biết nguyên nhân, sau đó thử lại từ mốc đã lưu. Vị trí một số chướng ngại có thể thay đổi khi hồi sinh.

| Kết quả | Điều kiện |
| --- | --- |
| ★ | Về bến nhưng thiếu điều kiện cửa sạch hoặc đúng giờ ở màn có áp dụng |
| ★★ | Đạt yêu cầu cửa và giờ, nhưng từng thua, làm chết vịt hoặc Khoa còn giận trên 40 |
| ★★★ | Đạt yêu cầu cửa và giờ, không thua, không làm chết vịt và mức giận cuối màn không quá 40 |

Từ **màn 2**, muốn từ hai sao phải qua sạch mọi cửa chính, không cạ trụ hoặc đi đường vòng. Từ **màn 3**, thời gian xét sao bằng thời gian chuyến đi cộng 10 giây mỗi lần thua và phải nằm trong giờ hẹn. Sau khi thắng, cả hai cùng chọn **Đi tiếp**, **Đi lại màn này** hoặc **Về bến**.

Xem thêm [hướng dẫn kỹ thuật của bản web](game.md).
