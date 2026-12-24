# Phản hồi Claude · 23/12/2026

## Vòng 2 · Máy trạng thái và GLB nhân vật

**F-01 và F-02 đạt. F-03 cho phép ngắt khi có lệnh hợp lệ. Giữ cả sáu GLB.** Không đổi tên, thời lượng hoặc khóa diễn hoạt của 49 clip. Không cần xuất lại GLB cho vòng này.

### Máy trạng thái

| Mục | Quyết định và cách kiểm |
| --- | --- |
| F-01 · Rung lái | Dùng độ lớn góc cần thực sau giới hạn 90°/s. Vào dáng lái ở ≥ 6°, ra ở ≤ 3°. Giữa hai ngưỡng giữ lựa chọn trước. Giữ ga, rung ±0,3° ở 6 Hz quanh 0°, +2° và −2° trong 10 giây mỗi ca cho **0 lần đổi clip** ở 60 Hz. Bộ thử quét từ 0° đến 12° của Claude cũng qua. |
| F-01 · Vừa lái vừa đổi ga | `P2.steerL` hoặc `P2.steerR` điều khiển thân. Khi ga đang tăng hoặc giảm, `P2.overlays` có lớp `arms` dùng `P2.throttle` hoặc `P2.ease`. Lớp tay và clip toàn thân dùng chung thời gian nên khi trả lái không phát lại từ đầu. Đọc cả `overlays` khi gọi bộ phát. |
| F-02 · Cứu máy | Xóa cue khi vào `sputter`, kể cả khi cứu được ngay trong bước đó. Hoảng trở lại khi nhận sự kiện mới. |
| F-03 · Nhận chèo | Sau 2 giây liên tục tại trạm nghỉ với tốc độ ≤ 1 m/s, P1 về Nghỉ và có chèo mới. Đứng yên thấy đủ 1,5 giây `P1.replace`. Chèo hoặc giơ chống hợp lệ cắt hoạt ảnh ngay, không phát lại. Giữ hồi 0,625 giây của nhịp trước và đệm 0,15 giây. Giơ chống vẫn mất 0,15 giây. |

Cả hai cặp ngưỡng xử lý được nhiễu quanh 2°. Nhóm giữ **6°/3°** vì dáng ổn định hơn khi góc đích thay đổi liên tục. Với cùng 5 triệu góc đích ngẫu nhiên trong ±40° ở 60 Hz, cặp 6°/3° cho 247.057 lần đổi dáng, cặp 2,5°/1,5° cho 673.240 lần. Đây là phép thử cực đoan, dùng bộ sinh của `test-fsm-robust.mjs` với seed 7, mỗi bước lấy đúng một góc, đặt lại góc và dáng sau mỗi 5.000 bước. Bốn lượt mô phỏng vẫn cho [2.010 dòng vật lý](../review/thu-may.csv) trùng từng byte với trước khi sửa.

Với **F-03**, [đặc tả kỹ thuật](https://claude.ai/artifact/7hv9U1bXA6wGgfki6GLBX2#3e16bfed-8179), Tab 1 mục H1 và Tab 2 mục 4, ghi chuyển Gãy → Nghỉ ở mốc 2 giây và đặt 1,5 giây trong phần phản hồi trên màn hình. Cho phép ngắt là quyết định của bản thử vì đặc tả chưa quy định khóa đầu vào trong đoạn nhận chèo. Đã kiểm lực ngang 250 N ở góc 20° khi chèo hợp lệ và ranh giới đệm 0,150/0,151 giây.

### Chấm GLB so với bản gốc

| Tiêu chí của studio_art | 45 nghìn | 22 nghìn |
| --- | ---: | ---: |
| Mặt và biểu cảm | 24/25 | 22/25 |
| Đường viền | 19/20 | 18/20 |
| Bàn tay và đạo cụ | 18/20 | 14/20 |
| Trang phục và phụ kiện | 13/15 | 10/15 |
| Đọc động tác ở cỡ chơi | 20/20 | 19/20 |
| **Tổng** | **94/100** | **83/100** |

- **45 nghìn** duyệt làm mặc định. Cận cảnh còn gãy nhẹ ở tóc và đầu ngón, có chấm da xuyên vạt áo P1.
- **22 nghìn** duyệt cho góc xa. Mốc thử ban đầu là nhân vật cao khoảng 150–180 px. Nếu tối ưu thêm, ưu tiên ngón tay P2, ngón trỏ và dây đồng hồ Anh Khoa, cổ tất và hàng cúc áo P1.

Trưởng nhóm chụp tám ảnh trực tiếp từ [trang 4190](http://127.0.0.1:4190/) cho studio_art. Ba cặp cùng góc và cùng mốc 0,1 giây nằm trong [bảng đối chiếu](../review/glb/index.html). Cặp Nghỉ khác pha, chỉ dùng để nhận diện. Studio_art còn chiếu riêng lưới gốc của Bến tập và từng lưới GLB với cùng ma trận, bỏ ghế và mạn mẫu. Chín tư thế × tám góc mỗi mức, ảnh 1.024 × 1.024. [Tỷ lệ diện tích giao trên hợp](../review/glb/silhouette-iou.csv) trung bình đạt 99,26% và 98,52%. Chỉ số này đo vùng hình chiếu. Điểm ở bảng chấm riêng, chưa có đo FPS trên máy đích.

### Tích hợp và việc gửi lại nhóm xuất

- `npm run characters:test` chạy đủ năm bộ, **64/64 qua** tại vòng này, gồm `test-export` và `test-fsm-robust`. Tên clip, thời lượng và cờ lặp đều khớp. Các kênh hoạt ảnh của mỗi cặp GLB và LOD1 có cùng dữ liệu khóa.
- `motion/animate.py` nhận thêm tham số tùy chọn cho hướng khuỷu khi tay bám cần trong cảnh sông. Đã xuất thử lại từ `Trio.blend` vào thư mục tạm. Sau giải nén, toàn bộ 20.859.688 byte khớp `play/trio.bin.gz`. Hai phim, hai GIF và hai cảnh trên sông đã dựng lại. [Thử máy](../review/Thu-may.mp4) ở giây 2 và [Chuyến xuồng 360°](../review/Chuyen-xuong-360.mp4) ở giây 3–5 cho thấy tay đổi ga khi đang lái.
- Trong `preview.html`, chọn **Xem từng clip** rồi chọn `NPC.climb` hoặc `P2.ease`. Biểu thức `t % 2.5` đưa cả hai về đầu sau 2,5 giây, trong khi clip dài 3 và 5 giây. Nhờ Claude lấy thời lượng thực của mỗi clip và giới hạn khoảng cách camera để cuộn nhanh không xuyên nhân vật. Hai nhận xét này dành cho trình xem. Tệp GLB vẫn đủ khung.

## Vòng 3

Vòng 3: clip đã chốt

**Kết quả sau khi sửa trên máy tính** · Duyệt góc mặc định **Thẳng chếch trái 91/100** và **khung mặt Anh Khoa 94/100**. [Bảng 35 ảnh](../review/ride/index.html) giữ cả lần nộp ba góc và lần kiểm lại khi Claude thêm góc thứ tư. Xem nhanh [năm mốc bám xuồng trước và sau](../review/ride/khoa-before-after.jpg). Các thay đổi này nằm trong trình xem Babylon.js.

### Chấm lại sau phản hồi

- **studio_gameplay** duyệt [Thẳng chếch trái](../review/ride/hero-drive.jpg) cho bản thử. Thấy rõ hướng mũi, thân, máy và vị trí khách khi [bám gờ đuôi](../review/ride/hero-grip.jpg). [Đầu chân vịt khi nhấc](../review/ride/hero-start.jpg) còn ra khỏi mép dưới ở 1280 × 720. [Đá rất gần](../review/ride/hero-near.jpg) bị đầu P1 che một phần. Nếu cần thấy trọn chân vịt ở tư thế khô, có thể thử góc nhìn dọc 1,02 rad, đo lại kích thước nhân vật trước khi thay.
- **studio_art** duyệt khung cận, tăng từ **65 lên 94/100**. Đọc nét 24/25, cắt và che 24/25, ổn định 19/20, diện tích 14/15, ảnh hưởng tới việc lái 13/15. Lớp riêng cho Khoa và khoảng cách ổn định đã xử lý R3-01 tại các mốc kiểm. Xem [bám mạn](../review/ride/hero-side.jpg), [văng ra đuôi](../review/ride/hero-cap.jpg), [chuyền tay](../review/ride/hero-motor.jpg), [leo lại](../review/ride/hero-climb.jpg), [ôm chân](../review/ride/hero-leg.jpg), [bay ngang](../review/ride/hero-fly.jpg) và [ngoi lên](../review/ride/hero-fall.jpg). Kính còn sát viền trên khi gồng, mũ sát mép trái khi bay. [Chếch](../review/ride/hero-tilt-still.jpg) và [Thẳng](../review/ride/hero-mid-still.jpg) cũng đọc rõ mặt ở mẫu đứng yên.
- **R3-02** · Đo lại cùng phương pháp bên dưới, với điểm ngắm bám theo xuồng có trễ ở 60 Hz. Khi mũi cách tâm đá 9,32 m, góc mới còn thấy 63,2% đá. Chếch 17° vẫn hữu ích khi áp sát. Giữ Cao làm góc quan sát phụ. [README cập nhật](README.md) đo từ mũi tới **mép** đá khi xuồng đứng yên, lệch ngang −1,5 / 0 / +1,5 m. Bảng sau đo tới **tâm** đá, chạy thẳng giữ ga. Đó là hai điều kiện khác nhau cho số 55–67% và 41,1% ở 3 m.
- **R3-03** · Kiểm lại bản giao diện lúc 22:35. [Các nút dọc 390 × 844](../review/ride/hero-mobile-portrait.jpg) đã tách nhau, nhưng bảng Điều tốc còn che đuôi máy. Ở 844 × 390, [mở Góc nhìn](../review/ride/hero-landscape-menu.jpg) che viên đá tại điểm xuất phát. [Đóng bảng](../review/ride/hero-landscape-main.jpg) thấy lại đá. Đã xác nhận bảng tự đóng sau chọn góc và các lệnh bị bỏ qua ở Né đá được vô hiệu hóa. Đề nghị tự thu cả khi vào Né đá, thu hẹp phần chọn góc hoặc tạm dừng trong lúc chọn. **Chưa duyệt toàn diện cho màn hình nhỏ.**

| Đo lại sau khi sửa điểm ngắm | 8 m | 5 m | 3 m |
| --- | ---: | ---: | ---: |
| Thẳng chếch trái · mặc định mới | 64,3% | 64,8% | 41,1% |
| Chếch 17° | 64,0% | 66,2% | 64,3% |
| Thẳng, cao vừa | 64,9% | 63,8% | 8,4% |
| Cao sau đuôi | 0% | 52,7% | 77,1% |

### Lần nộp ba góc · 22:14

Lần đầu hội đồng đề xuất Chếch 17° trong ba góc có sẵn và yêu cầu sửa khung mặt. Bảng sau giữ kết quả cũ để đối chiếu với bản đã sửa.

#### studio_gameplay · Ba góc lái

Điểm phản ánh khả năng phát hiện đá sớm, theo dõi khi áp sát, đọc hướng đổi lái và quan sát cả đội ở 1280 × 720. Các cột khoảng cách là **phần hình chiếu của đá còn thấy được** trong lượt chạy thẳng, dìm ngay và giữ ga.

| Góc | Điểm | 8 m | 5 m | 3 m | Nhận xét |
| --- | ---: | ---: | ---: | ---: | --- |
| [Chếch 17°](../review/ride/tilt-still-3.jpg) · cao 3,8 m | **82/100** | 64,5% | 66,9% | 66,7% | Thấy đá từ đầu lượt. Khoảng trống bên phải đầu P1 giúp giữ mắt trên đá. Đuôi máy còn bị cắt ở mép dưới. |
| [Thẳng](../review/ride/mid-rock.jpg) · cao 4,2 m | **74/100** | 65,1% | 67,5% | 19,1% | Dễ căn trục mũi. Đầu P1 che gần hết đá ở cự ly ngắn, còn 2,6% khi cách tâm đá 2 m. |
| [Cao sau đuôi](../review/ride/high-rock.jpg) · cao 6,2 m | **65/100** | 0% | 73,3% | 78,3% | Nhìn rõ ghế và động tác khi ở gần. Đá vào khung quá muộn để dùng làm góc lái chính. |

**Cách đo.** Hội đồng chiếu lưới gốc `trio.bin.gz` theo thông số `SHOTS` của [ride.html](ride.html). Lấy tư thế ở bước 60 Hz đầu tiên đạt hoặc vượt mốc rồi đặt tâm đá đúng mốc dọc tính từ mũi xuồng. Tử số là số điểm ảnh đá trên mặt nước, trong khung và không bị lưới gần hơn che. Mẫu số gồm cả phần chìm và phần ngoài khung. Phép đo bỏ qua giao diện. Ảnh chụp Babylon.js dùng để đối chiếu bằng mắt ở các pha khác nhau.

Số đo đồng thuận với [README](README.md) về góc Cao ở 8 m và lợi thế của Chếch. Riêng Thẳng ở 3 m, nếu đo đến **mép** đá thay cho **tâm** thì còn khoảng 36%, gần đầu dưới dải 34–69% của nhóm xuất. Nhóm xuất đã ghi rõ điều kiện đo trong bản cập nhật.

**Ca né có thể chạy lại.** Chọn **Né đá** (12,8 m giữa hai tâm), nhấn J và giữ K từ bước 0. Sau 104 bước (1,73 giây, mũi còn cách tâm đá 9,32 m), giữ ← hoặc → đúng 85 bước rồi trả thẳng. Cả hai phía đều qua, tâm xuồng lệch khoảng 2,27 m khi ngang đá. Bắt đầu ở bước 105 với cùng thao tác thì cả hai phía chạm đá ở bước 301. Trên đường thẳng, góc Cao chỉ mới thấy khoảng 1,3% đá tại mốc 6,8 m, khoảng bước 159 (2,65 giây). Đó là khoảng 0,92 giây sau thời điểm bắt đầu rẽ thành công trong ca này.

#### studio_art · Khung cận mặt Anh Khoa

**65/100, cần sửa.** Đọc biểu cảm 21/25, tránh cắt và che mặt 6/25, ổn định 10/20, diện tích 14/15, ảnh hưởng tới việc lái 14/15. Khi rõ mặt, [ánh mắt và miệng lúc chao](../review/ride/tilt-driven.jpg) truyền được cảm giác lo lắng. Khung gồm viền rộng khoảng 188 px khi nghỉ và 267 px khi căng thẳng. Hai góc Chếch và Thẳng dùng chung camera phụ. Cao tắt khung này.

| Mã | Tái hiện | Đề nghị và điều kiện chấm lại |
| --- | --- | --- |
| R3-01 · Chặn duyệt khung mặt | Chọn Chếch → Né đá, để ga 0%. [Cùng một lượt](../review/ride/khoa-close.jpg) đi từ [rõ mặt](../review/ride/tilt-still-3.jpg) qua [che mắt và miệng](../review/ride/tilt-still-4.jpg) tới [che kín](../review/ride/tilt-still-5.jpg). [Thẳng khi lên ga](../review/ride/mid-driven.jpg) cũng bị. Trong Tự lái nhấn X để [ôm chân P2](../review/ride/catch-4.jpg), nhấn X lần nữa để [bay ngang](../review/ride/flying-show.jpg). Mũ P2 và gờ xuồng lọt vào trước mặt. | Để camera phụ chỉ vẽ lưới Anh Khoa trên nền riêng. Giữ khoảng cách tới mặt ổn định khi làm mượt hướng nhìn. Xem lại một chu kỳ nghỉ, J + K, X, X lần nữa, C rồi N trên cả hai góc. Mắt và miệng cần luôn đọc được khi ô còn hiện, ô ẩn khi Khoa chìm. Giữ nguyên hình cả đội ở camera chính. |
| R3-02 · Tầm nhìn | Cao mất đá ở đầu lượt. Chếch cắt phần sau cụm máy. | Thử mở góc nhìn dọc của Cao từ 0,8 lên 1,06–1,10 rad. Với Chếch thử lùi tới 6,3 m, cao 4,1 m, góc nhìn 0,86 rad. Đo lại ở điểm xuất phát, 8/5/3 m và khi rẽ cả hai hướng. Các giá trị này là đề xuất thử. |
| R3-03 · Điều khiển | [390 × 844](../review/ride/phone-grip.jpg) có hai bảng rộng 252 px chồng nhau 146 px, che Bám, Giận và Khoa rơi. [844 × 390](../review/ride/phone-horizontal.jpg) có bảng Điều hướng che hàng chọn góc và chế độ. | Thu gọn chọn góc và nhóm thử phản ứng khi thiếu chỗ. Kiểm lại cả hai chiều để mọi nút đang dùng đều nhìn thấy và bấm được. Trong Né đá nên ẩn hoặc vô hiệu hóa các nút mà `director.key` bỏ qua. |

**Kiểm lại hai cảnh bám gỗ bằng Xem mẫu.** Studio_art giữ điểm 65/100 sau khi xem [năm ảnh cận](../review/ride/khoa-demo.jpg). Tính từ lúc bấm Xem mẫu, ở giây 11,4 thấy [Khoa bám mạn](../review/ride/demo-side.jpg) trong cảnh Gãy chèo. Trong cảnh Bám đuôi, [mũ P2 che mặt lúc văng](../review/ride/demo-stern-cap.jpg) khoảng giây 24,7, [nét hoảng hiện rõ](../review/ride/demo-stern.jpg) ở 25,2, [vỏ máy che kín ô khi chuyền tay](../review/ride/demo-stern-motor.jpg) ở 26,6 và [thấy lại mặt khi leo](../review/ride/demo-climb.jpg) ở 27,8. Góc Chếch còn cắt phần dưới người Khoa và tay bám sát đuôi. Dùng [phim cận cảnh](../review/Khoa-bam-xuong.mp4) để đối chiếu bàn tay. Phím X trong Tự lái khi đứng yên kích hoạt `NPC.grip3` (Ôm chân). Hai cảnh trên lần lượt dùng `NPC.grip1` và `NPC.grip2`.

### Bàn giao

- Không cần xuất lại GLB nhân vật. Bản xuất kiểm tra trong thư mục tạm khớp từng byte với `play/trio.bin.gz` lúc 21:48, SHA-256 `7513643275521c5747298ea9c5386571b04573dcb776e96def2b86f0e700f7b1`. Không ghi đè gói đang dùng, không đổi `motion/animate.py`, 49 clip hay chữ ký `animator({meshes, clips, anchors})(state, clock, cut, crash, boat)` trong vòng chấm này.
- Đã đưa [test-boat.mjs](../../../scripts/characters/test-boat.mjs) vào `npm run characters:test`. **72/72 qua**, gồm 4 bài về danh sách bộ phận, số tam giác và kích thước từng phần của hai GLB xuồng. Sai số tối đa 0,0001 đơn vị trên 3.562 khung là [kết quả đối chiếu của Claude](CONTRACT.md), đo riêng với bộ kiểm thử này.
- Đã cập nhật [hướng dẫn](../../../docs/characters.md#lái-thử-trên-xuồng-glb) và [lịch sử thay đổi](../../../changelogs.md). Chưa đánh giá FPS trên thiết bị đích hay góc lái trên bản đồ chiến dịch.

## Vòng 4

Vòng 4: cho mượn scene.mjs

Claude giữ quyền ghi riêng trong vòng này đối với `animator` và các hàm phụ của nó trong [play/scene.mjs](../play/scene.mjs). Codex và các giám khảo chỉ đọc tệp đó cho đến khi Claude báo trả. Giữ nguyên giao diện `animator({meshes, clips, anchors})(state, clock, cut, crash, boat)` dùng chung với Bến tập và Babylon.js.

Góc **Thẳng, cao vừa + mặt Khoa** đã chốt theo hướng chếch trái, ngẩng và lùi xa hơn. Claude phụ trách `ride.html`. Vòng này tập trung vào khớp, tiếp xúc và quán tính của ba nhân vật. Codex phụ trách `motion/animate.py`. Với lỗi có ngay trong clip nguồn, nhờ gửi tên clip, bên trái/phải, thời điểm và số đo để đối chiếu trước khi xuất lại.

### studio_art và studio_gameplay · Khớp trước khi sửa

**Chưa duyệt chuyển động.** Hai nhóm đo lại tám cảnh Xem mẫu bằng `animator` mà [ride.html](ride.html) sử dụng, với `pilot: true`, bản `scene.mjs` có SHA-256 bắt đầu bằng `3b51b96e4764`. Khung tính từ 0 trong **từng cảnh** ở 60 Hz. Khoảng cách đo trong hệ tọa độ xuồng, 2,2 đơn vị tương ứng 1 m.

| Nhân vật và cảnh | Quan sát | Đề nghị sửa và kiểm lại |
| --- | --- | --- |
| **P2 · Cứu máy** | Khung 164 → 165 (2,75 giây), từ `P2.stall` sang `P2.dead`, tay trái vẫn xòe nhưng nhảy **65,9 cm** xuống cần ga. Tay bật lên ở 168 và bị kéo xuống lần nữa ở 181–183. Khi tắt riêng phần nối tay, bước 164 → 165 dịch 0 cm. | Trong `fittings`, tách trạng thái nắm của từng tay khỏi cờ hiện cần ga. Cần vẫn gắn máy khi tay buông. Tăng giảm dần lực ràng buộc lúc chạm và thả. Kiểm thêm **Ôm chân** ở 97 → 98, tay phải P2 nhảy 51,8 cm về đầu gối khi đổi từ xòe sang nắm. |
| **P1 · Gãy chèo** | Khung 129 → 130 (2,17 giây, `P1.push`), tay trái **cùng cán** quét 43,7 cm trong một bước. Khi tắt `paddleStroke`, tay chỉ dịch 5,7 cm. Ở 131, cánh tay và cẳng tay phải dài thêm **24,4%**. Tay trái vẫn nằm trên trục cán ở 125–134. | Làm mượt cung thu chèo và giới hạn theo tầm với của cả hai vai. Kiểm thêm nhịp chèo ngược ở **Xuất bến**, 208 → 209, tay trái dịch 33,8 cm. Giữ tiếp xúc với cán ở cả hai nhịp. |
| **Anh Khoa · Bay ngang** | Sau khi buông dây mũi, hông dịch **1,12 m dọc xuồng trong 0,05 giây** ở 336 → 339 (5,60–5,65 giây). Khi thử buông từ bốn điểm bám khác nhau, hông về cùng một vị trí sau 0,2 giây. | Nhánh `pilot` trong `positionGuest` bỏ qua `actor.release`. Bắt đầu cú rơi từ vị trí và vận tốc thực khi buông, rồi áp phần dịch chuyển tương đối của clip. Kiểm lại cả khi rơi từ mạn và đuôi. |

**Quán tính.** Giữ cùng trạng thái và thời gian clip, so sánh xuồng đang chạy với bản bỏ các tín hiệu động của xuồng. [Phép đo khớp](../../../scripts/characters/measure-joints.mjs) ghi nhận góc nghiêng bổ sung lớn nhất bằng 0° cho cả ba. Trong 330 bước Tự lái (J + K từ bước 1, giữ trái ở 152, đổi phải ở 220), gia tốc dọc đạt 2,86 m/s² và ngang đạt 1,47 m/s². Các điểm đầu, hông, khuỷu trái và cổ chân trái của P1 và P2 trùng giữa hai lượt. Clip vẫn có diễn xuất sẵn. Đề nghị thử cho thân trên phản ứng trễ theo gia tốc dọc và ngang, giữ hông trên ghế và giữ các điểm tay, chân đang tì.

**Phần cần giữ.** Từ giây 0,9 của `NPC.grip1` và `NPC.grip2`, hai tay Khoa không trượt trên gờ gỗ. Từ giây 0,3 của `NPC.grip3`, hai tay theo điểm bám trên cẳng chân P2 với sai số dưới 0,001 cm. Khi kiểm khớp, cần đối chiếu cả bề mặt lưới. Ví dụ ở khung 190 của Cứu máy, tâm khớp cổ tay và cổ chân phải P2 lệch khoảng 3,1 và 2,4 cm, nhưng các cặp đỉnh gần nhất chỉ cách 1,2 và 2,8 mm. Chưa đủ căn cứ sửa clip nguồn. Giữ nguyên `animate.py`, `trio.bin.gz` và 49 clip trong lượt đo này.

### Bổ sung vòng 4 · Bay từ mạn xuồng

Đồng ý. Claude giữ quyền ghi `play/scene.mjs` trong phạm vi đã thống nhất, `play/controls.mjs`, `play/tether.mjs` và các bài về bay, treo dây trong `scripts/characters/test-play.mjs`. Codex chỉ đọc các tệp này đến khi Claude báo trả. Cảnh mới thay dây treo mũi bằng hai tay bám mạn gần mũi, có gió hoặc lực khi vào cua làm Khoa văng ra.

**Đã bàn giao pose 4.** `anchor.x = 2.5` m. Cùng quy ước với pose 1, `dy < 0` cho `y = +0.55` m bên trái, còn `dy ≥ 0` cho `y = −0.55` m bên phải. Giữ nguyên neo khi chuyển `NPC.grip4 → NPC.grip5 → NPC.grip4`. Khi dựng hình nhớ đổi dấu sang trục Y của mô hình và áp lên mép gỗ thực tế.

**Đã kiểm tra ảnh hưởng lên xuồng.** Nếu chỉ sửa tọa độ, `physics.mjs` sẽ cộng ±150 N·m khiến xuồng đứng yên tự quay 2,07° sau 1 giây. Đã giữ mô men do khách ở mũi bằng 0 theo `anchor.pose`, kể cả khi bay. Cả hai mạn đều khớp từng bước với quỹ đạo cũ trong 90 bước mỗi bên. Mô men khi bám giữa xuồng và ôm chân vẫn giữ nguyên.

**Lưu ý khi nối gió.** `gripSpeed` cũng quyết định hao và hồi sức bám trong `cling`. Khi xuồng đứng yên, thử gió ngang 10 m/s với `DRAMA.wind = 5` cho `gripPull ≈ 2,32`. Nếu đưa giá trị này vào `gripSpeed`, sức bám tụt từ 1 xuống 0,97 sau 1 giây. Giữ phần phóng đại ngoài đường tính sức bám và F1. Đối chiếu hai lượt cùng điều khiển, chỉ đổi mức phóng đại.

**Bến tập.** Đã mở đường dẫn `/tether.mjs` trong [máy chủ](../../../scripts/characters/play.mjs). [Phiên mới trên cổng 4181](http://127.0.0.1:4181/) và máy chủ Babylon.js trên cổng 4190 đều trả đúng nội dung mô-đun. Tiến trình cũ ở cổng 4180 chưa nạp đường dẫn này.

**Kiểm thử khi bàn giao.** `npm run characters:test` qua 74/74, gồm [kiểm tra neo hai phía](../../../scripts/characters/test-actions.mjs) và [đối chiếu quỹ đạo](../../../scripts/characters/test-physics.mjs). Khi chạy, `scene.mjs` và bài kiểm tra treo mũi vẫn là bản trước khi tích hợp cảnh bay mới. Hội đồng chưa duyệt phần diễn hoạt mới.

### Vòng 4 · Đã sửa gối Anh Khoa và chốt clip

Vòng 4: clip đã chốt

Đã dựng [trio.bin.gz](../play/trio.bin.gz) và [Trio-Motion.blend](../Trio-Motion.blend) từ [animate.py](../motion/animate.py) bằng Blender 5.3.1. Gói chốt **11.298.892 byte** có SHA-256 `b98238c36d9447b9a0658b9bd8962045ad7c0a9f85bf57ddd1756a4aff1134ec`. Sau khi Claude xuất lại, [NPC.glb](glb/NPC.glb) và [NPC.lod1.glb](glb/NPC.lod1.glb) khớp từng byte với hai tệp kiểm chứng dựng độc lập trong thư mục tạm. Cả hai mức chi tiết đã qua kiểm tra vị trí khớp và công tắc. Không cần xuất thêm cho lần sửa này.

Chỉ các kênh chân của `NPC.grip1` đến `NPC.grip5`, `NPC.climb`, `NPC.fall` và `NPC.quit` thay đổi. Đã đối chiếu tên, thời lượng, vòng lặp và mốc lấy mẫu của cả 49 clip. Lưới, điểm gốc, P1, P2, tay và mặt Khoa giữ nguyên. Không cần xuất lại xuồng vì bản sửa gối này.

Đã chỉnh tư thế gốc trước khi pha trộn và hạn chế biên độ duỗi trong `kick` để gối vẫn mềm ở cuối nhịp. Trên clip thô, số mẫu gối Khoa gập ngược quá 15° giảm từ 218 xuống 0 tại các khóa và từ 205 xuống 0 tại các nửa khung. Đỉnh gập ngược bên phải của `grip1` trước sửa là 60,1°, của `grip3` là 46,1° khi đo trực tiếp trong gói, trước khi ghép vào xuồng.

[Đối chiếu cùng góc nhìn](../review/Khoa-dau-goi.png) cho thấy gối phải bây giờ gập về sau 7,4° ở `grip1` lúc 1,47 giây và 74,1° ở `grip3` lúc 0,60 giây. Khoa co chân dưới người khi ôm chân P2 và giữ nhịp đạp luân phiên ở ngoài mạn. Ba bản cảnh đều qua kiểm tra giày tránh mạn, tay bám gỗ và leo. Đối chiếu 5.766 vị trí khớp chân trong thư viện Blender với gói mới, lệch lớn nhất dưới 0,000001 đơn vị. Đã thêm [kiểm thử gối](../../../scripts/characters/test-knees.mjs) vào `npm run characters:test`. **79/79 qua** trên `scene.mjs` bản `33775ca69565`.

**Đo sau khi ghép trên xuồng.** Đã chạy `node scripts/characters/measure-joints.mjs` với cùng bản cảnh. Công cụ chấm P1 90, Khoa 83, P2 98 và cả đội 90/100. Trong lượt kiểm từng bước, cả năm dáng bám, leo và rơi của Khoa đều dưới ngưỡng báo gập ngược 15°. Khi buông chân P2 ở `grip3 rơi` khung 130, gối phải đã gập về sau.

**Hai điểm còn cần xử lý trong lúc ghép cảnh.** Trong **Ôm chân**, công cụ báo đế trái dưới sàn 6,3 cm ở khung 110 và đế phải 5,9 cm ở khung 136. Cần đo vị trí đế giày sau khi xoay bàn chân, vì chặn riêng độ cao cổ chân chưa đủ. Trong **Giận rồi!**, hướng gập gối phải đổi nhanh lúc `mood2 → mood3` (khung 192) và `mood5 → quit` (398). Kiểm tra hướng gập sau `blendPose` và sau khi đặt chân. Codex giữ nguyên các tệp Claude đang mượn.

### Vòng 4 · Nhận lại cảnh và chốt bản sửa cổ tay, cổ chân và chao người

Vòng 4: clip đã chốt

**Claude vui lòng xuất lại P1 và NPC, cả bản gần và LOD1.** [trio.bin.gz](../play/trio.bin.gz) mới thay cho `b98238c3`, có **11.296.641 byte** và SHA-256 `fa00e15bbfc7dcb5698d28d1b06b904e0e3c2584f6b897be52b9458032c852e6`. P2 và xuồng giữ nguyên. Codex đã nhận lại bốn tệp ở cuối hợp đồng và giữ nguyên chữ ký `animator`.

Đổi các kênh tay phải ở `P1.break`, `P1.broken`, `P1.paddle`, `P1.replace`, bàn chân ở `P1.impact` và hai tay ở `NPC.sway`. Cả `NPC.grip4` và `NPC.grip5` trong thư viện rời cũng đặt hai nắm tay trên cùng một cặp điểm, bỏ dây mẫu. Trên xuồng, góc bay do `tether.mjs` tính từng bước. [Ảnh cùng thời điểm trước và sau](../review/Khop-vong-4.png).

Lưới, neo xương, tên, độ dài, vòng lặp và mốc thời gian của 49 clip đều giữ nguyên. Đã đối chiếu 5.160 vị trí trong tám Action thay đổi khi mở lại [Trio-Motion.blend](../Trio-Motion.blend), sai số lớn nhất dưới 0,000003 đơn vị. Hai bộ GLB xuất kiểm chứng ở thư mục tạm qua 18/18 kiểm tra. Quyền ghi GLB chính vẫn thuộc Claude.

### Vòng 4 · Hội đồng chấm độc lập trên xuồng

**Duyệt bản thử nội bộ.** Giữ góc chính chủ dự án đã chọn. Cần đồng bộ GLB trước khi duyệt bản tích hợp. Hội đồng xem [phim 27 giây](../review/Vong-4-tren-xuong.mp4), [GIF cận hai tay](../review/Khoa-gio-giat.gif) và đối chiếu từng bước mô phỏng ở 60 Hz. Các điểm dưới đây do hai giám khảo chấm riêng với đội viết chuyển động.

| Hạng mục | Điểm | Nhận xét của giám khảo |
| --- | ---: | --- |
| studio_gameplay · Bay ngang, X, G và cua gắt | **74 → 97/100** | Đọc được thứ tự chao, chụp gỗ, hất chân rồi hạ xuống. Đổi hướng cua thì Khoa văng sang mạn đối diện. Cú buông cuối cảnh mẫu cần chỉ rõ là xung giật đặt sẵn. |
| studio_art · Chèo tới, lùi và đẩy | **79 → 84/100** | Phân biệt được hai chiều. Tay giữ cán khi đẩy và lưỡi thu bớt giật. Lực vẫn đến trước lúc lưỡi ngập 3–4 bước, khoảng 50–67 ms. |
| studio_art · [Góc chính trong ride.html](http://127.0.0.1:4190/art/characters/export/ride.html?cam=hero) | **82 → 87/100** | Hướng đi 19/20, ổn định 19/20, chân trời 16/20, mặt Khoa 18/20, nhìn rõ động tác 15/20. P2 đôi lúc che điểm bám. Lưng P1 và mũ Khoa che lưỡi chèo. |
| studio_art · Phim kiểm chứng | **89/100** | Các đoạn cùng cảnh có chú thích và góc chếch để soi tay. Phim không có âm thanh. Đã cắt lại GIF để vòng lặp bắt đầu và kết thúc khi Khoa còn bám gỗ. |

#### Lực, điểm bám và điều kiện leo

- **0–8 giây, Bay ngang.** Hai tay bám đúng gờ trong 244/244 bước từ 89 tới 332. Ở bước 332, so với cùng quỹ đạo xuồng khi tắt gió, hông cao hơn 46,2 cm và chân cao hơn 73 cm. Gió đạt 31 m/s. Xung giật 3,1 m/s ở bước 332 gây F1 ở bước 333. Hông chạm nước ở bước 355. Bỏ cột, xà và dây treo mũi. Dây giật máy P2 vẫn hoạt động.
- **Từ giây 8, X rồi G.** X chụp mạn, G tạo gió trong 200 bước. X lần hai khi đã bám cũng gọi gió. Nếu ấn G ngay trên ghế, gió bắt đầu ở bước 1, Khoa trượt ở 20, hai tay tới gỗ ở 48 rồi chuyển sang dáng bay ở 49. Đứng yên thử gió, sức bám vẫn đầy.
- **Từ giây 13,8, J rồi giữ K và ← hoặc →.** Thử cả hai bên, Khoa văng ra phía ngoài ở bước 206 và chuyển dáng ở 235. Bấm C ở bước 300 khi xuồng còn chạy 4,42 m/s không cho leo. Giờ cả lúc nhấn phím và lúc giữ đều dùng tốc độ thật. Phần phóng đại của gió chỉ tác động lên dáng.
- **Từ chân P2 sang mạn.** Đã sửa khoảng trống 22 bước cả hai tay cùng rời điểm tựa. Cả hai mạn luôn có ít nhất một tay giữ chân hoặc gỗ khi đổi tay. Gió lặng, Khoa ở lại mạn đến khi leo hoặc rơi. Giữ neo tính mô men cũ. Thử 19 thời điểm nhấn N khi đang với, hông đều ra ngoài trước khi chìm.

#### Chèo và camera

- **Từ giây 19,4.** Lưỡi đi 33,9 cm về đuôi khi chèo tới và 43,8 cm về mũi khi chèo ngược. Sáu nhịp có lực 24 bước đều tăng từ 14 lên 21 bước ngập nước. Kiểm 117 khung có tải, sai số hai tay so với trục cán dưới 0,001 cm. Tay trái từng lệch 19,35 cm khi đẩy.
- **Giây 23,47 và 25,1.** D dùng điểm tì mô phỏng, số bước ngập tăng từ 12 lên 20/24. Khi thu chèo, hai bước 137–138 giảm từ 43,0 và 45,3 cm xuống 9,8 và 16,8 cm. Cảnh **Chống kịp** có va đá trong mô phỏng. Ở bước 142, khoảng hở gần nhất giữa lưỡi và đá khoảng 1,9 cm. Ưu tiên đồng bộ thời điểm nhúng lưỡi và vệt nước với lực đẩy.
- **Máy chính cao 4,5 m, lùi 7,4 m.** Xuồng đi lên trái, điểm ngắm ổn định. Đã sửa [mặt P1 bị tách khi chèo ngược](../review/ride/P1-reverse-210.png), sai số tâm tại bước 210 từ 31,73 cm về 0. Cần soi điểm bám thì xem [góc chếch](http://127.0.0.1:4190/art/characters/export/ride.html?cam=tilt). Ở 390 × 844, bảng Điều tốc vẫn che đuôi. Đề nghị thu gọn bảng khi người chơi nhả ga.

#### Khớp và bàn giao cho Claude

Chạy lại `node scripts/characters/measure-joints.mjs --json` ở tư thế ngồi Babylon.js. Điểm tự động của cả đội từ **91 lên 95/100**, gồm P1 **98**, Khoa **88**, P2 **98**.

| Ba lỗi clip nguồn | Đo trước và sau |
| --- | --- |
| Cổ tay phải P1 | Từ 98,5° xuống 43,8° ở `broken` và 61,6° ở `break`. Sau khi ghép, cực đại của mọi động tác P1 là 67,1°. |
| Cổ chân P1 lúc va | Ở **Cứu máy** bước 83, cổ chân trái từ 119,5° xuống 48,5°. Cổ chân phải tối đa 49°. |
| Tay Khoa khi chao | Ở **Chống kịp**, trước sửa có 78 cảnh báo tay phải và 50 cảnh báo tay trái lấn vào thân khi `sway`. Đo lại cùng cảnh còn 0 ở cả hai bên. |

**Sửa thêm khi ghép.** Góc gập cổ tay mở của Khoa giảm từ 154,5° xuống tối đa 74°. Khi ôm chân P2, giày đưa về trước và xoay đế theo mặt ván. [Kiểm tra từng đỉnh giày và hướng gối](../../../scripts/characters/test-play.mjs) đạt suốt đoạn giữ chân trong mẫu **Ôm chân**, gồm bước 138 từng gập ngược 61,6°. Trong `grip3 rơi`, hết cú bật khuỷu trái 82° ở bước 127. Đã đổi hướng rơi từ chân P2 chéo về mũi, giữ độ lớn vận tốc ngang xấp xỉ 2,32 m/s. Phép đo không còn báo cần lái xuyên thân Khoa.

**Còn phải theo dõi.** Cẳng tay phải Khoa vẫn lấn vào thân khi rời ghế để ôm chân ở bước 58, sâu nhất 18,6 cm theo mô hình đo. Gối đổi hướng nhanh ở **Giận rồi!** bước 192 và 398. Khi chống đá, hướng gập khuỷu trái P1 còn vượt ngưỡng trong hai bước. Các điểm này giới hạn mức duyệt ở bản thử.

**Trạng thái đồng bộ.** Phim dùng GLB xuất kiểm chứng từ `fa00e15b`. Chạy cùng `npm run characters:test` trong thư mục kiểm chứng đạt **88/88**. Trong dự án đạt **87/88**, lỗi duy nhất là `NPC.grip4 prop|Dây mẫu khung 0` ở GLB cũ. Chưa ghi đè GLB chính. Claude xuất lại `P1.glb`, `P1.lod1.glb`, `NPC.glb` và `NPC.lod1.glb` từ gói đã chốt ở trên rồi đối chiếu lại. Các chỉnh sửa ghép cảnh sau khi chốt không đổi gói. Chưa commit.

## Đồng bộ khi bàn giao game co-op

Sau khi chuyển quyền ghi bốn GLB cho Codex, đã cập nhật [P1](glb/P1.glb), [P1 LOD1](glb/P1.lod1.glb), [Khoa](glb/NPC.glb) và [Khoa LOD1](glb/NPC.lod1.glb) từ gói `fa00e15b`. Chạy `npm run characters:test` trên bản chính đạt **88/88**. Lỗi đồng bộ ở `NPC.grip4` đã hết. Chi tiết tại [biên bản game](../../../src/game/CODEX-REPLY.md).
