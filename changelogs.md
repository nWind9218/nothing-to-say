# Lịch sử phát triển Nothing to Say

## Chưa phát hành

- **Điều tốc không còn lái**, theo quyết định của chủ dự án ngày 2026-12-25. Người ngồi đuôi chỉ hạ hoặc nhấc chân vịt, giữ ga và giật dây khi máy chết. Chân vịt luôn đẩy thẳng theo thân xuồng, chỉ Điều hướng đổi được hướng. Lực chèo giữ nguyên. Sửa bài tập, lời nhắc, thẻ thua, Cách chơi và câu H04 theo luật mới, ẩn mũi tên hướng và chữ “thẳng” của ghế đuôi. Ngừng dùng phần quyền lái P2 của đặc tả v0.5, kế nhiệm là [bản chơi](docs/game.md).
- Bạn Máy lái chỉ bằng chèo. Khi cầm cả hai ghế và đi đường vòng, về bến 55/60 lượt đầu trên sáu màn, luật cũ 60/60. Bộ lái qua thẳng cửa đá chưa chỉnh lại, hiện 0/12. Sửa bài kiểm theo luật mới, 20 ca P1 buông chèo để `todo` chờ quyết định. Xem [số đo](docs/game.md#khả-năng-về-bến-khi-chỉ-p1-lái-đo-ngày-2026-12-25).

- Chia Vo-xuong.zip thành bốn phần trong Git thường. npm ci tự ghép và kiểm tra SHA-256 trên máy cộng tác viên.

- Tập hợp nguồn Blender, GLB, phim và GIF trong [thư mục nhân vật](art/characters/README.md). Git lưu trực tiếp đủ 69 tệp của gói Vo-xuong trong review/ để cộng tác viên dùng ngay. Thêm [hướng dẫn mở game, chơi cùng bạn và tính sao](docs/huong-dan-choi.md).

- **Cân bằng hai vai.** Mỗi nhịp chèo thẳng đẩy 230 N thay cho 0. Lực ngang tối đa tăng từ 250 lên 560 N, đạt ở 45° thay cho 20°. Tay đòn chèo giảm từ 2,2 còn 1,75 m để hạn chế quay quá tay. Lực hãm tăng từ 200 lên 330 N. Giữ lực đẩy vào điểm tựa 900 N. Tay và mái chèo theo góc mới.
- Chân vịt nhúng giúp lái khi còn trớn. Trước đây chỉ có lực từ ga, nay áp lực nước có thể bù tới 520 N trước khi chiếu góc. Giữ lực đẩy máy tối đa 2.500 N.
- Bạn Máy cầm máy chỉ tính nốt nhịp chèo đang dở khi người chơi buông tay. Máy bù đà xoay để đưa xuồng về hướng sông. Tốc độ tập mục tiêu giảm từ 3,7 xuống 2,4 m/s.
- Khi người cầm máy trả lái về trong ±10° mà mũi còn lệch hơn 25° và quay về quá chậm, Bạn Máy cầm chèo quạt sửa ở từng nhịp. Bài kiểm đếm từng nhịp thực sự và thử trả lái ở cả hai phía, kể cả khi tay lái còn lệch 5–8°.
- Khi người chơi cầm chèo trong chiến dịch, Bạn Máy tự chỉnh tối đa 20° thay cho 40°. Máy vẫn bẻ hết khi sắp va hoặc mắc cạn và ở Bến tập. Thêm `npm run game:test:balance` để kiểm thao tác buông chèo, trả lái và việc máy tự lái hết màn khi thiếu người chèo.
- Bổ sung 12 ca N4 cho `game:test:balance` trên sáu màn và hai seed. Giữ lệnh chèo và ga, khóa riêng góc lái P2 ở 0° để phát hiện trường hợp tay lái thừa. Bài kiểm yêu cầu mã thua rõ ràng, loại cả lượt kẹt đến hết thời gian mô phỏng.
- Phòng mới mở ở Bến tập thay cho màn 1. Thêm bãi tập đẩy, phanh vào trạm, đổi cua R70 thành R30 và thêm hai lối phao. HUD tách chèo tới, trái, phải và hãm, báo tốc độ theo bờ. Đăng ký [brief cân bằng](src/game/BALANCE-BRIEF.md) và [hướng dẫn chơi](docs/huong-dan-choi.md).
- Thêm bài kiểm Bến tập từ lúc rời bến đến khi về đích. Người chèo giả lập đẩy khỏi cát, hãm trong trạm, dừng tay 20 giây để đọc hướng dẫn rồi chèo tiếp qua cua trái với Bạn Máy.
- Màn 1 rộng 17 m thay cho 15 m ở chặng đầu, cua thường từ R90 thay vì mở đầu R25,5. Dòng ngang còn 25%. Xoáy 361 m giảm hút từ 1,12 xuống 0,56 m/s, giảm tốc độ xoay từ 4,2 xuống 3,15 m/s. Thay hai cửa gắt 194 và 528 m bằng phao mềm, giữ cửa 941 m.
- Sau trạm màn 1, nới hai cua R37,8 và R31,05 lên R50. Các dòng ngang bắt đầu từ mét 765 đến trước mét 865 còn 50% lực ban đầu, từ mét 865 đến trước mét 915 còn 75%. Từ mét 915 giữ nguyên lực. Thêm kiểm tra hai mức này vào `map:validate`. Giữ dữ liệu màn 2–6, vị trí trạm, luật thua và leo lại.
- Ngừng dùng riêng thông số lực chèo và lái cũ của v0.5 cùng cấu hình cũ của chặng đầu màn 1. Nguồn kế nhiệm trong [danh mục](docs/README.md) gồm [bản chơi](docs/game.md), [nhân vật](docs/characters.md) và [thông số Map](docs/map/mechanics-and-parameters.md).

- **Dựng cảnh Rạch dừa Bến Tre cho cả 6 màn** trong bản chơi web bằng [`web/journey.mjs`](web/journey.mjs): bờ, nước, cây, bến, cầu, trạm nghỉ và 20 vật cản lấy từ [gói khung cảnh](src/environment/README.md), dựng dần theo đoạn 40 m. Cảnh đọc cùng dữ liệu sông với vật lý nên vật nhìn thấy đứng đúng chỗ va chạm. Bỏ cảnh tự vẽ cũ và 15 đạo cụ `art/props` khỏi bản chơi.
- Gói khung cảnh nhận thêm chế độ nhúng `bare` và `mirrored`. Vịt, trâu và xoáy nhận trạng thái từ vật lý. Map dựng được với tuyến sông và seed bất kỳ.
- Phòng báo trước màn và seed của lượt kế để máy khách dựng cảnh trong lúc chờ. Seed vẫn đổi sau mỗi lần thua.
- Đưa dòng nước Map v0.10 vào bản chơi. Thân xuồng lấy dòng trung bình ở năm mặt cắt như [mô phỏng vật lý](docs/physics/boat-physics-evidence.md). Lực theo độ dốc dòng chỉ còn tính trong vòng 10 m quanh xoáy. Ghềnh −5,04 m/s qua được khi ga từ 90%, không qua được ở 60%.
- Sửa phòng chơi: vào lại sau khi rớt mạng không còn tự buông neo, không đếm ngược khi thiếu người, mỗi người chỉ giữ một lựa chọn bỏ phiếu, có nút Rời phòng khi chờ một mình, bỏ qua gói sai kiểu và lời sẵn sàng cho màn hoặc vai cũ. Ghế vắng không tích lệnh. Các nút bị khóa trong lúc mất kết nối. Thêm tám bài kiểm.
- Sửa rò bộ nhớ đồ họa khoảng 100 MB mỗi phút: báo đầu và cuối khung cho Babylon.js. Sảnh dựng sẵn trọn màn trên máy từ 8 GB RAM để bớt khựng khi chạy.
- Khoa báo trước chiều cua sau hai xoáy ở màn 5 và màn 6.
- Lúc bắt đầu, mỗi vai được nhắc động tác đầu tiên của mình. Thẻ thua không còn che xuồng gãy, viền chân dung khớp khung hình, đồng hồ làm tròn giống thẻ kết quả.
- Bạn Máy dự báo lực trên thân theo Map v0.10, làm mát máy trước ghềnh và giữ lái trong dòng xiên. Hiệu chỉnh đầu vào chín ca kiểm tra, giữ nguyên ngưỡng luật và giới hạn bước. Ghi số đo bốn cua sau xoáy và hai điểm dòng chồng tại [biên bản nghiệm thu](src/game/CODEX-REPLY.md).
- Hiển thị thời gian về bến, giờ hẹn và phần cộng khi tính sao theo phút và giây tiếng Việt. Thêm kiểm thử làm tròn qua mốc phút và cấp seed dự phòng cho bài kiểm phòng khi dựng trước màn kế tiếp. Bổ sung kết quả nghiệm thu hai ghế, thời điểm tái neo và số đo kẹt ghềnh trong [biên bản nghiệm thu](src/game/CODEX-REPLY.md).
- Thêm tài liệu trạng thái [đã có và chưa có](docs/STATUS.md), hướng dẫn dùng [vật lý xuồng](src/physics/README.md) và lệnh `physics:flow` kiểm tra dòng chảy trên đủ 12 km. Giao diện 3D cho cả 12 km chưa làm, hiện chỉ có template 742 m của màn 3.
- **Map v0.10 · tăng 40% mọi dòng nước** theo chỉ đạo của chủ dự án để tăng cảm giác mất lái, áp dụng cho cả 6 màn: dòng nền `0,5 → 0,7`, ghềnh `−3,6 → −5,04`, luồng xuôi `+3 → +4,2`, ngược dòng và dòng xiên `1,2 → 1,68`, dòng cua `1,15–1,45 → 1,61–2,03`, ống xả `1,5 → 2,1`, cửa gắt `1 → 1,4`, xoáy hút `0,8 → 1,12` và xoáy `3 → 4,2` m/s. Bỏ giới hạn đổi dòng `0,5 m/s` mỗi `10 m` và trần dòng cua `1,45 m/s` trong bộ kiểm định. Bề rộng sông và vị trí vật cản không đổi. Chỉnh mức tăng bằng `FLOW_SCALE` trong `scripts/map/build-levels.mjs`.
- Mô phỏng vật lý đọc dòng nền, cửa gắt và xoáy từ dữ liệu map. Kịch bản kiểm chứng cập nhật theo v0.10.
- Thêm gói khung cảnh **Rạch dừa Bến Tre v1.0.0** ([`src/environment/`](src/environment/README.md)) theo mẫu chủ dự án chốt ngày 2026-12-24: 1 map màn 3 chia ba chặng (s = 620–1.362 m), 20 vật cản, `manifest.json`, API `NTS.createEnvironment`, trang chạy thử và 39 file `.glb`. Gói chỉ có phần nhìn, chưa có va chạm và vật lý.
- Thêm lệnh `env:check`, `env:check:browser`, `env:export` trong `scripts/environment/`.
- Thêm mô phỏng vật lý xuồng ([`src/physics/`](src/physics/boat-physics.js)), 20 kịch bản tương tác với vật cản, dòng nước, thời tiết và công cụ quay video kiểm chứng. Kết quả hiện hành xem [báo cáo](docs/physics/boat-physics-evidence.md). Đây là bản kiểm chứng, chưa nối vào điều khiển của người chơi.
- Đàn vịt trong gói khung cảnh nhận điều khiển từ game qua `root.metadata.drive`.
- Khung cảnh và vật cản được chọn từ 10 map mẫu và 100 mẫu vật cản. Các mẫu không chọn và video kiểm chứng không nằm trong kho mã.
- Đăng ký gói khung cảnh làm nguồn `active` trong [danh mục tài liệu](docs/README.md).
- Thêm [bản chơi hai người trên trình duyệt](docs/game.md): tạo phòng, link mời, chọn và đổi vai, bến tập và sáu màn, tạm dừng, vào lại sau khi rớt mạng, xem lại lúc thua, thẻ nguyên nhân, chấm sao. Tập một mình với Bạn Máy chạy ngay trong trang. Chạy bằng `npm run play`.
- Thêm mô phỏng chung cho sông, xuồng, hai vai và Khoa ở `src/game/`, giao thức ở `src/net/`, máy chủ phòng ở `src/server/` và máy khách Babylon.js ở `web/`. Máy chủ giữ toàn bộ vật lý.
- Bạn Máy thắng cả sáu màn với dòng v0.10. Đi cửa gắt chính lấy được ba sao ở mọi màn, nên ba sao làm được với luật hiện tại. Tỉ lệ từng lượt ở [số đo](docs/game.md#số-đo-ngày-2026-12-24).
- Đồng hồ giờ hẹn dừng khi xuồng đã đỗ ở bến đến (B-79).
- Thêm âm thanh A01–A35 tổng hợp bằng Web Audio, gồm nhạc ba lớp, giọng Khoa theo dấu thanh, âm vật cản và cảnh báo máy tám nhịp.
- Thêm 49 câu của Khoa theo Tab 4, sáu câu hài về phối hợp, lời giới thiệu sáu màn, T01–T40 và 28 tiêu đề thua. Mỗi câu hài phát tối đa một lần trong một đoạn sông.
- Thêm 15 đạo cụ GLB màu đỉnh, mã dựng bằng Python, bảng mẫu Blender và hướng dẫn tích hợp Babylon.js. Vịt và trâu có nút xoay riêng.
- Đồng bộ bốn GLB Điều hướng và Anh Khoa với gói chuyển động `fa00e15b` ở cả hai mức chi tiết.
- Thêm bài kiểm phòng, bài kiểm độc lập về luật, vật lý, thoại, âm thanh, văn bản, đạo cụ và một chuyến đầy đủ qua giao thức. Thêm bài kiểm máy chủ trước gói bẩn, vào ra liên tục và nguồn lạ. Thêm công cụ đo tải máy chủ.
- Vòng 4 đưa [Bay ngang](docs/characters.md#bám-gần-mũi-và-bay-ngang) vào Bến tập và Babylon.js. Bấm **X** để Khoa bám mạn, **G** để gọi gió. Cua gắt liên tục có thể làm Khoa văng về phía ngoài. Thân đu quanh hai tay theo gió, quán tính, trọng lực và nước. Bỏ cột, xà và dây treo ở mũi trong cảnh chạy thử. Dây giật máy P2 giữ nguyên. Phim 360° trước vòng 4 vẫn lưu cảnh cũ để đối chiếu.
- Dùng tốc độ thật khi gọi trạm và tính sức bám. Tách gió thử khỏi hao sức và F1. Khoa chuyền từng tay từ chân P2 sang gỗ, co chân vượt gờ và tiếp tục bám khi gió lặng. Khi ôm chân P2, gối gập về sau và đế giày xoay theo mặt ván. Khi tuột tay, khuỷu xoay theo cung và Khoa rơi chéo về mũi để tránh cần lái. Sửa quỹ đạo khi bấm **N** lúc đang với. Giữ neo vật lý của xuồng.
- Sửa cổ tay phải P1 khi gãy và thay chèo, cổ chân khi va cùng hai tay Khoa trong `sway`. Dựng lại [thư viện Blender](art/characters/Trio-Motion.blend) và [49 clip](art/characters/play/trio.bin.gz), gồm hai dáng bám gần mũi và bay bằng hai tay. Cần đồng bộ GLB của P1 và Khoa ở cả hai mức chi tiết.
- P1 chèo tới, ngược và đẩy cùng bên mạn. Đặt lại hai nắm tay dọc cán, tăng thời gian lưỡi ngập trong nhịp lực, giảm tốc độ thu chèo sau khi đẩy và giữ nét mặt đi cùng đầu khi chèo ngược. Thêm [kiểm thử mái chèo](scripts/characters/test-paddle.mjs) và mở rộng [kiểm thử chuyển trạng thái](scripts/characters/test-play.mjs).
- Ghi [phim lái thử vòng 4](art/characters/review/Vong-4-tren-xuong.mp4), [GIF gió giật](art/characters/review/Khoa-gio-giat.gif), [ảnh đối chiếu khớp](art/characters/review/Khop-vong-4.png) và [ảnh kiểm mặt P1](art/characters/review/ride/P1-reverse-210.png). Cập nhật [hướng dẫn](docs/characters.md#vòng-4-trên-xuồng) và [nhận xét của hội đồng](art/characters/export/CODEX-REPLY.md#vòng-4).
- Sửa [gối Anh Khoa](docs/characters.md#gối-anh-khoa) ở tám clip bám, leo, rơi và bỏ chuyến. Chỉnh hướng đạp để giày tránh mạn và co chân khi níu P2. Dựng lại `Trio-Motion.blend` và `trio.bin.gz`, giữ nguyên tên và thời lượng 49 clip. Thêm [ảnh đối chiếu](art/characters/review/Khoa-dau-goi.png) và [kiểm thử hướng gập](scripts/characters/test-knees.mjs) ở khung gốc lẫn nửa khung.
- [Anh Khoa bám gần mũi](docs/characters.md#bám-gần-mũi-và-bay-ngang) theo đúng bên mạn ở pose 4 và giữ bên khi bay rồi hạ xuống. Giữ mô men ở mũi như trước để xuồng không tự quay. Thêm kiểm thử hai phía, đối chiếu quỹ đạo qua 90 bước mỗi bên và cho phép Bến tập nạp `tether.mjs`. Phim 360° hiện có ghi lại cảnh trước vòng 4.
- Thêm [trang lái thử Babylon.js](docs/characters.md#lái-thử-trên-xuồng-glb) của Claude với hai GLB xuồng, cụm máy, chân vịt và đá. Ba nhân vật dùng chung bộ đặt ghế, nối tay và mô phỏng với Bến tập. Đưa [bốn bài kiểm tra GLB xuồng](scripts/characters/test-boat.mjs) vào `npm run characters:test`. Lưu [kết quả chấm ba góc vòng 3](art/characters/export/CODEX-REPLY.md#vòng-3) và [ảnh trước và sau khi sửa](art/characters/review/ride/index.html).
- Trang lái thử bổ sung góc mặc định Thẳng chếch trái, làm mượt điểm ngắm, tách lớp hiển thị của Anh Khoa và thu gọn bảng điều khiển trên màn hình nhỏ. Hội đồng duyệt góc mới 91/100 và khung cận 94/100 trên máy tính. Trên màn hình nhỏ, bảng chọn góc còn che đá khi mở ngang và bảng Điều tốc che đuôi khi đặt dọc.
- Sửa **Bám mạn** và **Bám đuôi** của Anh Khoa trong [Bến tập](docs/characters.md#anh-khoa-bám-xuồng), [cảnh chính diện](art/characters/Trio-Motion.blend) và [cảnh sông](art/characters/River-360.blend). Bỏ thanh nắm mẫu và hai trụ nối, đặt hai tay trực tiếp lên gờ gỗ. Khoa chuyền tay từ đuôi, vòng qua người lái và co chân trước khi qua mạn. Ở mốc trước vòng 4, cảnh riêng ở mũi vẫn dùng dây treo.
- Cập nhật dữ liệu 3D, góc cận cảnh, điểm tựa cần lái trong bản chính diện, tiếng nước và tiếng chụp gỗ. Dựng lại [Chuyến xuồng 360°](art/characters/review/Chuyen-xuong-360.mp4), thêm [phim 12 giây](art/characters/review/Khoa-bam-xuong.mp4), [GIF hai động tác](art/characters/review/Khoa-bam-xuong.gif) và [lệnh dựng](art/characters/motion/grips.py). Bổ sung kiểm tra tiếp xúc tay, khoảng hở của giày, hai phía xuồng và trường hợp rời trạm giữa nhịp.
- Bổ sung [sáu GLB cho Babylon.js](art/characters/export/README.md) do Claude xuất với 20 xương mỗi vai và 49 clip ở mỗi mức chi tiết. Cả ba nhân vật có 134.763 tam giác ở bản gần và 65.886 ở bản xa. Ghi [cách dùng và phạm vi tích hợp](docs/characters.md#nhân-vật-glb-cho-babylonjs), [ảnh đối chiếu](art/characters/review/glb/index.html), 144 phép đo đường bao và [kết quả chấm](art/characters/export/CODEX-REPLY.md). Thêm `test-export.mjs` và `test-fsm-robust.mjs` vào `npm run characters:test`.
- Sửa F-01 và F-02 của Điều tốc. Dáng lái bắt đầu ở 6° và kết thúc ở 3°, tay đổi ga khi thân đang lái, máy lọc xọc hủy phản ứng hoảng cũ. Giữ góc lái vật lý và toàn bộ 2.010 mẫu thử. Ổn định vai và khuỷu, sửa đồng hồ xem riêng tăng và giảm ga, dựng lại hai cảnh Blender, phim và GIF.
- Chốt F-03 cho Điều hướng. Đủ điều kiện nhận chèo ở trạm thì về Nghỉ. Lệnh chèo hoặc chống hợp lệ được cắt hoạt ảnh nhận chèo dài 1,5 giây. Thêm kiểm thử hồi nhịp, đệm lệnh và lực chèo ngay khi nhận.
- Thêm [Bến tập](docs/characters.md) cho ba nhân vật với 49 hoạt ảnh, tám tình huống, bốn lượt thử máy có thể tua và chế độ tự lái với hai khoảng cách đá. Khởi chạy cục bộ bằng `npm run characters:play` và kiểm thử bằng `npm run characters:test`.
- Tách [máy trạng thái](src/characters/actions.mjs) và [mô phỏng xuồng ở 60 Hz](src/characters/physics.mjs) khỏi việc diễn hoạt. Tính lực chèo đủ 0,4 giây, lực đẩy theo ga và độ dìm, xoay lái, quán tính, cú va, chống chèo, sốc tại ghế, rơi khách và vỡ xuồng trên đoạn sông thử.
- Thêm [thư viện Action](art/characters/Trio-Motion.blend), [cảnh thử máy hai góc](art/characters/Thu-may.blend) và [cảnh quay 360°](art/characters/River-360.blend). Dựng thân gỗ tách đôi, tay ga nối máy ở đuôi, trục có khớp, chân vịt ba cánh cùng các điểm bám. Giữ tay trên cán chèo và giữ cần gắn vào máy khi người lái buông tay.
- Bàn giao [phim thử máy](art/characters/review/Thu-may.mp4), [phim hành động 360°](art/characters/review/Chuyen-xuong-360.mp4), hai GIF, [2.010 mẫu vật lý](art/characters/review/thu-may.csv) và [công cụ dựng lại](art/characters/motion/). Đăng ký hướng dẫn Bến tập trong danh mục nguồn với phạm vi bản thử.
- Thêm [bộ ba nhân vật Blender](art/characters/Trio.blend) cho Điều hướng, Anh Khoa và Điều tốc. Mỗi người có 20 xương, dáng toàn thân và 11 dáng diễn theo tình huống trên xuồng. Các điểm tì, ghế và dụng cụ dùng để kiểm tra tư thế.
- Thêm [trang duyệt 22 ảnh render](art/characters/review/index.html) cho phép so sánh sáu góc đầu và năm nhóm biểu cảm chính diện của từng người. Chỉnh ánh sáng, màu da, mí, mày, má, hàm và các điểm tiếp xúc tay sau các vòng đối chiếu. Anh Khoa mặc áo hoa vàng và đeo túi chéo theo ảnh mẫu. Tệp gốc Trio.blend dùng để duyệt dáng và biểu cảm.
- Thêm [kiểm tra trong Blender](art/characters/check_review.py) để rà các mốc duyệt, vùng nhìn của máy ảnh, bàn tay và hình học từng nét mặt.
- Tái cấu trúc kho mã chuyên nghiệp để tiếp nhận gói bàn giao **Map v0.9 Final**: tách rõ tài liệu Markdown (`docs/map/`), mã nguồn & dữ liệu bản đồ (`src/map/`) và chuỗi công cụ build/kiểm định (`scripts/map/`, `package.json`, `.gitignore`).
- Chuẩn hóa toàn bộ tài liệu thiết kế bản đồ sang định dạng Markdown (`.md`), cập nhật liên kết chéo và nhúng sơ đồ tổng quan 6 tuyến sông ([`docs/map/assets/six-river-routes-v09.png`](docs/map/assets/six-river-routes-v09.png)).
- Cập nhật đường dẫn tương đối theo thư mục gốc kho mã cho các script `solve-v09-spines.mjs`, `build-levels.mjs`, `validate-campaign.mjs`, `check-campaign-geometry.mjs` và bổ sung `export-snapshot.mjs` để tái xuất JSON tĩnh đồng bộ với `src/map/levels.js`.
- Đăng ký bộ tài liệu và bộ sinh **Map v0.9 Final** làm nguồn `active` trong [danh mục tài liệu](docs/README.md); đánh dấu `deprecated` (kể từ `2026-12-23`) đối với bản tọa độ bố cục Tab 5.8 v0.5 ([`src/map/archive/levels-source-v05.js`](src/map/archive/levels-source-v05.js) và [`docs/map/history/source-spec-tab5-v05.md`](docs/map/history/source-spec-tab5-v05.md)) để truy vết lịch sử.
- Cập nhật [README.md](README.md) và [skill nothing-to-say](.agents/skills/nothing-to-say/SKILL.md) phản ánh cấu trúc và nguồn `active` mới.

## Thiết kế & Cấu hình Map v0.9 · 2026-12-23

Đây là mốc **tài liệu thiết kế, dữ liệu hình học và bộ sinh bản đồ chiến dịch** (chưa phải bản dựng game vật lý/co-op hoàn chỉnh).

- **Chiến dịch 6 màn `12 km` siêu hẹp & Combo Domino:** Chiều dài `1.500 → 2.500 m`, bề rộng sông nền trung bình `~14 m` (`15,0 → 13,5 m`), eo dòng mạnh `10,0–10,5 m` (nước sâu `7,0–7,5 m`), đoạn mở `16,0–17,0 m`, dải cát nông liên tục `1,5 m` hai bờ.
- **Nhịp độ chặng dài & chống lặp:** Rút còn `10` trạm nghỉ (`1–2` trạm/màn, `16` chặng dài `593–805 m`), tăng lên `18` xoáy nước R16 với đầu ra đa dạng (`10/18` cua gắt, `8/18` cua thoáng nối domino), bổ sung dòng cua đẩy bờ ngẫu nhiên (`35%–45%` khúc cua) và `7` mẫu chuỗi Combo Domino động.
- **Bộ sinh theo Seed xác định (`src/map/levels.js`):** Cung cấp `MAP_DATA.buildCampaign(seed)` trên xương sống bất biến [`src/map/data/v09-spines-domino.json`](src/map/data/v09-spines-domino.json) cùng ảnh chụp tĩnh [`src/map/data/map-config-snapshot.json`](src/map/data/map-config-snapshot.json) (Seed mặc định `#20261223`), hỗ trợ đổi Seed không trùng lặp khi hồi sinh tại checkpoint và đồng bộ co-op qua 1 số nguyên Seed.
- **Kiểm định:** Vượt qua `npm run map:validate` (`50/50` seed + `15`-seed đa dạng chéo: `12.000 m`, `10` trạm nghỉ, `224` cụm, dự toán `64,5 phút` đi sạch / `70,8–86,3 phút` lần đầu) và Hội đồng 3 giám khảo độc lập chấm **`9,80 / 10`** (`500/500` seed, `150/150` màn `NullEngine`, `0` lỗi Blocking/Material).

## Khởi tạo kho mã · 2026-12-22

- Khởi tạo kho mã và README cho game lái xuồng hai người.
- Đăng ký đặc tả kỹ thuật và sổ tay thuật ngữ làm nguồn active trong [danh mục tài liệu](docs/README.md). Thêm hướng dẫn cho coding agent qua [AGENTS.md](AGENTS.md).
- Yêu cầu mỗi commit thay đổi dự án cập nhật changelog và kiểm tra changelog trước khi push.

## Đặc tả v0.5 · 2026-12-22

- Mốc bàn giao đặc tả được ghi trong artifact. Các quyết định chờ duyệt được ghi tại các mục tương ứng trong tài liệu. Đây là phiên bản tài liệu thiết kế.

## Ý tưởng ban đầu

Ghi chú lịch sử từ bản nháp của chủ dự án. Tra quy tắc hiện hành trong [danh mục tài liệu](docs/README.md).

- **Vai điều hướng.** Hover để đổi hướng. Click trái theo hướng để lái mũi xuồng. Giữ chuột phải để giơ mái chèo chống. Giữ chuột phải và click trái để đẩy xuồng từ một điểm tựa.
- **Vai điều tốc.** Hover để đổi hướng. Giữ chuột trái để dìm chân vịt và thả để nhấc lên. Giữ chuột phải để tăng ga và thả để giảm ga. Khi chết máy, giữ chuột phải và giật chuột mạnh để nạp thanh khởi động. Mốc ý tưởng là bốn cú đủ lực, với tiến độ cộng dồn qua các lần giật.
- **Chết máy.** Tác động và cách sử dụng của người chơi dẫn tới chết máy, chẳng hạn giữ ga quá lâu làm quá nhiệt. Có tiếng lọc xọc báo trước khoảng một giây.
- **Tình huống trên sông.** Dòng nước, gió, mưa, sóng và dòng ngang ở ống xả. Đá ngầm, vật cản động, đàn vịt, trâu ngầm và xoáy ở khúc cua có thể làm hỏng chuyến đi. Vùng tăng tốc còn cần định nghĩa. Bèo lục bình, bè chuối và lưới cá nhỏ nằm ngoài nhóm ảnh hưởng đến thất bại.
- **Khách du lịch.** Khách sợ nước bẩn và lắc lư kiểu ragdoll. Rung lắc mạnh có thể làm khách rớt hẳn hoặc bám mép xuồng trong tư thế gây cười. Khách đang bám có thể leo lên lại khi tới vùng nước lặng ở checkpoint và sẽ la nếu xuồng đi quá nhanh.
- **Thất bại và hư hại được bàn tới.** Làm rớt khách, tông mạnh làm vỡ xuồng, mắc trong xoáy hoặc bị xoáy hất bay, tông chết vịt, mắc cạn khi từ 60% diện tích xuồng lên bờ cát, và làm khách nổi giận do bị bẩn hoặc bị phớt lờ. Mái chèo có thể gãy khi chống ở tốc độ cao, khiến xuồng chỉ còn máy đẩy. Dưới ngưỡng mắc cạn, người điều hướng có thể dùng mái chèo để đẩy xuồng ra.
