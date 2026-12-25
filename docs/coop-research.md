# Làm sao biết hai người thực sự cần nhau?

**Nothing to Say · Cơ sở thiết kế và đề cương chơi thử · 25/12/2026**

Phép thử quan trọng nhất là quan sát một khúc cua. Người cầm chèo chọn đường, người cầm máy chọn lúc giảm ga rồi lấy đà. Khi qua cua, mỗi người có kể được một quyết định của bạn mình đã cứu xuồng hay không?

## Bằng chứng và giới hạn

| Căn cứ | Ý nghĩa đối với thiết kế |
| --- | --- |
| Trong lý thuyết trò chơi hợp tác, một thành viên thiết yếu có mặt trong mọi nhóm có thể thắng. [Ohio State, *Cooperative Game Theory*, định nghĩa 4.3](https://www.asc.ohio-state.edu/peck.33/gametheory/cooperative.pdf#page=3) | Với cùng một đích, thử cả hai ghế, riêng từng ghế và xuồng trôi tự do. Một lượt về bến bằng một ghế đủ bác bỏ điều kiện bắt buộc hai vai. Nhiều lượt thua chỉ mô tả các cách lái đã thử. |
| [Harris và Hancock, CHI 2019](https://uwaterloo.ca/touchlab/references/asymmetry-and-beyond-improving-social-connectedness) nghiên cứu ai cần ai và vào lúc nào. Trong thử nghiệm với 36 cặp, người chơi thấy gắn kết hơn khi hai vai cần phối hợp chặt chẽ. Ở thử nghiệm khác, lợi ích khác nhau giữa hai vai. [Harris, luận án, chương 6–7](https://www.theplayfulpixel.ca/files/harris2019-uw-ethesis.pdf#page=124) | Đo cảm nhận từng ghế riêng. Đổi người chủ động theo tình huống. Nghiên cứu dùng nguyên mẫu khác và chưa xác định mức lực hay thời gian phản ứng phù hợp cho xuồng. |
| [Hunicke, LeBlanc và Zubek, MDA](https://www.cs.northwestern.edu/~hunicke/pubs/MDA.pdf) phân biệt luật, hành vi nảy sinh khi chơi và trải nghiệm. [Sweetser và Wyeth, GameFlow, tr. 20–21](https://www.valuesatplay.org/wp-content/uploads/2007/09/sweetser.pdf#page=20) đánh giá riêng thử thách, khả năng điều khiển và phản hồi. | Có thể tăng độ khó của quyết định trong khi giữ độ nhạy điều khiển ổn định. Tỉ lệ thua cao tự nó chưa cho biết người chơi có thích thử lại. |
| [Đạo diễn Koichi Hayashida](https://www.gamedeveloper.com/design/the-secret-to-i-mario-i-level-design) mô tả cách giới thiệu, phát triển, biến tấu rồi kiểm tra một kỹ năng. [Mike Booth, Valve, phần *Adaptive Dramatic Pacing*](https://cdn.cloudflare.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf#page=78) xen khoảng nghỉ sau đỉnh áp lực. | Tăng độ khó theo chặng và giữ khoảng yên trước trạm. Đây là kinh nghiệm sản xuất của hai đội, các mốc thời gian cần đo trên sông của game. |
| [W3C, SCXML §4.1](https://www.w3.org/TR/scxml/) mô tả thứ tự xử lý khi rời trạng thái, thực hiện chuyển tiếp và vào trạng thái mới. [Microsoft, XAG 103](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/103) khuyến nghị truyền tín hiệu quan trọng qua nhiều giác quan và bổ sung dấu hiệu ngoài màu sắc. | Tách hiệu ứng xảy ra một lần khỏi lực nước tác dụng liên tục. Dùng nhãn, hình và âm báo cho các thay đổi cần phản ứng. |

## Giả thuyết cần thử trên sông

Các ví dụ dưới đây là đề xuất thử nghiệm. Tra luật đang chạy trong [bản chơi](game.md) và [thông số sông](map/mechanics-and-parameters.md).

- **Trước trạm 735 m của màn 1**, cho hai người chọn có tận dụng xoáy nhẹ ở 361 m hay đi vòng. Thử cho xuồng đang chạy nhận một lần tăng tốc. P1 cần chọn hướng ra trước khi vào. P2 phải tính cả quãng hãm sau cú đẩy. Nếu cứ giữ hết ga luôn có lợi, lựa chọn mất ý nghĩa.
- **Sau trạm**, thử xoáy vừa còn đường sửa sai, xoáy to buộc lấy hướng sớm hơn và xoáy tử thần có lõi nguy hiểm được báo trước. Ở các màn sau, đổi tình huống thoát xoáy bằng cua ngược, đá hoặc gỗ trôi. Giữ cấp theo chặng khi [đổi seed hồi sinh](map/seed-checkpoint-respawn.md) để người chơi áp dụng được điều vừa học.
- **Trong lúc bị cuốn**, hai người cần thấy cùng cấp xoáy và thời gian còn lại nếu có giới hạn. Gợi ý riêng việc cần làm, chẳng hạn P1 đưa mũi ra mép, P2 lấy đà khi mũi đúng hướng. Đo từ khi có thể nhận ra nguy hiểm tới thời điểm cuối còn cứu được xuồng. Nếu thao tác đúng ngay lúc báo vẫn dẫn tới thua, sửa thời điểm báo hoặc lối thoát trước khi chỉnh độ nhạy.

## Quy trình kiểm chứng

1. **Cô lập lực trên nước lặng.** Từ đứng yên, thử chèo thẳng, chèo chéo, luân phiên hai bên, quay rồi chèo lùi. Thử cả khi nhả ga và khi nhấc chân vịt. Đo quãng tiến tích lũy để tìm cách tự di chuyển. Cho P2 tăng ga ở nhiều mức, rê hết hai phía khi P1 nghỉ. So góc mũi với lượt giữ con trỏ ở giữa màn hình tại cùng mức ga. Tách quán tính, dòng nước và cú đẩy khỏi điểm tựa.
2. **Thử phá luật trên sáu màn.** Giữ cùng seed, mốc xuất phát và thời hạn. Để ghế còn lại tự chọn cách lái phù hợp khi thiếu đồng đội. Thử thêm P2 giữ ga cố định và P1 chỉ giữ một hướng. Ghi quãng xa nhất, trạm qua được, thua, hết giờ và về bến riêng. Nếu một cách giữ nguyên lệnh vẫn qua đều các cụm khó, xem lại nhu cầu ra quyết định của ghế đó.
3. **Kiểm tra từng lần chuyển trạng thái.** Cho xuồng vào, lùi khỏi vùng tác động rồi vào lại, chạm đúng ngưỡng hết giờ, thua và hồi sinh. Bác bỏ nếu nhận thưởng lặp trong cùng một lần đi qua, hai máy báo trái nhau hoặc còn đồng hồ cũ ở trạm. Thử tắt âm và che thông tin màu để kiểm tra người chơi còn nhận ra mức nguy hiểm.
4. **Quan sát người chơi.** [Hullett và cộng sự, ESEM 2012, mục thử nghiệm bên ngoài](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ESEM12-CameraReady.pdf#page=3) mô tả việc quan sát người chơi mục tiêu tự thử, kết hợp số liệu hành vi với phản ứng của họ. Đề xuất bắt đầu với 5 cặp mới, không hướng dẫn miệng, tối đa 3 lượt tới trạm đầu rồi đổi vai. Ghi riêng lượt đầu, số cặp tới trạm, số lần thua mỗi km, nguyên nhân và câu trả lời độc lập của từng ghế về điều họ sẽ làm khác đi.

**Mốc xem xét nội bộ cho vòng thử đầu** · Nếu cả 5 cặp qua ngay và không cần đổi nhịp, tăng yêu cầu phối hợp. Nếu dưới 3 cặp tới trạm sau 3 lượt, xem lại điểm nghẽn đầu tiên. Nếu từ 2 người cùng ghế không chỉ ra được quyết định nào của mình có tác dụng, ưu tiên sửa vai đó. Đây là ngưỡng thăm dò của nhóm thiết kế. Chưa có kết quả chơi thử với người thật trong tài liệu này.
