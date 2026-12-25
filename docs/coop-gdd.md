# Nothing to Say · Thiết kế co-op và máy trạng thái

**Bản chơi thử ngày 26/12/2026** · [Sổ tay chơi thử](../web/field-guide.html) · [Bản phát lại](../web/update.html) · [Cách chơi](huong-dan-choi.md) · [Căn cứ thiết kế quốc tế](coop-research.md)

## Quyết định sản phẩm

P1 chọn đường, P2 chọn thời điểm tăng và giảm tốc. Mỗi cụm khó phải cho người chơi nhận ra nguy cơ, gọi bạn, thực hiện hai thao tác khác nhau và đọc được kết quả. Giữ cùng độ nhạy, cùng hai nút chuột và cùng luật điều khiển từ Bến tập tới màn 6. Độ khó tăng nhờ khoảng trống, thời điểm, dòng nước và chi phí của một quyết định sai.

| Nhận định đầu vào | Đối chứng trước sửa | Quyết định và cách bác bỏ |
| --- | --- | --- |
| Một người có thể làm thay cả hai | Ở nước lặng P1 tự chèo tiến 124,99 m trong 60 giây. P2 tự lái đến trạm đầu hai lần ở hai seed | Tách hai kênh lực. Nếu P1 tự tạo đà trên nước lặng không có điểm tựa, hoặc con trỏ P2 làm đổi góc mũi, bản sửa không đạt |
| Tương tác xoáy khó phân biệt | Cả 54 phép thử thả tay hướng vào tâm đều thua F7 | Bốn cấp, tám trạng thái. Thử đi xuyên, lấy đà, cứu khỏi vùng kẹt, thoát lõi và thua tức thì |
| Đoạn đầu quá dài trước khi cần phối hợp | Bám tim tới trạm đầu màn 1 được 2/3 lượt. Trên sáu màn, cách này không thắng lượt nào trong 18 lượt | Đưa lần đổi làn và tốc độ đầu tiên lên 42–54 m. Đo riêng thời gian chờ, khả năng qua trạm, đạt ba sao và ý muốn chơi lại |

Các số đối chứng mô tả bản trước khi tách quyền điều khiển. Kết quả hiện tại nằm ở phần [kiểm chứng](#kiểm-chứng-và-vòng-nâng-cấp). Các phép thử tự động kiểm tra cơ chế. Độ khó cảm nhận cần được kiểm tra với các cặp người chơi mới.

## Quyền điều khiển

Khi vào chuyến hoặc chơi tiếp, điểm ngắm bám theo mũi và góc lệnh P1 bằng 0° cho đến khi P1 rê chuột hoặc chọn điểm bằng chuột tự do. Đổi kích thước cửa sổ trong lúc này không tạo lệnh lái. Luật áp dụng cho cả phòng hai người và đoạn lái thử.

Mỗi ghế có một con trỏ trên lớp giao diện, cùng tâm khi nhấn trái hoặc phải. Trong chế độ thử hai khung trên một máy, chỉ khung nhận chuột hiện con trỏ. Cả hai ghế thấy hướng đi của P1. Khi P1 giữ phải, dấu tầm với hiện ở ghế mũi. Khi giật máy, P2 thấy thanh lực và ẩn con trỏ. Bấm Esc để ẩn con trỏ trong game và dùng lại chuột hệ thống.

| Tình huống | P1 · Điều hướng | P2 · Điều tốc |
| --- | --- | --- |
| Rời bến | Chọn trục đi bằng con trỏ | Bấm trái hạ chân vịt, giữ phải tăng ga |
| Vào cua | Rê theo hướng ra, bấm trái lệch bên khi cần quạt nhanh, bấm thẳng ghìm xoay | Nhả ga sớm, giữ chân vịt trong nước để tay lái còn tác dụng |
| Ghềnh | Chỉnh thẳng mũi trước khi vào dòng ngược | Hạ nhiệt trước ghềnh, lấy đà và giữ ga qua lõi |
| Mũi còn sát điểm tựa | Giữ phải chống. Bấm thêm trái khi có điểm tựa để đẩy ra | Nhả ga, nhấc chân vịt |
| Mũi nổi, đuôi mắc cát | Thả phải, trỏ về nước sâu và giữ trái để quạt liên tiếp | Nhả ga, nhấc chân vịt, chờ đuôi nổi rồi mới hạ và lên ga nhẹ |
| Đến cờ | Giữ mũi thẳng và gọi bạn | Ở Bến tập giữ đà tới vùng cờ, nhả ga và bấm trái nhấc chân vịt khi vào vùng. Ở tốc độ cao cần nhả ga từ sớm |
| Máy chết | Dùng đà còn lại để giữ hướng | Giữ phải, giật dây bốn nhịp. Có thể chết máy nếu nhúng chân vịt đang vướng với ga trên 30% liên tục 0,5 giây |

- **Lái.** Góc do P1 điều khiển được giới hạn ±40°, thay đổi tối đa 90°/s. Giữ phải hoặc trỏ ra sau quá 120° đưa mục tiêu góc lái về 0°. Tải nước lên chân vịt theo [công thức lực](game.md#lực-và-phối-hợp-hai-vai) có trần 1.100 N khi nhúng hết. Ở cùng vận tốc dọc so với nước, cùng góc lái P1 và độ nhúng, đổi ga chỉ thay đổi lực dọc thân. Lực lái có thể đổi khi trớn thay đổi. Sau khi P1 buông, xuồng vẫn chịu quán tính, va chạm, nước và gió. Phòng bỏ góc trỏ P2.
- **Mái chèo.** Trên nước tự do, lực dọc từ nhịp chèo bằng 0. Lực ngang tối đa 560 N tại 45°, tay đòn 1,75 m, nhân với độ bám `clamp(u,0,1)` theo vận tốc dọc tương đối với nước. Khi gãy chèo, quạt tạm còn 1/4 lực ngang. Bấm trong ±3° hoặc phía sau quá 120° tạo mômen ghìm `−1400 × ω`. Cú đẩy 900 N cần điểm tựa thật và dùng pháp tuyến tại đó. Bấm trái ngắn trong lúc nâng chèo vẫn được xét khi nâng xong sau 0,15 giây.
- **Máy.** Lực đẩy phụ thuộc bình phương ga, độ nhúng và vận tốc dọc. Khi nhả ga và nhấc chân vịt, lực hãm là `(1 − độ nhúng) × clamp(500 × u,0,900) N`. Hạ lại để P1 lấy lái. Quạt khi xuồng đứng yên ở Bến tập không làm xuồng rời bến.
- **Bạn Máy.** Mỗi bước dự báo khóa đầu vào của ghế người chơi. Bot ở đuôi chỉ dùng ga, chân vịt và giật dây. Khi gỡ đuôi, bot ở đuôi nhả ga và nhấc chân vịt, bot ở mũi quạt về nước sâu. Mỗi bot đợi người chơi thực hiện phần còn lại. Bot P1 ghép với người P2 ưu tiên đường vòng ở cửa đá. Qua đường vòng từ màn 2 sẽ mất điều kiện hai hoặc ba sao. Nhóm thử hai người nên thử cả hai tuyến.

## P1 · Chèo hai mạn và quạt tay khi gãy

[Bộ điều khiển nhân vật](../src/characters/actions.mjs) phân biệt trạng thái với động tác đang diễn. Ví dụ, sau khi gãy chèo P1 vẫn ở trạng thái `broken` trong cả lúc chờ lẫn lúc quạt bằng tay. Các tên trong ngoặc dưới đây là tên trong mã.

```mermaid
stateDiagram-v2
    state "Chờ (idle)" as Idle
    state "Quạt (row)" as Row
    state Row {
        state Chon <<choice>>
        state "Quạt mạn trái" as Trai
        state "Quạt mạn phải" as Phai
        [*] --> Chon
        Chon --> Trai : Lệch trái trên 3° hoặc thẳng sau mạn phải
        Chon --> Phai : Lệch phải trên 3° hoặc thẳng sau mạn trái
        Trai --> [*] : Hết 0,4 giây
        Phai --> [*] : Hết 0,4 giây
    }
    state "Chống (brace)" as Brace
    state "Đẩy hoặc hụt (push)" as Push
    state "Gãy chèo (broken)" as Broken
    state Broken {
        state "Buông cán gãy" as Buong
        state "Chờ quạt tay" as ChoTay
        state "Quạt tay trái" as TayTrai
        state "Quạt tay phải" as TayPhai
        [*] --> Buong
        Buong --> ChoTay : Sau 0,5 giây
        ChoTay --> TayTrai : Giữ hoặc bấm trái, chọn mạn trái
        ChoTay --> TayPhai : Giữ hoặc bấm trái, chọn mạn phải
        TayTrai --> ChoTay : Sau 0,6 giây
        TayPhai --> ChoTay : Sau 0,6 giây
    }
    [*] --> Idle
    Idle --> Row : Bấm hoặc giữ trái và hết hồi
    Row --> Idle : Hết nhịp
    Idle --> Brace : Giữ phải
    Row --> Brace : Giữ phải ngắt nhịp
    Brace --> Idle : Thả phải
    Brace --> Push : Bấm thêm trái khi sẵn sàng
    Push --> Brace : Sau 0,4 giây nếu còn giữ phải
    Push --> Idle : Sau 0,4 giây nếu đã thả phải
    Brace --> Broken : Đỡ va từ 2,5 m/s
    Push --> Broken : Nhận xác nhận gãy khi đang đẩy
    Broken --> Idle : Dừng ở trạm nghỉ đủ 2 giây
```

| Thời điểm | Lệnh và phản hồi |
| --- | --- |
| Bắt đầu quạt | Chốt mạn `side` và góc nhịp. Trái dương, phải âm. Trong ±3° đảo mạn so với nhịp trước, lần đầu thẳng chọn trái. Đổi hướng ngắm giữa nhịp vẫn điều khiển lái nhưng lưỡi chỉ đổi mạn ở nhịp kế. Quá 120° dùng hoạt ảnh quạt ngược để ghìm xoay |
| Hồi chèo | Hai lần bắt đầu cách nhau tối thiểu 0,625 giây. Giữ trái để tự lặp hoặc bấm trước lúc sẵn sàng tối đa 0,15 giây để lưu một nhịp. Lưỡi rút khỏi nước và đi vòng qua mũi khi đổi mạn |
| Chống va | Xét nút phải trước nút trái. Mất 0,15 giây nâng chèo rồi cần thêm 0,1 giây ở tư thế chống. Khi điểm va cách đầu mũi tối đa 2,2 m, giảm 2 m/s khi tính mức va, sàn 0. Xét gãy bằng tốc độ trước giảm |
| Đẩy | Khi giơ chèo, cho phép bấm trái sớm 0,15 giây. Tia từ mũi dài 2,2 m xác nhận chỗ tì. Trúng thì đẩy theo pháp tuyến lúc còn tì, hụt thì không tạo lực. Nhịp dài 0,4 giây, sau đó hồi đẩy 0,8 giây. Phải bấm trái lại để đẩy tiếp |
| Gãy | Hủy nhịp đang chạy và lệnh chờ. Sau 0,1 giây lưỡi tách khỏi cán, văng về mạn đang chống rồi nổi và chìm dần. P1 buông cán và có thể nhận lệnh quạt tay sau 0,5 giây. Bấm sớm trong lúc gãy có thể được giữ lại đến khi quạt được, chưa sinh lực trong động tác gãy |
| Quạt tay | Cùng quy tắc chọn mạn và hồi 0,625 giây. P1 hạ vai, xòe tay bên đã chọn, quạt nước về hông rồi thu tay. Mỗi nhịp 0,6 giây, còn 1/4 lực ngang trên nước tự do. Không chống hay đẩy bằng cán gãy |
| Nhận chèo mới | Ở trạm nghỉ, vận tốc theo bờ ≤1 m/s liên tục 2 giây. Chèo mới dùng được ngay. Động tác thay kéo dài 1,5 giây có thể bị ngắt khi P1 quạt hoặc chống |

## P2 · Dây giật và bốn nấc khởi động

Đầu màn 3, máy ở `dead`. Khi hồi sinh từ trạm, máy đã chạy. Trong chuyến, máy lọc xọc (`sputter`) có thể được cứu trước một giây hoặc chuyển sang `dead`. Lúc tắt máy, giữ phải để nắm dây. Ga và lực máy bằng 0 trong lúc nắm dây và lúc khởi động.

```mermaid
stateDiagram-v2
    state "Tắt máy (dead)" as Dead
    state "Nắm dây (pulling)" as Pulling
    state Pulling {
        state "Sẵn sàng (ready)" as ready
        state "Đang kéo (draw)" as draw
        state "Hụt lực (short)" as short
        state "Thu dây (recoil)" as recoil
        state "Chờ yên tay (wait)" as wait
        [*] --> ready
        ready --> draw : Rê chuột khi giữ phải
        draw --> ready : Đỉnh dưới 12% khi kết thúc
        draw --> short : Hụt lực hoặc đảo hướng quá sớm
        draw --> recoil : Đạt 80% ở nấc 1 đến 3
        short --> ready : Hết hồi và đã dừng tay
        recoil --> ready : Hết hồi và đã dừng tay
        short --> wait : Hết hồi nhưng còn rê
        recoil --> wait : Hết hồi nhưng còn rê
        wait --> ready : Yên ít nhất 115 ms
    }
    state "Nổ máy (restart)" as Restart
    state "Máy chạy (running)" as running
    state "Máy nóng (hot)" as hot
    state "Lọc xọc (sputter)" as sputter
    state XuatPhat <<choice>>
    [*] --> XuatPhat
    XuatPhat --> Dead : Xuất phát màn 3
    XuatPhat --> running : Màn khác hoặc hồi sinh
    running --> hot : Nhiệt từ 75
    hot --> running : Nhiệt dưới 65
    running --> sputter : Máy trục trặc
    hot --> sputter : Máy trục trặc
    sputter --> running : Cứu kịp khi chân vịt mắc
    sputter --> hot : Cứu kịp khi quá nhiệt
    sputter --> Dead : Đủ 1 giây chưa cứu được
    Dead --> Pulling : Giữ phải
    Pulling --> Dead : Nhả phải trước nấc 4
    Pulling --> Restart : Cú đạt thứ tư
    Restart --> running : Sau 0,3 giây và nhiệt dưới 75
    Restart --> hot : Sau 0,3 giây và nhiệt từ 75
```

**Cách đọc lực.** [Bộ đo dây](../src/characters/starter.mjs) dùng mẫu dịch chuyển chuột theo thời gian thực. Gọi `D` là khoảng cách thẳng từ đầu tới cuối nhịp, `S` là tổng quãng đường chuột đã đi và `L` là độ dài đặt trong Cài đặt. Mặc định `L` bằng 12% chiều cao cửa sổ, chỉnh được từ 8–20%. Ví dụ cửa sổ cao 900 px cần kéo thẳng 108 px để chạm vạch 80%.

| Điều kiện trong một nhịp | Cách xử lý |
| --- | --- |
| Nạp lực | Độ thẳng `a = D / S`. Lực theo quãng kéo là `0,8 × D × a / max(1,L)`. Lực hiển thị còn bị giới hạn bởi `(t + 8) / 50` với `t` tính bằng ms từ mẫu đầu |
| Đạt | Cần 42–200 ms, độ thẳng ≥0,8 và lực ≥80%. Khi chưa đủ thời gian hoặc độ thẳng, thanh chỉ lên tối đa 79%. Một mẫu nhảy xa không đủ. Phần từ 80% đến 100% chỉ thể hiện lực dư |
| Hụt | Thả phải, kéo quá 200 ms hoặc ngừng 115 ms mà chưa đạt thì kết thúc nhịp. Nếu độ thẳng xuống dưới 0,68 sau khi đỉnh lực vượt 16%, kết thúc sớm. Đỉnh dưới 12% bị bỏ qua, còn lại báo hụt. Số nấc đã đạt được giữ nguyên |
| Thu dây | Sau một nhịp đạt hoặc hụt, khóa 300 ms. Chỉ sẵn sàng lại khi hết khóa và chuột đã yên ít nhất 115 ms. Hai khoảng có thể trùng nhau. Tiếp tục rê sẽ hiện **Dừng chuột để lấy đà** |
| Ghi nấc | Máy chủ xét nhịp mới khi P2 đã nắm dây, hết hồi và đỉnh lực ≥80%. Nhả ngay sau khi đạt vẫn tính nếu máy chủ nhận đỉnh và lệnh nhả trong cùng một bước. Nấc 1–3 sáng dần, cách nhau ít nhất 0,3 giây. Nấc 4 phát sự kiện nổ máy ngay, giữ bốn vạch sáng khi tay thu dây 0,3 giây rồi trả quyền ga. Máy từng tắt vì quá nhiệt bị giới hạn ga 50% trong 20 giây sau khởi động, trừ khi ở vùng hút cấp II–IV |

Thanh lực là phản hồi trực tiếp cho P2. Cả hai ghế thấy P2 buông cần ga, quay hông và vai về đuôi xuồng, đặt chân rồi tựa tay trái lên gối trái. Tay phải kéo dây về phía vai, khuỷu đi trước và tay nắm xoay theo cổ tay. Độ căng bám theo lực đo được, cú hụt ngắn hơn cú đạt. P2 vẫn quay về phía máy giữa các lần giật, kể cả khi nhả chuột. Sau khi máy nổ và dây thu hết, P2 quay về mũi và cầm lại cần ga.

[Ảnh nấc thứ hai](../web/review/cord.jpg) minh họa thanh lực 91% trong bản trước. Xem [mô tả chuyển động hiện tại](game.md#chuyển-động-nhân-vật) để đối chiếu tư thế. Trong bài [Giật máy ở 15 m màn 3](http://127.0.0.1:4200/?map=3&s=15), thanh tiến độ đo số nấc và bài kết thúc khi máy vào `running`.

## Gỡ đuôi và chạm vật vô hại

- **Nhận diện đuôi vướng.** Đáy có 21 điểm đo. Điểm nằm dưới độ sâu 0,15 m tính là chạm cát. Khi mũi còn nổi, dưới 13 điểm chạm và tốc độ dưới 1,2 m/s, cờ `sand.tail` bật nếu phần sau đáy tì cát hoặc chân vịt mắc ở chỗ cạn.
- **Gỡ khi không với tới bờ.** P2 phải nhả ga và nhấc hẳn chân vịt. Trong nhịp quạt của P1, [mô phỏng thân xuồng](../src/game/hull.mjs) so hướng quạt với hướng nước sâu tại đuôi. Nếu cos của góc giữa hai hướng lớn hơn 0,25, phần nhịp hợp lệ tạo lực tới 900 N về nước sâu, thay cho lực quạt thông thường và giảm ma sát đáy tối đa 60%. Hết nhịp thì hết lực gỡ. Bài thử đạt khi không còn điểm đáy chạm và chân vịt đã thông.
- **Giới hạn.** Vẫn thua F5 nếu ít nhất 13 điểm chạm và tốc độ dưới 0,5 m/s liên tục một giây. Từ 7 điểm chạm liên tục, nếu tâm xuồng cách vị trí ba giây trước dưới 0,5 m thì cảnh báo, cách vị trí mười giây trước dưới 0,5 m thì thua.
- **Vật nổi.** Lục bình, phao vịt và bè dạt sang mạn gần nhất. Vật nhún, nghiêng rồi trôi trở lại khi đuôi qua. Lưới võng cục bộ cùng dây và phao. [Phản ứng trong cảnh](../web/float-contact.mjs) không gây lực lên xuồng, không đổi Giận, Nhiệt hay Độ sốc và không tạo vết nứt. Việc đi qua vạch phao có luật riêng.
- **Điểm chạm nước.** Gợn lan từ mạn chạm vật, vị trí lưỡi gãy rơi xuống hoặc chỗ mép chèo, ngón tay chạm nước. Cú quạt tay xáo nước nhẹ hơn lưỡi chèo. Dùng đồng hồ mô phỏng cho gợn để tạm dừng và xóa gợn cũ khi tua lại.

## Màn 1 · Bài phối hợp đầu tiên

Xuồng xuất phát ở 15 m. Bến tập và màn 1 đều báo phao khởi động từ mốc 24 m. A ở 42 m yêu cầu 1,5–2,8 m/s. B ở 54 m đổi làn và yêu cầu 3–4,5 m/s. Cả hai hàng có dung sai ngang ±1,25 m từ tâm dải sáng. P1 thấy làn và trạng thái đang nhắm, P2 thấy tốc độ và lời nhắc lên hoặc nhả ga. Mỗi người vẫn nhìn được mục tiêu của ghế kia.

Mỗi hàng khởi động chỉ phát `warmupRow` lần đầu vượt vạch. Trượt ở Bến tập chỉ hiện phản hồi. Trượt làn hoặc tốc ở màn 1 làm mất 18% đà một lần cho hàng đó, kể cả khi trượt cả hai điều kiện. Cặp khởi động không thay đổi Giận và không ghi vào kết quả phao tính sao.

**Hai cặp tính sao** trước trạm 735 m báo trước tối đa 45 m. A và B xác định thứ tự trong mỗi cặp. Dải sáng và mũi tên cho biết khe cần qua. Seed có thể đảo trái và phải.

| Cặp | Tọa độ hàng | Dải tốc độ so với bờ | Dung sai ngang tính từ tâm dải |
| --- | --- | --- | --- |
| 1A | 194 m | 1,5–2,8 m/s | ±1,25 m |
| 1B | 206 m | 3–4,5 m/s | ±1,25 m |
| 2A | 528 m | 1,8–2,6 m/s | ±1,10 m |
| 2B | 540 m | 3,3–4,3 m/s | ±1,10 m |

Máy chủ xét tâm xuồng khi `s_cũ < s_hàng ≤ s_mới`. Các khoảng gồm cả hai biên. Hai dải tốc độ trong mỗi cặp tách nhau, nên giữ nguyên tốc độ sẽ bỏ lỡ ít nhất một hàng.

| Kết quả một hàng | Tác động tức thời |
| --- | --- |
| Đúng làn và tốc | Giảm 6 điểm giận, sàn 10. Đánh dấu thành công |
| Sai làn | Mũi nhận thêm tốc độ góc 0,5 rad/s về phía khe |
| Sai tốc | Hai thành phần vận tốc theo bờ còn 82% |
| Sai ít nhất một điều kiện | Cộng 12 điểm giận đúng một lần. Có thể chịu cả hai phản lực, không nứt xuồng vì chạm phao |

Mỗi hàng phát một sự kiện `rhythmRow`. Hai mặt nạ bốn bit `passed` và `won` lưu lần qua và kết quả. Quay đầu không thể lấy điểm lần hai. Cần đạt trọn 1A+1B hoặc 2A+2B cho sao thứ ba. Đạt hai hàng ở hai cặp khác nhau vẫn thiếu điều kiện này. Có thể hoàn thành màn nếu trượt cả hai cặp. Phạt giận, va sau cú xoay và mất đà vẫn có thể làm hỏng chuyến.

## Đường cong độ khó

Mỗi xoáy lấy chặng bằng số vùng nghỉ có điểm cuối không vượt tọa độ tâm dọc sông. Đi qua trạm mà không dừng vẫn gặp đúng cấp của chặng sau. Hồi sinh đổi seed nhưng giữ mốc, cấp và thời gian của từng xoáy. Bảng số chi tiết cho [16 chặng](map/mechanics-and-parameters.md#xoáy-theo-chặng) đồng bộ với [STAGES](../src/game/encounters.mjs).

| Màn | Số xoáy và cấp theo chặng | Kỹ năng được kiểm tra |
| --- | --- | --- |
| 1 | I → II | Đổi làn và ga, quyết định lấy đà tại 361 m, chọn đường ở cửa 941 m và thoát hút ở 1.202 m |
| 2 | II → II | Từ 10 còn 9 giây kẹt. Lấy đà ở ghềnh và căn cả đuôi qua hai khe |
| 3 | II → III → III | Máy tắt ở đầu màn, bắt đầu xét giờ. Lõi có cửa sổ cứu 1 rồi 0,95 giây |
| 4 | III → III → III | Căn hướng trong dòng ngang, thời gian cứu lõi giảm từ 0,9 về 0,8 giây |
| 5 | III → III × 2 → IV | Gặp hai xoáy cùng chặng. Lần đầu gặp cấp IV tại 1.873 m |
| 6 | IV → IV × 2 → IV | Chọn đường từ trước, thời gian kẹt giảm còn 4,5 giây và tốc độ xoay đỉnh đạt 4,5 m/s |

Mỗi mốc nghỉ có khoảng yên. Khi tăng độ khó, giữ rõ lối ngoài, thay đổi một thông số rồi chạy lại cùng seed để tách nguyên nhân. Không suy ra xác suất thắng của người thật từ tốc độ dòng nước.

## Máy trạng thái xoáy

Khoảng cách `r` đo từ tâm thân xuồng tới tâm xoáy theo mét trong mặt phẳng thế giới. Khoảng báo trước đo theo trục sông. Mỗi lượt có một máy trạng thái, hai bộ đếm thua, một xung đẩy và tập định danh xoáy đã cấp đà.

**Cách đọc mặt nước.** [Lưới nước xoáy](../src/environment/obstacles/vortex.js) dùng tâm, chiều, tốc độ và lực hút của từng xoáy trong [mô phỏng sông](../src/game/river.mjs). Bọt trôi dọc dòng xoáy thay cho vòng nét đứt. Nước xoay nhanh nhất ở bán kính 3 m, giảm dần ra ngoài và hòa vào sông ở 10 m. Cấp I phẳng, màu xanh có hai mũi tên. Từ cấp II trở lên, nước lõm và bọt trong vùng kẹt dưới 5 m chuyển theo màu cờ vàng, cam hoặc đỏ. Lõi cam ở cấp III và lõi đỏ ở cấp IV chỉ nằm trong 1,5 m. Phân biệt vùng nước đang xoay với vùng kẹt và lõi bằng cả cấp trên bảng báo lẫn đồng hồ tương ứng.

```mermaid
stateDiagram-v2
    [*] --> clear
    clear --> warning : Phía trước không quá 45 m
    warning --> surf : I và r dưới 10
    surf --> boost : Đủ trớn, ga, góc và chưa nhận đà
    boost --> surf : Hết xung, còn trong vòng
    surf --> clear : Đã vượt và r từ 10
    boost --> clear : Đã vượt và r từ 10
    warning --> pull : II đến IV và r dưới 10
    warning --> clear : Bỏ qua vùng tác động
    pull --> trap : r dưới 5
    trap --> core : III hoặc IV và r dưới 1,5
    core --> trap : Ra lõi, còn trong vòng kẹt
    core --> F7 : Hết thời gian cứu hoặc cấp IV
    trap --> F3 : Đủ thời gian kẹt
    core --> F3 : Hết thời gian kẹt trước F7
    trap --> escape : r từ 5
    escape --> trap : Quay lại sớm
    escape --> pull : Đủ 1 giây, còn trong vùng hút
    escape --> clear : Đủ 1 giây và đã ra xa
    pull --> clear : Đã vượt và r từ 10
    F3 --> [*]
    F7 --> [*]
```

| Pha | Điều kiện và tác động | Phản hồi cho hai ghế |
| --- | --- | --- |
| `clear` | Không có mục tiêu gần. Ra khỏi vùng sau khi đã vượt và hết bộ nhớ kẹt thì xóa pha | Dọn bảng xoáy, trả chỗ cho phao hoặc cảnh báo vật cản |
| `warning` | Còn tối đa 45 m phía trước, ngoài vùng tác động. Quay lùi ra trước xoáy có thể về pha này | Cấp I–IV, số mét và dấu hiệu nguy hiểm. P1 chọn bên, P2 chuẩn bị ga |
| `surf` | Cấp I, `r < 10`. Xoay nhẹ, không hút, không có F3 hoặc F7 | Bọt xanh, mũi tên. Có thể đi xuyên hoặc đi ngoài |
| `boost` | Cấp I, `r < 8`, lực máy dương, tốc độ ≥1 m/s, đang đi xuôi và cos góc lệch ≥0,75. Cộng 630 N từ bước kế, tối đa 0,9 giây khi còn trong vòng và máy còn lực | Một xung mỗi định danh trong lượt. P1 đón cua tiếp, P2 giữ khoảng hãm |
| `pull` | Cấp II–IV, `r < 10`. Dòng xoay cực đại ở 3 m, giảm dần và tắt ở mép 10 m | Hướng ngoài ngược phía tâm. Màu, nhãn, hình bọt và tiếng vào vùng |
| `trap` | Cấp II–IV, `r < 5`. Cộng thời gian trong vòng, gồm thời gian trong lõi. Hết hạn thua F3 | Đồng hồ kẹt. P1 hướng ra, P2 cấp ga khi mũi đã đúng hướng |
| `core` | Cấp III–IV, `r < 1,5`. Đếm liên tục, về 0 khi ra lõi. Cấp III có 1–0,6 giây tùy chặng. Cấp IV thua F7 ngay bước đầu | Ưu tiên đồng hồ lõi. Cấp IV đã cảnh báo từ trước khi chạm |
| `escape` | `r ≥ 5` và còn thời gian kẹt đã tích. Đủ một giây liên tục ngoài vòng mới xóa. Vào lại sớm cộng tiếp | Hai ghế thấy cùng lời nhắc giữ ngoài vòng và thời gian kẹt còn lại |

**Thứ tự trong một bước 1/60 giây.** Đọc đầu vào, xử lý nhân vật, tính lực và va chạm, xét phao và trạm, cập nhật pha xoáy rồi giải quyết kết quả. Ưu tiên hiển thị lõi, kẹt, thoát, vùng tác động, cảnh báo. Khi vượt ngưỡng trong một bước có thể vào thẳng pha tương ứng. Phát `vortexEnter` và `vortexLeave` khi qua ranh 10 m, `vortexPhase` khi đổi pha tương tác. Lực nước tính liên tục. Xung đẩy không cấp lại khi lùi vào lần hai.

**Thắng thua.** Thứ tự khi trùng bước là F7 → F2 → F1 → F4 → F5 → F3 → F8, sau cùng mới xét thắng. Bản ghi lưu mã chính, mã phụ, bán kính, cấp, giới hạn và đồng hồ thực tế để thẻ thua giải thích đúng lần đó. Vào trạm là lưu tiến độ. Giữ tốc độ theo bờ ≤1 m/s trong 2 giây để nghỉ, vá và giảm giận. Khoa bám mạn cần 3 giây để leo. Sao thứ hai xét cửa sạch từ màn 2 và đúng giờ từ màn 3. Sao thứ ba cần không thua, không chết vịt, giận cuối ≤40 cùng điều kiện phao ở màn 1.

**Đồng bộ.** Phòng chạy mô phỏng 60 Hz và gửi trạng thái 30 Hz. [Giao thức v3](../src/net/protocol.mjs) gửi chỉ số xoáy trên cùng seed, pha, thời gian, mặt nạ phao, góc lái, hãm và cờ vướng đuôi. Thao tác P2 có lực tức thời và đỉnh lực của nhịp. Trạng thái chung có mạn chèo P1, số nấc và lực kéo P2. Hai máy đọc cùng bảng cấp. Hồi sinh dùng trạng thái phao tại trạm và máy xoáy mới. Khách đang mở bản cũ cần tải lại.

**Hoạt ảnh.** Bảy [đường cong chuyển động](../src/characters/motion-curves.mjs) từ Blender qua MCP được lấy mẫu ở 120 Hz cho nhịp quạt, nhúng lưỡi, cúi người, quạt tay, phản ứng gãy, giật và thu dây. [Bộ dựng tư thế](../art/characters/play/scene.mjs) nội suy giữa các mẫu và đặt cổ tay theo cán hoặc dây. Thời điểm sinh lực và kết quả va chạm do mô phỏng quyết định. Xem [chi tiết bản web](game.md#chuyển-động-nhân-vật).

## Kiểm chứng và vòng nâng cấp

Chạy `npm run game:evaluate` cho một vòng kiểm tra, đo lại và dựng trang so sánh. Dùng `npm run game:test:pointer` để kiểm tra riêng hai khung, `npm run game:test:cord` để thử rung và kéo đủ bốn nấc, `npm run game:test:vortex` để đối chiếu cả 18 xoáy trong Chrome với mô phỏng. Đây là kết quả tự động trên các tình huống đã chọn.

1. **Đo lực và quyền điều khiển.** Trong [phép đo hai vai](bench/roles-after.json), đặt góc trỏ 40° từ giây 4 tới giây 6 rồi đọc góc thân ở giây 10. P1 làm thân quay 60,61°, P2 làm thân quay 0°. Đây là độ quay tích lũy của thân, góc lái vẫn giới hạn ở ±40°. Chèo một mình trên nước lặng trong 60 giây đi được 0 m. Trong bài bám tim sông với hai seed, riêng P2 đến trạm đầu 0/2 lượt.
2. **Kiểm tra đầu màn, bờ cát và tuyến.** Trên ba seed 100001, 777123 và 20261223, [bài mở đầu](../scripts/game/probe-opening.mjs) với hai vai phối hợp báo phao sau 5,53 giây, tới A sau 14,13–14,22 giây và B sau 17,82–17,90 giây. Giữ hết ga trượt tốc độ, chỉ cầm máy trượt làn. Trong [144 ca mắc cát](../scripts/game/test-recovery.mjs), gỡ được 133 ca trong 0,98–4,45 giây, gồm 85 ca mũi ngoài tầm chống. 11 ca mắc nặng vẫn thua F5. Theo [số đo tuyến](bench/course-after.json), hai bot phối hợp đi vòng thắng 18/18, nghỉ 30/30 trạm và đạt 12/12 hàng tính sao. Bám tim sông 9 m phía trước đạt 1/12 hàng, tới trạm đầu màn 1 ở 2/3 lượt và về bến 0/18 lượt. Trong 54 phép thả trôi từ 11 m trước xoáy có 3 lượt qua, 9 lượt F3, 39 lượt F7 và 3 lượt hết 15 giây quan sát.
3. **Thử lại trong cảnh 3D.** Mở [Phao khởi động](http://127.0.0.1:4200/?map=1&s=32), [Gỡ đuôi khỏi cát](http://127.0.0.1:4200/?map=1&s=70), [Cặp phao tính sao 1](http://127.0.0.1:4200/?map=1&s=183) hoặc [Giật máy](http://127.0.0.1:4200/?map=3&s=15). Phao khởi động và giật máy xuất phát ở 15 m của màn tương ứng. Bài gỡ đuôi bắt đầu ở 70 m với chân vịt đang nhúng. Các bài khác xuất phát trước mục tiêu 35 m. Có 23 bài gồm 18 xoáy, 3 cặp phao, 1 lần gỡ đuôi và 1 lần giật máy, tương ứng 46 lượt khi thử cả hai ghế. Mỗi bài tối đa 60 giây cùng Bạn Máy, không ghi sao hay thay đổi trạm đã lưu. Mở [bản phát lại](http://127.0.0.1:4200/web/update.html#xoay) để đối chiếu hai cách đi vào xoáy từ cự ly 16 hoặc 11 m.
4. **Nghiên cứu người chơi** quan sát năm cặp mới theo [quy trình](coop-research.md#quy-trình-kiểm-chứng), không giảng luật trước. Ghi thời điểm cảnh báo, hành động của từng vai, kết quả từng hàng, điểm mất kiểm soát đầu tiên và mong muốn thử lại. Đổi ghế. Tải phiếu cho mỗi cặp từ HTML. Chưa có kết quả người thật.
5. **Quyết định vòng sau.** Nếu 5/5 cặp tới trạm trong lượt đầu mà không cần đổi nhịp, thử thu hẹp riêng cửa sổ tốc của cặp hai. Nếu dưới 3/5 cặp tới trạm sau ba lượt, ưu tiên sửa vị trí báo và đường thoát ở chỗ kẹt đầu. Nếu từ hai người cùng vai không kể được một quyết định có tác dụng, xem lại phản hồi của vai đó trước khi tăng lực nước. So lượt 1 với lượt 3, xem lại từng thất bại và kiểm tra cả hai ghế. Các ngưỡng này chỉ để sàng lọc ở vòng đầu.
6. **Điều kiện giữ thay đổi.** Sau mỗi chỉnh sửa, chạy lại kiểm thử hai vai, thử cả cửa chính lẫn đường vòng, đối chiếu cùng seed và xem HUD ở cả hai ghế. Nếu có thể một mình tạo đủ cả hướng và đà, cảnh báo hai máy khác nhau, mất lối thoát hoặc nhận thưởng lặp, sửa trước khi phát hành. Sau khi đổi `STAGES`, chạy `npm run map:rebuild` và sinh lại dữ liệu đo cùng HTML.

Xem [hướng dẫn kỹ thuật](game.md#kiểm-thử) để tái lập. Các số về lực, thời gian và ngưỡng nghiệm thu là lựa chọn thiết kế của bản thử. Tài liệu nghiên cứu cung cấp phương pháp đối chiếu và giới hạn của phép đo.
