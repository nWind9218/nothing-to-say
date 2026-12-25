# Bến tập · Hai Người Một Xuồng

> Tài liệu này mô tả bộ thử hoạt ảnh và mô phỏng nhân vật độc lập. Trong chiến dịch và Bến tập trên máy chủ trò chơi, quyền điều hướng, điều tốc và lực của mái chèo theo [GDD co-op](coop-gdd.md).

Bản thử dùng ba nhân vật và 60 xương trong [Trio.blend](../art/characters/Trio.blend). Tệp này giữ nguyên các dáng và nét mặt gốc. Dùng [Bến tập](#tự-chơi-và-đối-chiếu) để tua từng bước hoặc [lái xuồng GLB](#lái-thử-trên-xuồng-glb) để so các góc nhìn trong Babylon.js.

## Xem trước

### Vòng 4 trên xuồng

[Phim lái thử 27 giây](../art/characters/review/Vong-4-tren-xuong.mp4) ghi trực tiếp các góc của Babylon.js. [GIF bám mạn và gặp gió](../art/characters/review/Khoa-gio-giat.gif) dùng góc chếch để nhìn rõ hai tay. Xem [ảnh so sánh các khớp](../art/characters/review/Khop-vong-4.png) và [khung chèo ngược trước, sau khi đồng bộ mặt P1](../art/characters/review/ride/P1-reverse-210.png).

| Giây | Cách đọc cảnh |
| ---: | --- |
| 0 | **Bay ngang** ở góc chính. Khoa văng ra ngoài cua, bám mạn, gặp hai đợt gió rồi tuột tay. Cú tuột là xung giật mô phỏng. |
| 8 | **Tự lái** ở góc chếch. Bấm **X** rồi **G** khi xuồng đứng yên. Hai tay giữ nguyên trên gỗ, chân hạ khi gió lặng. |
| 13,8 | **Tự lái** ở góc chính. Dìm chân vịt, tăng ga, cua trái và thử gọi trạm khi xuồng còn chạy nhanh. |
| 19,4 | **Xuất bến**. Nhìn lưỡi chèo kéo về đuôi rồi đẩy về mũi. |
| 23,47 | **Gãy chèo**. Lệnh đẩy dùng điểm tì mô phỏng. |
| 25,1 | **Chống kịp**. Lần này xuồng chạm đá thật trong bộ mô phỏng. |

Phim dùng GLB xuất kiểm chứng từ gói `fa00e15b`, lấy một hình sau mỗi hai bước 1/60 giây và phát ở 30 hình/giây. Phim có chú thích, không có âm thanh. Chỉ số khung/giây của trình duyệt khi chụp từng hình không đo hiệu năng trên máy đích.

### Anh Khoa bám xuồng

[Phim cận cảnh 12 giây](../art/characters/review/Khoa-bam-xuong.mp4) chiếu cả cú văng, lúc nắm gỗ và nhịp leo lại. [GIF 5,6 giây](../art/characters/review/Khoa-bam-xuong.gif) chỉ lặp hai đoạn chụp và giữ mạn.

| Mốc phim ngắn | Điểm cần quan sát | Khung tương ứng trong River-360.blend |
| --- | --- | --- |
| 0–6,4 giây | Khoa xoay vào xuồng, hai tay ôm gờ hai bên ghế giữa. Khi được leo, Khoa co gối, kéo người lên rồi mới xoay hông qua mạn. | 271–462, xem rõ tay ở khung 343 |
| 6,4–12 giây | Hai tay chụp gờ bên hông sát sàn đuôi, cạnh máy. Khoa lần tay dọc ván, vòng ngoài người lái rồi trở về ghế giữa. | 718–885, xem rõ tay ở khung 764 |

Trong [Bến tập](http://127.0.0.1:4180/), chọn **Theo xuồng**, mở danh sách hoạt ảnh ở góc phải rồi chọn **Bám mạn** hoặc **Bám đuôi** để xem cận và kéo xoay. Chọn **Xem diễn → Gãy chèo** hoặc **Xem diễn → Bám đuôi** để xem cả tình huống.

Hai động tác dùng đường cong của gờ gỗ để đặt từng bàn tay. Cổ tay và tâm nắm có vị trí riêng. Khi chuyển từ đuôi về giữa, Khoa chuyền tay sáu nhịp, luôn giữ một tay cố định. Nếu mất điều kiện leo giữa nhịp, Bến tập giữ lại quãng đường đã đi. Bộ GLB rời không chứa xuồng hoặc phần tính điểm tiếp xúc của cảnh.

### Gối Anh Khoa

[Ảnh đối chiếu](../art/characters/review/Khoa-dau-goi.png) dùng cùng khung và góc nhìn của hai bản clip nguồn. Ở **Bám mạn** lúc 1,47 giây, gối phải chuyển từ gập ngược 60,1° sang gập về sau 7,4°. Ở **Ôm chân** lúc 0,60 giây, Khoa co gối về sau 74,1° thay vì duỗi ngược 46,1°. Khi tay níu chân P2, hai chân Khoa co dưới người để bàn chân tựa xuống sàn.

[Thư viện Blender](../art/characters/Trio-Motion.blend) và [dữ liệu Bến tập](../art/characters/play/trio.bin.gz) dùng chung bản sửa. Phim và GIF đã quay trước vòng 4 vẫn dùng dáng cũ. Chạy `node --test scripts/characters/test-knees.mjs` để kiểm tra hướng gập theo trục đùi ở từng khóa và giữa hai khóa. Dùng `node scripts/characters/measure-joints.mjs` để đo lại khi ghép lên xuồng, nơi pha tư thế và đặt chân có thể làm thay đổi góc gối.

Trong cảnh **Ôm chân**, khi hông hạ thấp, hai giày đưa về trước và xoay đế theo mặt ván. [Bài kiểm tra trên xuồng](../scripts/characters/test-play.mjs) đo cả hướng gập gối, góc cổ chân và độ cao từng đỉnh lưới giày so với sàn cong trong thời gian Khoa giữ chân P2. Khi tuột tay, khuỷu đổi hướng theo cung quanh trục vai – cổ tay.

### Bám gần mũi và bay ngang

Khi cú giật làm Khoa văng về mũi, [máy trạng thái](../src/characters/actions.mjs) chọn một bên mạn cho pose 4. Trong hệ trục xuồng, điểm bám cách tâm 2,5 m về trước. Giống pose 1, nếu ghế giật sang phải (`Δvy < 0`), Khoa bám bên trái (`y = +0,55 m`). Nếu ghế giật sang trái hoặc chỉ giật dọc, Khoa bám bên phải (`y = −0,55 m`). Bên bám được giữ suốt nhịp `NPC.grip4 → NPC.grip5 → NPC.grip4`. Tọa độ này giúp đặt tay lên viền thật ở phần thuôn của mũi. Tải của khách ở pose 4 vẫn đặt trên đường giữa trong mô phỏng xuồng.

Ở **Bay ngang**, hai tay bám trực tiếp lên gờ gỗ. [Bộ tính chuyển động](../art/characters/play/tether.mjs) cho thân đu quanh hai tay theo quán tính, gió tương đối, trọng lực và lực nước lên chân. Không có gió và xuồng đứng yên thì chân buông xuống. Nếu đang ôm chân P2, Khoa chuyển từng tay sang mạn gần đuôi. Khi gió tắt, Khoa tiếp tục bám gỗ tới lúc leo hoặc rơi. Cờ `caughtRim` giữ điểm bám hình ảnh, còn `anchor.pose` giữ nguyên cho phép tính mô men của xuồng.

**X** tạo cú trượt ra mạn. **G** gọi gió trong khoảng 3,33 giây. Nếu còn ngồi, Khoa chao theo gió trước khi trượt. Nếu đã bám, **X** lần nữa cũng gọi gió. Ở **Tự do**, bấm **J** một lần để dìm chân vịt, giữ **K** và **←** hoặc **→** để thử cua. Gia tốc ngang có độ lớn trên 1,35 m/s² liên tục cùng chiều quá 0,35 giây làm Khoa văng về phía ngoài. Đây là điều kiện thử trong [bộ điều khiển](../art/characters/play/controls.mjs).

Tốc độ xuồng quyết định khả năng leo, kể cả ngay lúc bấm **C**. Tốc độ bám thật quyết định hao và hồi sức. Gió có thể chọn dáng bay, phần phóng đại của hình ảnh không làm hao sức bám hoặc gây F1. Riêng cảnh mẫu phát xung 3,1 m/s tại bước 332, lúc gió tăng lên 31 m/s, để diễn cú tuột tay ở bước 333.

Bến tập, trang lái thử và thư viện Action vòng 4 bỏ cột, xà và dây treo Khoa. Dây giật khởi động máy của P2 vẫn hoạt động. Phim 360° và tệp `River-360.blend` đã xuất trước vòng 4 vẫn có cảnh cũ ở giây 36,5.

### Thử máy và chuyến xuồng

Mở [Thử máy](../art/characters/review/Thu-may.mp4) để xem góc bám đuôi, mũi xuồng hướng lên trên. Góc cận bên phải dùng cùng lần chạy và cùng thời điểm với góc dọc. Dùng các chương trong trình phát để chuyển cảnh. Phim dài 37 giây, 1920 × 1080, 30 hình/giây.

Phim và nhật ký CSV ghi lực chèo trước đợt cân bằng ngày 2026-12-24. Trang lái thử trực tiếp dùng lực chèo hiện hành bên dưới.

| Mốc phim | Thao tác và điều cần quan sát |
| --- | --- |
| 00:00 | P2 dìm chân vịt trong 0,25 giây. Giữ ga từ giây 1, đạt 100% ở giây 3. Quan sát tay trái và khớp đuôi khi đổi hướng. |
| 00:04 | P2 nhấc chân vịt khi vẫn giữ ga. Lực đẩy về 0 N, xuồng tiếp tục trôi. Dìm lại lúc 5,62 giây, nhả ga lúc 6,25 giây. |
| 00:07 | P1 kéo một bên ở mũi, tạo lực ngang 250 N. Từ 9,45 giây, chèo ngược tạo lực hãm 200 N. Mỗi nhịp lực kéo dài 0,4 giây. |
| 00:13 | Đá gần, không chống. Mũi khựng lại ở 15,37 giây. Anh Khoa tiếp tục lao về trước, lộn qua mạn rồi ngoi lên. |
| 00:19,5 | Cùng vị trí đá, cùng ga. P1 giơ chèo sớm. Chèo gãy, Anh Khoa chao trên ghế. P2 lập tức nhấc chân vịt. |
| 00:26 | Hai lượt phát cạnh nhau trong 3,5 giây. Cả hai va đúng 26,60 giây. Vạch trắng là ngưỡng rơi 3,00 m/s. |
| 00:29,5 | Đá xa hơn, có thêm đà. Va ở 33,70 giây, thân xuồng vỡ đôi, ba người rơi và mái chèo trôi riêng. |

[Chuyến xuồng 360°](../art/characters/review/Chuyen-xuong-360.mp4) dài 59,5 giây, 1600 × 900, 30 hình/giây. Góc máy quay trọn một vòng trong 7 giây đầu, sau đó cắt cận để đọc động tác. Cả tám cảnh chạy qua cùng máy trạng thái. Bộ dựng chủ động phát các tín hiệu như bùn, trạm nghỉ, nhiệt và xung va để đi qua đủ 49 hoạt ảnh.

| Bắt đầu | Diễn biến |
| --- | --- |
| 00:00 | Xuất bến, chèo, bẻ lái, nhấc chân vịt |
| 00:07 | Chống, đẩy hụt, đẩy trúng, gãy chèo, bám mạn, quạt tay và thay chèo |
| 00:15,5 | Máy nóng, va đá, tắt máy, giật hụt và bốn nhịp giật thành công |
| 00:23,5 | Bám đuôi rồi leo lại ở trạm |
| 00:29,5 | Mắc cạn, Anh Khoa ôm chân, P2 co gối |
| 00:36,5 | Bản phim trước vòng 4. Khoa bám dây, bay ngang, trở về điểm bám rồi rơi F1. |
| 00:44,5 | Dính bùn, năm mức tâm trạng rồi bỏ chuyến F8 |
| 00:53 | Va ở 3,58 m/s và vỡ xuồng F2. Lượt này có vận tốc xuất phát khác lượt Đá xa. |

Xem nhanh [GIF chân vịt](../art/characters/review/Chan-vit.gif) và [GIF vỡ xuồng](../art/characters/review/Vo-xuong.gif).

## Tự chơi và đối chiếu

Chạy `npm run characters:play` ở thư mục gốc với Node.js 18 trở lên rồi mở [Bến tập](http://127.0.0.1:4180/). Trình duyệt cần WebGL 2 và hỗ trợ giải nén gzip. Máy chủ chỉ phục vụ các tệp đã liệt kê trên máy cục bộ.

Nếu cổng 4180 vẫn chạy phiên trước khi thêm `tether.mjs`, có thể chạy song song bằng `npm run characters:play -- 4181` và mở [Bến tập trên cổng 4181](http://127.0.0.1:4181/).

1. Ở **Thử máy**, chọn một trong bốn lượt. Tạm dừng rồi kéo thanh tua để đọc từng bước 1/60 giây. Đổi giữa **Theo xuồng** và **Góc ngang**, kéo chuột để đổi góc hoặc bấm **Xoay 360°**.
2. Ở **Tự lái → Đá gần**, bấm **J**, giữ **K** và đi thẳng. Chọn lại Đá gần, lặp thao tác và giữ **Q** trước khi chạm đá ít nhất 0,25 giây. So độ sốc và kết quả. Nhấc chân vịt bằng **J** sau khi đỡ.
3. Ở **Đá xa**, giữ ga để thấy ngưỡng vỡ, hoặc giữ **←** hay **→** sớm để né. Khoảng cách 5 m và 12,8 m đo giữa tâm xuồng lúc xuất phát và tâm đá. Tốc độ thật phụ thuộc thao tác.
4. Ở **Xem diễn**, chọn cảnh hoặc chọn từng hoạt ảnh trong danh sách ở góc phải. **Tự do** cho phép gửi nhanh sự kiện thử bằng phím. Các đường có đá ẩn các nút ép phản ứng của khách.

| Vai | Điều khiển trên cùng bàn phím |
| --- | --- |
| Điều hướng · P1 | **A** chèo, **S** chèo ngược, **Q** giữ chống. Ở Tự do, **D** thử đẩy có điểm tì, **F** thử gãy. Sau gãy dùng **A** quạt tay. |
| Điều tốc · P2 | **J** đổi giữa dìm và nhấc, giữ **K** lên ga, nhả để giảm. **← →** bẻ cần. **L** thử tắt máy ở Tự do, **I** giật đúng, **O** giật hụt. |
| Anh Khoa · khách tự phản ứng | Ở Tự do, **Z** thử chao, **X** bám mạn, **G** gió giật, **C** gọi trạm, **B** bùn, **V** tăng độ giận, **N** thử rơi. |

Chỉ dẫn chuột trong phim mô tả đầu vào theo vai trong đặc tả. Bến tập dùng phím hoặc các nút trên màn hình để một người thử cả hai vai. Khi chạm nhanh K, Bến tập giữ ga tối thiểu 43 bước để thấy phản ứng. Thử máy dùng thời gian giữ chính xác theo nhật ký.

## Từ đầu vào tới kết quả

[Máy trạng thái](../src/characters/actions.mjs) chốt tín hiệu đầu bước, chia thời gian ở 120 Hz cho hoạt ảnh và tích phân các phần nhịp chèo. [Mô phỏng](../src/characters/physics.mjs) tiến ở 60 Hz, phát sự kiện va ngay cuối bước. Hoạt ảnh đọc kết quả. Tua, xoay camera và tốc độ phát không sửa quyết định vật lý.

- **P1 có 15 hoạt ảnh.** Một nhịp chèo kéo dài 24 bước, nghỉ tới mốc phát kế tiếp 0,625 giây tính từ đầu nhịp. Có điểm tì mới đẩy được 900 N. Giơ mất 0,15 giây, sau đó chống thêm 0,10 giây mới đủ điều kiện giảm va ở mũi. Chèo gãy nếu đã chống và tốc độ va ban đầu từ 2,5 m/s. Sau 2 giây liên tục ở trạm nghỉ với tốc độ không quá 1 m/s, P1 nhận chèo và trở về Nghỉ. Nếu không thao tác, `P1.replace` diễn đủ 1,5 giây. Bản thử cho phép chèo hoặc giơ chống ngay khi lệnh hợp lệ. Nhịp quạt tay trước đó vẫn có hồi 0,625 giây và khoảng đệm lệnh 0,15 giây.
- **P2 có 18 hoạt ảnh.** Cần lái giới hạn ±40°, đổi tối đa 90°/s. Hướng lực quay bằng nửa góc cần. Khớp nâng quay quanh chốt cố định ngoài đuôi. Tay ga tác động trong 2 giây khi tăng và 5 giây khi giảm. Máy có nóng, lọc xọc, chết máy, giật hụt, giật đủ bốn lần và nổ lại. Độ nóng, nguyên nhân sự cố và lớp hoạt ảnh co chân được xử lý riêng.
- **Anh Khoa có 16 hoạt ảnh.** Sốc từ 0,6 m/s làm chao, từ 1,2 m/s chuyển sang bám, từ 3 m/s làm rơi. Hướng giật chọn mạn giữa, đuôi, chân P2 hoặc mạn gần mũi. Khi `gripSpeed` trên 3 m/s liên tục 0,5 giây, máy trạng thái chọn `NPC.grip5`. Về 2,5 m/s hoặc thấp hơn đủ 0,5 giây thì trở lại dáng bám trước đó. Leo cần tích lũy 3 giây ở trạm hoặc đích khi tốc độ không quá 1 m/s. Cạn sức bám dẫn tới F1, giận đạt 100 dẫn tới F8.

Trong hệ trục thân xuồng, x hướng mũi và y hướng trái. Ga `g` và độ dìm `d` nằm trong [0, 1]. Vận tốc dọc so với nước là `u`. Khi máy chạy, lực đẩy `T = 2500 g² d max(0, 1 − u/12)` N. Máy tắt hoặc chân vịt nhấc hẳn thì T bằng 0.

Trong bản chơi hiện hành, tay lái còn ăn nước khi xuồng trôi tới với chân vịt nhúng. Tải do dòng nước là `d × min(520, 130 × max(0, u)²)` N. Phản lực ngang ở đuôi dùng giá trị lớn hơn giữa tải này và `T`, nhân với sin của nửa góc cần lái. Tay đòn ở đuôi là 2,4 m. Bản ghi trong phim và CSV chỉ dùng lực đẩy `T` để tính phản lực ngang. Bổ sung tải do dòng nước giúp P2 giữ lái ở ga thấp.

Chèo thẳng đẩy tới 230 N, từ 0 N ở bản ghi cũ. Lực dọc giảm tuyến tính theo góc ngắm và về 0 N khi ngắm ngang 90°. Lực ngang tăng tuyến tính tới 560 N ở 45° rồi giữ mức đó đến 120°. Bản ghi cũ đạt tối đa 250 N ở 20°. Tay đòn hiệu dụng giảm từ 2,2 m xuống 1,75 m để tăng lực dạt trong khi hạn chế đà xoay. Ngắm quá 120° tạo lực hãm 330 N, từ 200 N ở bản ghi cũ. Sau khi gãy chèo, quạt tay tạo 25% lực theo cùng hướng.

Đá va với thân 5,5 × 1,1 m. Mô phỏng xét tốc độ tại điểm tiếp xúc theo pháp tuyến và cho nảy lại 20%. Chống đúng giảm 2 m/s khi tính sát thương. Độ sốc S là giá trị lớn hơn giữa biến thiên vận tốc ghế trong 0,25 giây và 1,2 lần mức va sau đỡ. Mốc nứt là 1,5 m/s, mốc sự cố máy do va là 2 m/s. Va từ 3,5 m/s sau đỡ hoặc nứt lần thứ ba gây F2, được ưu tiên trước F1.

| Lượt | Bước va từ 0 | Tốc độ va | Sau đỡ | S tại ghế | Kết quả |
| --- | ---: | ---: | ---: | ---: | --- |
| Đá gần, thả chèo | 142 | 2,79 | 2,79 | 3,34 | F1 |
| Đá gần, giữ chống | 142 | 2,79 | 0,79 | 0,94 | Gãy chèo, khách còn trên xuồng |
| Đá xa, đi thẳng | 252 | 5,08 | 5,08 | 6,10 | F2 |

[Nhật ký CSV](../art/characters/review/thu-may.csv) ghi 2.010 bước. Các giá trị trong bảng tính bằng m/s. Cột `t` là thời gian cuối bước, `tick` đếm từ 0 trong từng lượt. Phim lấy các bước chẵn. Cột `lambda` và `delta` tính bằng độ, `yaw` bằng radian, `r` bằng radian/giây, `T`, `strokeX` và `strokeY` bằng N. Sau khi có kết quả, các khung còn lại diễn lại hậu quả. Phim giữ số đo lúc va để dễ đọc.


## Nhân vật GLB cho Babylon.js

Mỗi vai có hai mức chi tiết, chung 20 xương và cùng bộ hoạt ảnh. Số tam giác dưới đây tính trên toàn bộ lưới trong từng tệp, kể cả các nét mặt và bàn tay được bật luân phiên.

| Vai | Bản gần | Bản xa · LOD1 | Hoạt ảnh |
| --- | ---: | ---: | ---: |
| Điều hướng | [44.901](../art/characters/export/glb/P1.glb) | [21.925](../art/characters/export/glb/P1.lod1.glb) | 15 |
| Anh Khoa | [44.937](../art/characters/export/glb/NPC.glb) | [21.960](../art/characters/export/glb/NPC.lod1.glb) | 16 |
| Điều tốc | [44.925](../art/characters/export/glb/P2.glb) | [22.001](../art/characters/export/glb/P2.lod1.glb) | 18 |
| **Cả ba** | **134.763** | **65.886** | **49** |

Chạy `node art/characters/export/serve.mjs` rồi mở [trang thử Babylon.js](http://127.0.0.1:4190/). Trang tải Babylon.js từ CDN. Chọn **Chi tiết** để đổi mức lưới, **Xem từng clip** để chọn dáng từng vai. [Bảng đối chiếu](../art/characters/review/glb/index.html) dùng được ngoại tuyến. Hội đồng chấm bản gần **94/100**, bản xa **83/100**. Dùng bản gần khi cần đọc ngón tay và phụ kiện. Có thể thử LOD1 khi nhân vật cao khoảng 150–180 px trên màn hình. Chưa đo tốc độ khung hình trên thiết bị đích.

[Bộ phát Babylon.js](../art/characters/export/trio-babylon.mjs) nhận từng vai từ cùng một lần gọi `createTrio().step(dt, input)`. Gọi `actor.apply(state.P2, dt)` với cả `overlays` để giữ lớp tay đổi ga khi lái. Mặt, tay và đạo cụ bật hoặc tắt theo từng khung. [Hướng dẫn xuất GLB](../art/characters/export/README.md) có lệnh dựng lại từ Blender.

### Lái thử trên xuồng GLB

Vẫn dùng máy chủ `node art/characters/export/serve.mjs`. Mở [Lái thử](http://127.0.0.1:4190/art/characters/export/ride.html) hoặc [bản nhẹ LOD1](http://127.0.0.1:4190/art/characters/export/ride.html?lod=1). Mỗi lượt nạp ba GLB nhân vật và một GLB cảnh cùng mức chi tiết. Hai bản [boat.glb](../art/characters/export/glb/boat.glb) và [boat.lod1.glb](../art/characters/export/glb/boat.lod1.glb) lần lượt có 48.656 và 31.148 tam giác. Bộ ghép tắt `mast`, `boom` và `Dây mẫu` ngay cả khi mở gói cũ còn chứa các lưới đó.

| Chế độ | Cách thử |
| --- | --- |
| **Tự lái** | P1 dùng **A** để chèo tới, **S** để chèo ngược, **Q** để chống và **D** để thử đẩy. P2 bấm **J** để dìm hoặc nhấc chân vịt, giữ **K** để tăng ga rồi nhả để giảm, dùng **← →** để lái. Bấm **X** để Khoa bám mạn, **G** để gọi gió. Khi xuồng chậm còn tối đa 1 m/s, bấm **C** và giữ tốc độ thấp đủ 3 giây để leo. |
| **Né đá** | Tâm đá cách tâm xuồng 12,8 m khi xuất phát. Nhấn **J**, giữ **K** và bẻ lái sớm. Chọn lại **Né đá** để chạy từ đầu. Các nút ép phản ứng của khách, đẩy và gãy chèo bị vô hiệu hóa trong lượt này. |
| **Xem mẫu** | [Bộ điều khiển chung](../art/characters/play/controls.mjs) phát tám tình huống. Khoa bám mạn trong cảnh 2 **Gãy chèo** (khoảng giây 9,3) và bám đuôi trong cảnh 4 **Bám đuôi** (khoảng giây 24,2). Thời gian tính từ lúc bấm Xem mẫu. |

[Bộ ghép cả đội](../art/characters/export/crew-babylon.mjs) dùng trực tiếp `animator` từ [cảnh Bến tập](../art/characters/play/scene.mjs) để đặt ghế, bàn tay, cần lái và điểm bám. Xem [quy ước bám gần mũi và bay ngang](#bám-gần-mũi-và-bay-ngang) khi đối chiếu với phim cũ. Muốn đọc số đo lực đẩy, tua từng bước và soi góc ngang, mở **Thử máy** trong Bến tập.

Góc mặc định [Thẳng chếch trái](http://127.0.0.1:4190/art/characters/export/ride.html?cam=hero) đặt cao 4,5 m và lùi 7,4 m. Mũi xuồng hướng lên trái, khung cận giữ mặt Khoa. Hội đồng vòng 4 chấm 87/100 trên máy tính. P2 đôi khi che điểm bám, lưng P1 và mũ Khoa che lưỡi chèo. Dùng [Chếch 17°](http://127.0.0.1:4190/art/characters/export/ride.html?cam=tilt) để soi tay trên gỗ và đá gần. [Thẳng](http://127.0.0.1:4190/art/characters/export/ride.html?cam=mid) dễ căn trục mũi nhưng đầu P1 che đá gần. [Cao sau đuôi](http://127.0.0.1:4190/art/characters/export/ride.html?cam=high) phù hợp để quan sát thao tác, thấy đá muộn khi chạy nhanh.

Ba góc đầu dùng chung camera cận chỉ vẽ Anh Khoa. Sau khi tách lớp hiển thị, điểm khung mặt tăng từ 65 lên 94/100. Trên màn hình nhỏ, mở **Góc nhìn** để chọn máy quay và **Thử phản ứng Anh Khoa** để hiện nút của khách. Khi mở bảng góc ở 844 × 390, đá có thể bị che đến khi chọn xong. Ở 390 × 844, bảng Điều tốc che đuôi xuồng. Xem [ảnh so sánh ngoại tuyến](../art/characters/review/ride/index.html) và [kết quả từng lần chấm](../art/characters/export/CODEX-REPLY.md#vòng-3).

## Tệp nguồn và kiểm định

| Tệp | Cách dùng |
| --- | --- |
| [Trio-Motion.blend](../art/characters/Trio-Motion.blend) | Thư viện 49 Action có nhiều đối tượng dùng chung một nhịp, kèm cảnh tập nét mặt chính diện. Dụng cụ ở đây phục vụ xem từng động tác riêng. |
| [Thu-may.blend](../art/characters/Thu-may.blend) | 1.005 khung. Bốn lượt bắt đầu tại 1, 391, 586 và 781. Chọn máy **Cận cảnh • máy và mái chèo** và đặt kích thước 1020 × 594 để xem góc thứ hai. Đoạn đối chiếu 105 khung chỉ thêm khi ghép phim. |
| [River-360.blend](../art/characters/River-360.blend) | 1.785 khung với tám mốc trên timeline. Có thể chỉnh riêng thân trước, thân sau, trục, chân vịt, cần nối, xương và máy quay. |

Các cảnh trên sông dùng hệ tọa độ bám theo xuồng, với 2,2 đơn vị Blender tương ứng 1 m. Tệp Blender chứa khung chuyển động, mô hình và mặt nước tham chiếu. Bộ dựng OpenGL dùng các ma trận này cho hai góc quay, thêm mặt sông chuyển động, phản chiếu, bọt nước và cảnh ven sông. Phần ghép phim thêm chữ, bảng đo, âm thanh tổng hợp và chương. Xoay chân vịt đã giảm tốc hiển thị để thấy từng cánh ở 30 hình/giây. Tốc độ quay nhìn thấy không dùng để suy ra vòng tua máy.

Bản thử tập trung vào chuyển động ngang, quay thân và va đá trên đoạn thẳng. Camera đặt gần để duyệt tiếp xúc. Chuyển động nhấp nhô, văng, bơi, nổi, tách thân và các mảnh vỡ sau khi có kết quả là hoạt ảnh. Chưa tích hợp chiến dịch sáu màn, mạng hai người hay thủy động lực học ba chiều. Thử máy và đường có đá dùng chung hàm `stepCourse`. Các cảnh tập tự do và Xem diễn có thể cấp sự kiện trực tiếp để kiểm tra phản ứng.

### Hội đồng duyệt bản thử

Nhóm dev phụ trách máy trạng thái, dựng hình, bàn phím và công cụ ghi. Hai tác nhân AI độc lập chấm theo vai trò hình ảnh và gameplay. Đây là kiểm tra nội bộ bằng tệp thực tế và chạy lại đầu vào. Chưa tổ chức chơi thử với người dùng thật.

[Biên bản vòng 4](../art/characters/export/CODEX-REPLY.md#vòng-4) ghi riêng điểm đọc lực **97/100**, nhịp chèo **84/100**, góc chính **87/100** và video **89/100**. Điểm tự động của khớp là **95/100** khi bật tư thế ngồi của Babylon.js. Vẫn có góc che lưỡi chèo và cánh tay cấn thân trong lúc chuyển từ ghế sang bám. Các số dưới đây thuộc các phim đã xuất trước vòng 4.

| Tệp đã duyệt | Hình ảnh và âm thanh | Gameplay và vật lý |
| --- | ---: | ---: |
| Thử máy | 95/100 | 99/100 |
| Chuyến xuồng 360° | 95/100 | 96/100 |
| Bám mạn, chấm riêng động tác | 96/100 | 98/100 |
| Bám đuôi, chấm riêng động tác | 94/100 | 97/100 |

Hội đồng hình ảnh chấm phim cận cảnh 95/100 và GIF 93/100. Hội đồng gameplay kiểm 119 khung bám mạn, 90 khung bám đuôi và 144 vị trí nội suy giữa các khung đưa tay. Mỗi lần đổi tay đều có một tay giữ gỗ. Mô hình dùng dáng nắm dựng sẵn nên da ngón có thể lấn nhẹ vào mép bo. Các phép kiểm này áp dụng cho chuyển động của bản thử.

Giám khảo gameplay đối chiếu 4.020 ô số và 390 dòng thông số điều khiển trong phim Thử máy, 210 nửa khung của đoạn so sánh, cùng 1.785 chỉ báo và 1.785 nhãn P2 trong phim 360°. Điểm gameplay của phim 360° tăng từ 94 lên 96 sau khi bổ sung nhãn giảm ga khi bẻ lái và sửa khuỷu tay bật ngược lúc đổi bên. Còn vài góc cận che một phần tay quạt nước hoặc chỗ bám chân. Dùng góc xoay tự do trong Bến tập để quan sát thêm.

- Qua các vòng đầu, hội đồng yêu cầu sửa chân xuyên mạn, góc bị tay che, chỗ Anh Khoa bám, thời điểm phụ đề và tay ga rời cụm máy. Bản sau gắn cần vào khớp, tách tay P2 khi khách ôm gối và ưu tiên góc dọc.
- Kiểm từng bước đã phát hiện hai lỗi thời gian. Chống bắt đầu sớm một bước và lực chèo thiếu một bước. Kiểm thử hiện khóa cả ranh giới chống ở bước 14/15 và sáu nhịp đủ 0,4 giây. Phụ đề tốc độ va cảnh cuối 360° lấy từ lần chạy.
- Khi xem lại phim, hội đồng yêu cầu giữ mái chèo qua cú giật F1, mở góc lưỡi lúc hãm, khóa nắm tay phía trên và giữ cần gắn vào đuôi khi P2 rơi. Hai video đều đã qua vòng kiểm tra hình ảnh và âm thanh.
- Kiểm tra hình học quét các đầu nối trên 2.790 khung trước khi ghép, và hai bàn tay trên cán ở 71 + 150 khung chèo xuôi hoặc ngược. Mở lại hai tệp Blender, kiểm thêm các ma trận, kể cả bàn tay đang hiện, tại 20 + 40 thời điểm gồm đầu và cuối cảnh. Sai số thành phần lớn nhất dưới 0,000045 đơn vị.

P2 vào dáng lái khi độ lớn góc cần thực đạt 6°, trở về dáng thẳng khi còn 3° hoặc ít hơn. Giữa hai ngưỡng, nhân vật giữ lựa chọn trước. Góc cần và lực đẩy vẫn theo mô phỏng. Thân nghiêng theo hướng lái, tay tăng hoặc giảm ga theo cùng đồng hồ với hoạt ảnh toàn thân. Khi máy lọc xọc, phản ứng hoảng cũ bị hủy kể cả khi cứu máy ngay trong bước đó.

Chạy `npm run characters:test` để kiểm máy trạng thái, vật lý, Bến tập, [độ ổn định khi rung cần](../scripts/characters/test-fsm-robust.mjs), [sáu GLB nhân vật](../scripts/characters/test-export.mjs) và [hai GLB xuồng](../scripts/characters/test-boat.mjs). Bốn bài cho xuồng so danh sách bộ phận với `play/trio.bin.gz`, kiểm giới hạn dưới 50.000 và 32.000 tam giác tương ứng, và yêu cầu các cực trị tọa độ từng bộ phận lệch dưới 0,02 đơn vị Blender. Các bài chạy cục bộ, không cần mở máy chủ Babylon.js. Kiểm tra khuất mặt và tầm nhìn cần xem thêm cảnh thực tế.

[Kiểm thử mái chèo](../scripts/characters/test-paddle.mjs) đối chiếu hướng quạt, số bước lưỡi ngập nước, khoảng cách hai tay tới trục cán và lúc chống đá. [Kiểm thử Bến tập](../scripts/characters/test-play.mjs) đo thêm cổ tay, cổ chân, hai tay khi chao, rơi lúc đang với và đổi tay từ chân P2. Sau khi dựng lại `trio.bin.gz`, cần đồng bộ cả hai mức GLB của các vai thay đổi trước khi so khớp. Dùng `node scripts/characters/measure-joints.mjs` để xem sai lệch sau khi ghép lên xuồng, thêm `--plain` để đo dáng ngồi của Bến tập.

### Dựng lại trên Windows

Các lệnh dựng hai phim dưới đây phục vụ các bản quay trước vòng 4. Phim và GIF vòng 4 ghi riêng từ trang `ride.html`, dùng các mốc ở [Vòng 4 trên xuồng](#vòng-4-trên-xuồng).

Thực hiện từ thư mục gốc. Cần Node.js 18+, Blender 5.3.1, FFmpeg có libx264, phông Segoe UI trên Windows, Python với NumPy, Pillow và ModernGL cùng trình điều khiển OpenGL. Các lệnh dưới tạo lại bản dựng và ghi đè các tệp đầu ra của Bến tập. Lưu riêng thay đổi thủ công trước khi chạy. Tệp gốc `Trio.blend` chỉ được đọc.

```powershell
$blender = 'D:/Tools/Blender/blender-5.3.1-windows-x64/blender.exe'
$motion = 'art/characters/motion'
$src = 'art/characters/Trio.blend'
$env:PYTHONUTF8 = '1'
New-Item -ItemType Directory -Force .motion-work/pilot | Out-Null
py -m pip install --target .motion-work/libs numpy Pillow moderngl
$env:PYTHONPATH = (Resolve-Path .motion-work/libs).Path
& $blender --background --factory-startup --disable-autoexec $src --python-exit-code 1 -P "$motion/build.py"
& $blender --background --factory-startup --disable-autoexec $src --python-exit-code 1 -P "$motion/export_play.py"
node "$motion/record.mjs" .motion-work/takes.json
node "$motion/trials.mjs" .motion-work/pilot
& $blender --background --factory-startup --disable-autoexec $src --python-exit-code 1 -P "$motion/river.py" -- .motion-work
& $blender --background --factory-startup --disable-autoexec $src --python-exit-code 1 -P "$motion/river.py" -- .motion-work/pilot --drive
& $blender --background --factory-startup --disable-autoexec art/characters/River-360.blend --python-exit-code 1 -P "$motion/check_motion.py" -- .motion-work
& $blender --background --factory-startup --disable-autoexec art/characters/Thu-may.blend --python-exit-code 1 -P "$motion/check_motion.py" -- .motion-work/pilot
py "$motion/film.py" .motion-work --refresh
py "$motion/publish.py" .motion-work
py "$motion/grips.py" .motion-work
py "$motion/pilot.py" .motion-work/pilot --refresh
py "$motion/telemetry.py" .motion-work/pilot
npm run characters:test
```

Đối chiếu cơ chế ở các Tab 2, 3, 4 và 6 của [đặc tả kỹ thuật](https://claude.ai/artifact/7hv9U1bXA6wGgfki6GLBX2#3e16bfed-8179). Phạm vi áp dụng của đặc tả và Map v0.9 được ghi trong [danh mục nguồn](README.md).
