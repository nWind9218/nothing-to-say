# Bản chơi hai người trên trình duyệt

Hai người vào chung một phòng qua link, một người cầm chèo, một người cầm máy, chở Khoa qua bến tập và sáu màn. Dùng [GDD co-op](coop-gdd.md) cho điều khiển, phao, xoáy, trạm và sao, cùng các quy tắc nền trong [danh mục nguồn](README.md). Cảnh sông dùng [gói Rạch dừa Bến Tre](../src/environment/README.md) cho cả sáu màn.

## Chạy

Cần Node 18 trở lên và trình duyệt có WebGL2, chuột hai nút.

```powershell
npm install
npm run play
```

Mở `http://127.0.0.1:4200/`. Để hai máy cùng mạng nội bộ chơi với nhau, chạy `npm run play:lan` rồi mở địa chỉ LAN in ra. Tạo phòng từ địa chỉ đó thì link mời mới mở được trên máy kia.

Trên Windows, `npm run game:windows` tạo `dist/Nothing-to-Say-Windows.zip` chứa Node, trò chơi, tài nguyên, giấy phép và trình khởi động. Xem [hướng dẫn chơi](huong-dan-choi.md) để mở bản ZIP.

## Thử bản cập nhật

Mở [sổ tay chơi thử](../web/field-guide.html) để xem cách gỡ đuôi, phân biệt phao khởi động với phao tính sao và thử lại từng tình huống. Trên máy chủ mặc định, mở [Phao khởi động ở vị trí xem 32 m](http://127.0.0.1:4200/?map=1&s=32), [Gỡ đuôi khỏi cát tại 70 m](http://127.0.0.1:4200/?map=1&s=70), [Cặp phao tính sao 1 ở vị trí xem 183 m](http://127.0.0.1:4200/?map=1&s=183) hoặc [Giật máy ở 15 m màn 3](http://127.0.0.1:4200/?map=3&s=15).

Mở [bản thử co-op](http://127.0.0.1:4200/web/update.html) hoặc bấm **Bản cập nhật co-op** ở màn chào. Có thể mở trực tiếp [tệp HTML trong dự án](../web/update.html) cùng thư mục tài nguyên đi kèm. `npm run game:review` tạo lại `web/review/data.js` và hai tệp độc lập trong `dist/` gồm `Nothing-to-Say-Coop.html` và `Nothing-to-Say-Playtest.html`. Đặt hai tệp cạnh nhau để chuyển giữa bản phát lại và sổ tay. Chỉ phần chơi 3D mới cần máy chủ đang chạy.

Trên trang HTML, chọn một cấp xoáy, chọn cự ly 16 hoặc 11 m, thử **Phối hợp** và **Thả trôi**. Đây là hai bản ghi cùng vị trí, cùng hướng ngắm thẳng vào tâm. Bấm **Lái thử xoáy này trong game** để mở cảnh 3D hoặc mở trực tiếp [xoáy Tử thần](http://127.0.0.1:4200/?map=6&s=389).

Trong **Khám phá 12 km**, chọn ghế để chơi cùng Bạn Máy. Bài phao khởi động xuất phát ở 15 m màn 1. Bài gỡ đuôi đặt xuồng chéo 45° ở bờ phải tại 70 m, chân vịt đã nhúng. Hai cặp phao tính sao và 18 xoáy xuất phát trước mục tiêu 35 m. Bài **Màn 3 → Giật máy** giữ trạng thái máy tắt khi rời bến, đo tiến độ theo bốn nấc và kết thúc lúc máy chạy. Sau hai giây đếm ngược, mỗi bài kết thúc khi hoàn tất, thua hoặc hết một phút. Nhấn Esc để dừng, đổi ghế hoặc về cảnh xem tuyến. Mỗi lượt chạy mô phỏng riêng, không ghi sao hay thay đổi trạm đã lưu.

Bản cùng thư mục `dist` dành cho đợt này được tạo bằng `npm run game:windows -- --coop`. Mở ZIP **Nothing-to-Say-Coop-Windows** và chạy `Choi.cmd`. Hướng dẫn, GDD, nghiên cứu và số liệu có trong thư mục `docs` của gói này.

## Dựng và xem tuyến

Mở [cảnh đầu màn 1](http://127.0.0.1:4200/?map=1&s=32) hoặc [trạm 2 của màn 3](http://127.0.0.1:4200/?map=3&s=1259). Chế độ xem dùng seed 20261223. Thanh trượt đặt camera theo trục sông, có thể đi xuyên vật cản khi xem. Tại trạm, một mô phỏng riêng chạy thao tác dừng để hiện đúng sự kiện lưu và cập bến. Trong chuyến thật, phòng quyết định kết quả, checkpoint và seed.

Tệp [Rach-dua-12km.blend](../art/map/Rach-dua-12km.blend) gồm sáu scene, mỗi scene có đơn vị mét, trục X dọc sông tại điểm xuất phát, Y sang trái và Z thẳng đứng. Chọn camera **Xóm đầu rạch**, **Toàn tuyến** hoặc camera từng bến. Các bộ sưu tập tách địa hình, rừng dừa, bến và cầu, công trình, vật cản và thời tiết. Đường cong **Luồng** đánh dấu tim sông và nhánh. Thuộc tính `s` của vật cản ghi khoảng cách từ đầu màn. Tệp Blender là cảnh tĩnh để biên tập. Một số bến, cây và hiệu ứng dùng mô hình đại diện. Mưa, dòng, va chạm và hoạt cảnh chạy trong game.

`web/riverplan.mjs` dùng chung giữa Blender và game. Trên đoạn 620–1.362 m ở màn 3, ưu tiên bến và cầu dựng tay của Rạch dừa, gộp các điểm trùng giữa ba đoạn. Bến phải nhường chỗ cho trạm, ống xả và nhánh vòng. Phần còn lại sinh theo seed. `web/riverside.glb` chứa sáu công trình dùng màu đỉnh, nạp một lần và đặt lặp theo các đoạn 40 m.

Sau khi cài npm, có thể dựng lại bằng Blender 5.3 từ thư mục dự án. Lệnh dưới đây ghi kết quả vào thư mục riêng để so sánh. Bỏ `-- dist/map-build` để ghi trực tiếp vào `art/map` và `web`.

```powershell
npm run map:chart
blender -b --factory-startup --python-exit-code 1 -P scripts/map/river-blender.py -- dist/map-build
npm run map:check-art
```

`npm run map:chart -- 100001` chọn seed khác cho lần dựng. `map:check-art` kiểm tra GLB đang phát cho game, khoảng hở của công trình, bến và cầu trên năm seed. Các lệnh `map:validate` và `map:check-geometry` kiểm tra dữ liệu chiến dịch và hình học va chạm.

| Biến môi trường | Ý nghĩa |
| :--- | :--- |
| `PORT`, `HOST` | Cổng và địa chỉ nghe, mặc định 4200 và 127.0.0.1 |
| `ORIGIN` | Danh sách nguồn được mở WebSocket, cách nhau bằng dấu phẩy. Bỏ trống thì chỉ nhận cùng nguồn |
| `ROOM_SECRET` | Khóa ký mã phòng. Bỏ trống thì đổi sau mỗi lần khởi động |

Bản đưa ra Internet cần đặt sau một cổng HTTPS có chuyển tiếp WebSocket.

## Điều khiển

| | Điều hướng (mũi) | Điều tốc (đuôi) |
| :--- | :--- | :--- |
| Con trỏ | Trỏ theo hướng ra, giới hạn ±40°. Trả thẳng để ngừng bẻ lái | Gọi bạn hoặc giật dây. Góc trỏ không truyền vào lực lái |
| Bấm trái | Khi có trớn, quạt lệch bên để xoay nhanh. Bấm thẳng để giảm đà xoay | Hạ hoặc nhấc chân vịt. Nhả ga rồi nhấc để hãm |
| Giữ phải | Chống chèo | Tăng ga dọc thân, thả ra để giảm ga |
| Kết hợp | Giữ phải rồi bấm trái để đẩy khỏi điểm tựa | Nếu máy chết, giữ phải và giật chuột 4 lần |

Chuột giữa hoặc Q để gọi bạn nhìn vào con trỏ, giữ lâu là xin đi chậm. Space thay chuột phải. Esc tạm dừng. F3 xem số hình mỗi giây, lệnh vẽ và độ trễ.

Khi chơi, mỗi ghế dùng một con trỏ trên lớp giao diện. Chuột hệ thống ẩn và hiện lại khi tạm dừng. Mũi tên chỉ hướng P1 và dấu tầm với khi chống chèo là chỉ báo trong cảnh. Trong trang thử hai khung dùng chung chuột, chỉ khung đang nhận chuột hiện con trỏ. Riêng lúc khởi động, P2 thấy thanh lực thay con trỏ.

**Giật dây.** Giữ phải, kéo thẳng một nhịp đến vạch 80%, ngừng tay để thu dây rồi lặp lại khi thấy **Sẵn sàng**. [Bộ đo dây](../src/characters/starter.mjs) xét nhịp trong 42–200 ms, đòi hỏi độ dời thẳng ít nhất 80% tổng đường đi. Độ dài cần thiết cho một cú thẳng mặc định là 12% chiều cao cửa sổ, chỉnh được từ 8% đến 20%. Sau nhịp đạt hoặc hụt, bộ đo chờ hết 300 ms hồi dây và có ít nhất 115 ms chuột đứng yên. Cú dài chỉ ghi một nấc. Nhả phải giữa hai cú không xóa nấc đã ghi. Ở nấc thứ tư, máy nổ và tay thu dây trong 0,3 giây. Xem [sơ đồ P2 và công thức thanh lực](coop-gdd.md#p2--dây-giật-và-bốn-nấc-khởi-động).

Phòng mới chọn Bến tập. Cả Bến tập và màn 1 đều hiện gợi ý từ 24 m, qua phao khởi động ở 42 m và 54 m. P1 đổi làn, P2 đổi tốc độ theo bờ từ 1,5–2,8 sang 3–4,5 m/s. Trượt ở Bến tập chỉ hiện phản hồi. Trượt ở màn 1 làm mất 18% đà một lần mỗi hàng, không cộng Giận và không tính sao. Hai cặp tính sao nằm ở 194/206 m và 528/540 m. Xem [hướng dẫn chơi](huong-dan-choi.md) và [đoạn làm quen của màn 1](map/mechanics-and-parameters.md#chặng-làm-quen-và-đoạn-chuyển-màn-1).

## Lực và phối hợp hai vai

Chỉ P1 chọn góc lái. P2 tăng hoặc giảm lực đẩy dọc thân và nhấc hoặc hạ chân vịt. Khi nhả ga mà chân vịt còn nhúng, áp lực của nước vẫn giúp P1 bẻ lái nếu xuồng còn trớn. Khi nhấc hẳn, tác dụng này mất đi. Mái chèo đổi hướng theo đà, có thể chống và đẩy khỏi vật cản. Trên nước tự do nó không tạo lực tiến hoặc lùi.

Nhịp chèo có lực trong 0,4 giây, cách nhau ít nhất 0,625 giây. Lực ngang tối đa 560 N, tay đòn 1,75 m. Chọn mạn theo góc lúc bắt đầu nhịp, giữ nguyên mạn đến khi thu chèo. Trong ±3° thẳng mũi, các nhịp luân phiên hai bên để ghìm xoay. Đẩy khỏi điểm tựa vẫn là 900 N ở đầu xuồng với tay đòn 2,2 m.

Sau 0,15 giây nâng và 0,1 giây chống, một cú va đủ gần mũi có thể được đỡ. Nếu tốc độ va trước giảm từ 2,5 m/s, chèo gãy. Hết 0,5 giây phản ứng gãy, P1 dùng bàn tay cùng mạn quạt nước trong 0,6 giây, còn một phần tư lực ngang trên nước tự do. Vào trạm nghỉ và giữ tốc độ ≤1 m/s trong 2 giây để nhận chèo mới. Xem [sơ đồ P1](coop-gdd.md#p1--chèo-hai-mạn-và-quạt-tay-khi-gãy).

Trong [mô hình lực của bản chơi](../src/game/propulsion.mjs), gọi `u` là vận tốc dọc so với nước, `d` là độ nhúng, `T` là lực đẩy máy và `a` là nửa góc lái P1. Tải nước là `L = d × min(1100, 130 × max(0, u)²)`. Lực ngang tại đuôi là `−L sin(a)`, mômen quay là `2,4 × L sin(a)` và lực dọc là `T − L sin²(a)`. Khi giữ nguyên góc lái, trớn và độ nhúng, đổi ga chỉ thay đổi lực dọc. Tốc độ mới có thể làm lực lái thay đổi ở bước sau. Khi P2 nhả ga và nhấc chân vịt, lực hãm là `(1 − d) × clamp(500 × u, 0, 900) N`.

**Gỡ đuôi.** Nếu mũi đã nổi, đuôi vướng cát và trên màn hình có nhắc gỡ, P2 nhả ga, nhấc hẳn chân vịt và chờ. P1 thả chuột phải, trỏ vào nước sâu và giữ chuột trái để quạt. Lực đẩy theo độ dốc của cát tác dụng trong từng nhịp chèo. Khi đuôi đã nổi, P2 hạ chân vịt và lên ga nhẹ. Nếu mũi còn sát điểm tựa, P1 có thể giữ phải rồi bấm trái để chống đẩy như cũ.

Bạn Máy chỉ điều khiển ghế trống. Khi gỡ đuôi, máy ở mũi quạt về nước sâu, máy ở đuôi nhả ga và nhấc chân vịt. Ở cửa đá, máy ở mũi ưu tiên đường vòng. Chơi hai người để tự quyết định đi qua cửa chính lấy sao.

Xem [GDD và máy trạng thái](coop-gdd.md) để tra bán kính, thời gian kẹt và cứu lõi, giới hạn của từng ghế và điều kiện nghiệm thu. [Bộ so sánh](../web/update.html#do) dùng thao tác giả lập.

## Mã nguồn

| Tệp | Việc |
| :--- | :--- |
| `src/characters/actions.mjs`, `starter.mjs` | Chọn mạn, chuyển trạng thái chèo và máy, đo lực giật và tách từng nhịp |
| `src/characters/motion-curves.mjs`, `art/characters/play/scene.mjs` | Đường cong lấy mẫu từ Blender, đặt tay lên cán và dây, tính điểm chạm nước |
| `src/game/encounters.mjs`, `signals.mjs`, `drill.mjs` | Các cấp xoáy, máy trạng thái, phao nhịp, chỉ dẫn hai ghế và mô phỏng cho bài thử 3D |
| `src/game/propulsion.mjs`, `hull.mjs` | Lực dọc của máy, lực lái P1, tiếp xúc đáy và gỡ đuôi |
| `src/game/` | Mô phỏng 60 bước mỗi giây, luật thua và thắng, thoại, câu chữ, Bạn Máy. Không dùng ngẫu nhiên ngoài seed |
| `src/net/protocol.mjs` | Giao thức v3 chung hai phía. Cập nhật đồng thời máy chủ và trang chơi |
| `src/server/room.mjs` | Một phòng: sảnh, đếm, chạy, dừng, thua, kết quả. Chạy cả trên máy chủ và trong trang khi tập một mình |
| `src/server/index.mjs` | Tệp tĩnh, WebSocket, mã phòng có chữ ký |
| `web/main.mjs` | Điều phối màn hình, nội suy, xem lại |
| `web/journey.mjs` | Bờ, nước, cây, bến và 20 vật cản, dựng dần quanh xuồng từ gói khung cảnh |
| `web/float-contact.mjs` | Dịch và nhún vật nổi, làm võng lưới tại chỗ chạm, trả vật về sau khi đuôi qua, tạo gợn trên mặt nước |
| `src/environment/obstacles/vortex.js` | Mặt nước xoay theo từng cấp và từng chặng, lõi đổi màu theo mức nguy hiểm |
| `web/world.mjs` | Đội trên xuồng, camera, bọt nước, dấu nhắm. Gọi `journey.mjs` để có cảnh |
| `web/hud.mjs`, `input.mjs`, `audio.mjs`, `net.mjs` | Bảng thông tin, chuột, âm thanh tổng hợp, kết nối |

Trong phòng hai người, máy chủ là nơi duy nhất tính vật lý. Máy khách gửi thao tác 60 lần mỗi giây, nhận 30 gói trạng thái mỗi giây và vẽ lùi 100 ms. Riêng động tác tay của chính người chơi hiện ngay khi bấm, không chờ mạng.

Với [giao thức `VERSION = 3`](../src/net/protocol.mjs), gói thao tác gửi `pullPower` tức thời và `pullPeak` của nhịp vừa kết thúc cùng bộ đếm cú đạt, cú hụt. Đỉnh lực được làm tròn xuống ba chữ số thập phân để 79,999% không thành 80%. Máy chủ xét đỉnh khi nhận lượt kéo mới. Gói trạng thái có `P1.side`, `P2.pulls` và `P2.pullPower` để hai máy thấy cùng mạn chèo, nấc và động tác dây. Sau khi nâng phiên bản, tải lại cả hai trang chơi.

## Chuyển động nhân vật

[Kịch bản Blender](../art/characters/motion/action_curves.py) dùng qua MCP để tạo bảy đường cong Bézier trên dòng thời gian 60 hình/giây. Lấy mẫu mỗi nửa khung hình, tức 120 Hz, rồi lưu vào [motion-curves.mjs](../src/characters/motion-curves.mjs). [Bộ dựng tư thế](../art/characters/play/scene.mjs) nội suy tuyến tính theo giây kể từ đầu động tác. Bản chơi dùng dữ liệu đã xuất, có thể tắt Blender khi chơi.

| Đường cong | Thời lượng | Vai trò trong cảnh |
| --- | --- | --- |
| `sweep`, `immerse` | 0,4 s | Quạt trước sau và nhúng, thu lưỡi. Đổi mạn trong khoảng 0,235 s, đưa lưỡi vòng qua mũi |
| `snap` | 0,5 s | Giật vai khi gãy. Lưỡi tách, rơi xuống nước, nổi rồi chìm. Bàn tay buông cán |
| `reach`, `palm` | 0,6 s | Hạ vai, đưa đầu ngón tay xuống nước, quạt về hông rồi đứng thẳng lại |
| `yank`, `returnGrip` | 0,3 s | Tay trái tựa gối trái. Tay phải kéo và thu dây, tay nắm xoay theo lòng bàn tay. Cú hụt ngắn hơn cú đạt |

Khi máy tắt, P2 buông cần ga và xoay cả người về đuôi trong 0,58 giây. Hai chân lần lượt đặt xuống sàn. P2 vẫn đối diện máy khi chờ, kéo hụt và nhả chuột giữa các nấc. Khi máy nổ lại và dây thu hết, P2 quay về mũi trong 0,64 giây. Các khoảng này chỉ dùng để diễn hoạt, người chơi vẫn có thể thao tác theo [luật giật máy](coop-gdd.md).

Ở mũi, P1 mở tay trái để đổi vị trí nắm khi đưa cán qua mũi. Khi chèo gãy, hai khuỷu tiếp tục chuyển động từ vị trí cuối cùng còn cầm cán. Lúc quạt tay, đầu ngón tay theo hướng cẳng tay rồi chúc xuống nước. Chạy `node --test scripts/characters/test-game-motion.mjs` để kiểm tra khớp, điểm chạm và các lần chuyển tư thế trong bộ nhớ.

Trong từng bước vật lý 1/60 giây, bộ điều khiển nhân vật cộng phần lực thực sự diễn ra theo các lát tối đa 1/120 giây. Tốc độ vẽ và đường cong tư thế chỉ ảnh hưởng hình ảnh. Khi cần gợn hoặc bọt nước, cảnh đọc điểm chạm từ mép lưỡi hay đầu ngón tay đã đặt trên khung xương.

## Cảnh sông

- Cảnh và vật lý đọc cùng một tuyến sông theo màn và seed, nên đá, cửa, vịt, trâu, gỗ trôi đứng đúng chỗ va chạm.
- Lục bình, phao vịt và bè dạt sang bên, nhún và nghiêng. Lưới võng gần thân. Các vật trôi về khi đuôi qua. Chạm vật vô hại không đổi vận tốc, hướng, Nhiệt, Giận, Độ sốc hoặc số vết nứt. Qua vạch phao vẫn xét làn và tốc độ riêng.
- Sóng nhỏ lan từ chỗ vật chạm mạn, lưỡi gãy rơi, chèo hoặc tay quạt nước. Mặt sông giữ tối đa bốn gợn gần đây, trôi theo dòng, mờ dần trong 1,65 giây và xóa khi tua lại.
- Xoáy có một mặt nước liền. Trục cảnh `z = −y` nên đảo dấu chiều quay khi chuyển từ mô phỏng sang cảnh. Tốc độ xoay đạt đỉnh ở 3 m và dòng tắt ở 10 m. Cấp I có hai mũi tên xanh trắng, có thể nhận đà khi cách tâm dưới 8 m. Từ cấp II, nước lõm và bọt đổi màu theo cờ trong vùng kẹt dưới 5 m. Chỉ cấp III và IV có lõi dưới 1,5 m, lần lượt màu cam và đỏ. Cấp III cho 0,6–1 giây thoát tùy chặng, cấp IV thua ngay. Mũi tên P1 và tầm chống được vẽ sau nước xoáy.
- Mỗi đoạn 40 m chia thành nhiều việc nhỏ, làm dần khi xuồng còn cách khoảng 190 m. Đoạn đã qua hơn 130 m được bỏ.
- Phòng gửi trước màn và seed của lượt kế ở sảnh, lúc thua và lúc xem kết quả. Máy khách dựng sẵn trong lúc đó để đếm ngược đỡ khựng.
- Máy yếu tự hạ ba mức: giảm nhịp cập nhật bóng và gương nước, tắt hẳn bóng và gương nước, giảm độ phân giải.

## Kiểm thử

Chạy `npm run game:evaluate` để kiểm tra bản đồ, luật, tư thế nhân vật, tương tác vật nổi trong 3D, con trỏ hai khung, giật máy, nước xoáy, cân bằng, bài lái thử và cả hai tuyến qua cửa. Cần Chrome hoặc Edge cho phần trình duyệt. Có thể đặt `CHROME_PATH` tới tệp thực thi. Sau khi các phép kiểm tra đạt, lệnh đo lại hai vai và tuyến, ghi hai tệp `*-after.json` trong `docs/bench/` rồi dựng lại trang so sánh. Dùng các lệnh dưới đây để chạy riêng từng nhóm.

```powershell
npm run game:test
npm run game:test:pointer
npm run game:test:cord
npm run game:test:vortex
npm run game:test:balance
npm run game:test:drills
npm run game:test:bots
$env:BOT_GATE = 'main'
npm run game:test:bots
Remove-Item Env:BOT_GATE
npm run game:load -- 30 10
```

- `game:test` kiểm tra luật, phòng, máy chủ, các ranh giới chuyển pha, phao khởi động, gỡ đuôi, lực giật, chuyển mạn, quạt tay, dây nối cổ tay với máy và phản ứng của vật nổi. Đặt `NTS_CHECK_3D=1` để đo thêm trực tiếp trong cảnh Babylon.
- `game:test:pointer` bấm trái và phải ở ghế chèo, chuyển sang bấm trái ở ghế máy trong trang hai khung, kiểm tra tâm trỏ, số vòng ngắm và trạng thái sau Esc.
- `game:test:cord` mở bài Giật máy màn 3 và gửi chuột qua Chrome DevTools Protocol. Kiểm tra rung ±3 px qua lại tổng cộng 120 px vẫn bằng 0 nấc, bốn nhịp đạt lần lượt sáng bốn vạch và mở kết quả **Máy đã nổ!**.
- `game:test:vortex` mở 18 xoáy trên sáu màn, đối chiếu tâm, chiều, cấp, bán kính, tốc độ và lực hút, kiểm tra chuyển động theo thời gian và thứ tự vẽ dưới hướng chèo.
- `game:test:balance` kiểm từng ghế ở nước lặng, thao tác đẩy và hãm ở Bến tập, trợ giúp khi đuôi mắc cát, ghế bỏ trống và độ độc lập của Bạn Máy. Trong 12 ca mất P1, bộ kiểm tra tắt đầu vào P1 rồi chuyển lệnh góc qua P2. Kiểm tra rằng P2 vẫn cấp lực nhưng không bẻ lái được và các lượt này đều thua trong 14 phút mô phỏng.
- `game:test:drills` chạy 46 lượt trên 23 bài gồm 18 xoáy, 3 cặp phao, 1 bãi cát và 1 bài giật máy, mỗi ghế một lượt cùng Bạn Máy. Bài cát phải gỡ được cả đáy lẫn chân vịt trong dưới 5 giây. Có thêm một phép thử tách trạng thái giữa các lượt.
- `game:test:bots` dùng hai seed 100001 và 777123 trên sáu màn. Mặc định chọn đường vòng. Biến `BOT_GATE=main` chọn cửa chính. Bỏ biến sau thử nghiệm để không thay đổi lần chạy sau.

Tái lập số đo bằng PowerShell 7 từ thư mục gốc. Mỗi lần chỉnh luật chỉ thay dữ liệu sau sửa. Hai tệp đối chứng trước sửa phải được giữ nguyên. Nếu thay đổi bảng cấp, chạy `npm run map:rebuild` trước.

```powershell
node scripts/game/probe-roles.mjs --json | Set-Content -Encoding utf8NoBOM docs/bench/roles-after.json
node scripts/game/probe-course.mjs | Set-Content -Encoding utf8NoBOM docs/bench/course-after.json
npm run game:review
```

Mở `/web/two.html` để thấy hai ghế trong một trang với hai kết nối thật. Trong bảng điều khiển trình duyệt, `await two.ready(0, { top: 3.5 })` cho tay lái giả chơi cả hai ghế. Thêm `?lag=120` để giả lập trễ mạng 120 ms.

Mở `/?test=ten` để có `game.scene(...)`, đặt xuồng cạnh một mối nguy trong chế độ tập, và `voyage(...)`, cho máy lái cả hai ghế rồi tua nhanh trọn một màn. Xem [scenes.mjs](../web/scenes.mjs).

## Số đo ngày 2026-12-24 trước đợt cân bằng hai vai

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
- Khi mạng rớt, phòng dừng rồi chạy tiếp từ bước đang dở. Mạng khựng ngay trước lúc thua thì về trạm và không tính lần thua. Chưa tua lại trạng thái.
- Gói trạng thái dùng mảng JSON. Kích thước thay đổi theo vật thể xung quanh và dấu gọi.
- Bài **Giật máy** nằm trong Khám phá màn 3. Người chơi chỉnh độ dài trong Cài đặt, vạch đạt vẫn là 80%.
- Chiều xoáy lấy từ mô phỏng để lối ngoài trôi xuôi. Đặc tả gốc chưa quy định chiều.
- Chưa rà pháp lý phát hành game tại Việt Nam. Chỉ dùng để chơi thử kín.
