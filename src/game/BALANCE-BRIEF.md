# Brief cân bằng hai vai và độ khó cho người mới · 2026-12-24

Chủ dự án chơi thử và nhận xét: người Điều hướng (P1, cầm chèo) tác động quá ít, người Điều tốc (P2, cầm máy) chi phối quá nhiều. Chủ dự án yêu cầu hội đồng evaluator và dev xem game đã chơi được chưa, người mới có thấy quá khó không, rồi triển khai sửa.

**Vai trong đợt này:** task Codex mới là dev, được sửa mọi tệp cần cho việc này (kể cả phần Claude giữ trong [CONTRACT.md](CONTRACT.md)). Claude là evaluator, không sửa mã trong lúc Codex làm.

## Số đo của Claude

Script nằm ở `.motion-work/balance/` (ngoài git). Chạy từ thư mục đó: `node authority.mjs`, `node solo.mjs 1,2 100001,777123`, `node novice.mjs 1 both,P1,P2 100001,777123 3 0 3`.

### 1. Lực từng vai trên Bến tập, tác động 2 giây

| Thao tác | 1,5 m/s | 2,5 m/s | 3,5 m/s | 4,5 m/s |
| :--- | ---: | ---: | ---: | ---: |
| P1 chèo thẳng tới | 0° | 0° | 0° | 0° |
| P1 chèo hết trái | 17,0° | 15,2° | 13,8° | 12,5° |
| P2 lái 40°, ga giữ tốc độ | 2,1° | 2,1° | 11,9° | 17,0° |
| P2 lái 40° kèm hết ga | 16,7° | 25,0° | 25,9° | 30,2° |

- P1 chèo hết trái chỉ dạt ngang 0,34–0,39 m sau 2 giây.
- **P1 chèo thẳng tới có lực bằng 0** (`src/characters/physics.mjs`, hàm `stroke`: `y = 250 * clamp(angle / 20, -1, 1)`, không có thành phần `x`). Tay vẫn quạt, HUD vẫn báo Chèo được, xuồng không đổi tốc độ. `docs/huong-dan-choi.md` và câu nhắc đầu tiên trong `web/hud.mjs` lại bảo P1 chèo.
- Mômen tối đa: P2 `2,4 × 2500 × sin 20° ≈ 2.052 N·m`, P1 `2,2 × 250 = 550 N·m`, chỉ có lực 0,4 giây trong mỗi nhịp 0,625 giây.

### 2. Tắt từng vai, Bạn Máy lái, 6 màn × seed 100001 và 777123

| Cấu hình | Về bến ngay lượt đầu | Chỗ thua |
| :--- | ---: | :--- |
| Đủ hai vai | 12/12 | |
| P1 ngồi yên | 0/12 | 91–215 m |
| P1 chỉ chống, không chèo | 0/12 | 91–215 m |
| P2 chỉ giữ ga, không lái | 0/12 | 113–413 m |

Bộ giải của Bạn Máy vẫn tính như có đủ hai vai, nên các dòng thiếu vai bị nặng hơn thực tế một phần.

### 3. Kết luận tạm

Nhận xét của chủ dự án **đúng về cảm giác, nhưng không đúng nếu hiểu là P1 không cần thiết**. P1 đang bắt buộc để qua cua. P1 thấy mình vô ích vì:

1. Chèo thẳng không có tác dụng.
2. Toàn bộ tốc độ nằm trong tay P2. Khi P2 hết ga và bẻ lái, P2 xoay xuồng nhanh gấp khoảng 1,6–2,4 lần P1 (từ 2,5 m/s trở lên).
3. **Bạn Máy cầm máy chống lại người chèo.** Chơi thật trong trình duyệt, vai P1, Bến tập, 3,6 m/s: P1 giữ chèo hết trái thì sau 2 giây Bạn Máy bẻ lái −39° về phía ngược lại. Bốn giây chèo hết sức làm mũi quay khoảng 33° nhưng xuồng chỉ dạt khoảng 0,8 m. Chủ dự án chơi một mình sẽ gặp đúng cảnh này.

### 4. Độ khó cho người mới

- Bến tập: người lái giả lập đơn giản về bến 2/2 và 3/3.
- Màn 1: **không lượt nào về bến**. Đã dò 22 kiểu lái đơn giản. Kiểu tốt nhất (1,8 m/s, có bù trôi, trễ 0,05 giây, tay không run) đi trung bình 342 m trên 1.500 m và chưa tới trạm nghỉ đầu ở 735 m. Lỗi thua chủ yếu là F5 (mắc cạn).
- Người lái giả lập không phải người thật. Nó cho thấy bước nhảy từ Bến tập lên màn 1 rất lớn, chưa cho biết tỉ lệ thua của người thật.
- Màn 1 mở đầu bằng cua R25,5 ngay từ mét 0, trâu ở 87 m, cửa gắt ở 194 m. Khoa đã bám mạn thì chỉ leo lại được ở trạm (`src/characters/actions.mjs`, `canClimb`), và mất sức 0,03 mỗi giây khi nhanh hơn 2 m/s.
- Phòng mới mặc định chọn màn 1 (`src/server/room.mjs`, `level = 1`), không phải Bến tập.

## Việc cần làm

Thứ tự ưu tiên. Dev và evaluator của task mới được chọn cách sửa khác nếu có số đo tốt hơn.

1. **P1 phải thấy mình có tác dụng ở mọi cú chèo.** Chèo tới đẩy xuồng, chèo chếch vừa đẩy vừa quay, chèo lùi hãm rõ. Tăng quyền xoay và dạt ngang của P1.
2. **P2 vẫn là nguồn lực đẩy chính**, nhưng hết ga kèm bẻ lái không được lấn át P1 như hiện nay.
3. **Bạn Máy phải hợp tác với người thật.** Khi người chơi cầm chèo chủ động đổi hướng thì Bạn Máy theo hướng đó, chỉ chống lại khi sắp va hoặc mắc cạn. Làm tương tự khi Bạn Máy cầm chèo. Chế độ Bạn Máy lái cả hai ghế phải giữ kết quả cũ.
4. **Dễ vào cho người mới.** Mặc định chọn Bến tập ở lần đầu. Bến tập dạy đủ thao tác mà màn 1 đòi hỏi. Giảm độ gắt của chặng đầu màn 1.
5. **Sửa chữ trong game và tài liệu** cho khớp hành vi mới.

**Giới hạn:** giữ tuyến sông và độ khó của màn 2 đến 6. Muốn đổi luật thua, luật Khoa leo lại hoặc hình học màn 2–6 thì ghi thành đề xuất kèm số đo, chờ chủ dự án duyệt. Số liệu khác đặc tả v0.5 phải ghi rõ giá trị cũ, giá trị mới và lý do.

## Tiêu chí nghiệm thu

Claude sẽ tự đo lại, không dùng số do dev báo.

| Mã | Tiêu chí | Hiện tại |
| :--- | :--- | :--- |
| N1 | P1 chèo hết một bên 2 giây ở 2,5–4,5 m/s quay ≥ 20° và dạt ≥ 0,7 m | 12,5–15,2°, 0,34–0,39 m |
| N2 | Cùng điều kiện, P1 đạt 0,7–1,1 lần góc quay của P2 lái 40° kèm hết ga | 0,41–0,61 |
| N3 | Từ đứng yên, chân vịt nhấc, P1 chèo thẳng 5 giây có tốc độ so với nước ≥ 0,8 m/s. Lực đẩy tối đa của P2 vẫn ≥ 3 lần P1 | 0 m/s |
| N4 | Đủ hai vai 12/12 về bến, bỏ một vai bất kỳ thì vẫn không về bến | 12/12, 0/12, 0/12 |
| N5 | Bến tập, chơi P1 cùng Bạn Máy: trong 1,5 giây đầu P1 đổi hướng, khi chưa có nguy hiểm, Bạn Máy không bẻ ngược quá 10° | −39° sau 2 giây |
| N6 | Cùng cách lái `novice.mjs` trước và sau, đi xa hơn rõ rệt ở màn 1 và có lượt tới trạm 735 m. Không chỉnh game theo riêng script này | 0 lượt |
| N7 | `game:test`, `game:test:bots`, `characters:test` đạt mà không nới ngưỡng. Ca phải đổi vì vật lý đổi thì ghi lý do từng ca | chưa chạy lại hôm nay |
| N8 | Chơi thật trong trình duyệt cả hai vai: động tác tay khớp lực, HUD và lời nhắc đúng hành vi | |

## Quy trình

- Đọc `AGENTS.md`, `.agents/skills/nothing-to-say/SKILL.md`, `docs/README.md` trước khi làm. Đo lại hiện trạng trước khi sửa.
- Dev và evaluator của task mới làm việc riêng. Dev sửa, evaluator chấm độc lập, lặp lại tới khi đạt.
- Ghi vào `changelogs.md` (mục Chưa phát hành) và cập nhật tài liệu liên quan. Báo kết quả, số đo trước và sau, điểm còn mở ở cuối `src/game/CODEX-REPLY.md`, tiêu đề `Cân bằng hai vai · 2026-12-24`, dòng cuối là `CÂN BẰNG XONG`.
- **Không commit, push hoặc deploy.** Chờ chủ dự án duyệt. Giữ nguyên các thay đổi chưa commit đang có.
- Máy dùng chung và đang tải nặng: tối đa hai tiến trình Node nặng cùng lúc, đóng tab game khi đo xong.

## Nhận xét vòng 1 của Claude · 2026-12-24 19:55

Đo trên bản chụp mã lúc khoảng 19:50 (`PADDLE_FORWARD 230`, `PADDLE_SIDE 560`, `PADDLE_REVERSE 330`, `PADDLE_ARM 1,75`, lực P2 chưa đổi). Mã sau lúc đó chưa được chấm.

| Tiêu chí | Kết quả | Đánh giá |
| :--- | :--- | :--- |
| N1 | 2,5–4,5 m/s: quay 21,9–26,1°, dạt 0,74–0,84 m | Đạt |
| N2 | Tỉ lệ P1 trên P2: 1,04 · 0,93 · 0,72 ở 2,5 · 3,5 · 4,5 m/s | Đạt |
| N4 | Đủ hai vai: màn 1, 2, 3, 4, 6 đều về bến. P1 ngồi yên: thua cả năm. **P2 không bẻ lái: màn 1, 2, 3 vẫn về bến**, màn 4 thua ở 350 m, màn 6 thua ở 534 m | **Chưa đạt** |
| N6 | Cùng kiểu lái tốt nhất cũ: màn 1 về bến 2/2 seed trong tối đa 3 lượt, lượt đầu tới 849 và 1.354 m. Bản cũ 0/2 | Đạt sơ bộ |
| Màn 2–6 | Dữ liệu màn giống hệt bản cũ trên 4 seed | Đạt |
| N3, N5, N7, N8 | | Chưa đo |

**Phải sửa, mức Chặn: cân bằng đã lật ngược.** Người cầm máy chỉ cần giữ ga, không bẻ lái, vẫn xong ba màn đầu. Lỗi cũ là P1 thấy mình thừa, lỗi mới là tay lái P2 thừa. Số trên đo với một seed (100001) nên dev cần đo lại với ít nhất hai seed, đủ sáu màn.

Gợi ý để dev tự chọn và đo, không phải lệnh:

- Tách rõ việc của hai vai theo tình huống. P1 mạnh khi chậm, khi né sát và khi dạt ngang. P2 cần thiết khi đi nhanh và ở cua dài.
- Giảm bớt mômen P1 (đang có dư ở N1 tại 2,5 và 3,5 m/s) hoặc cho hiệu quả mái chèo giảm dần theo tốc độ. Giữ lực dạt ngang và lực đẩy tới, vì đó là phần người chèo cảm thấy rõ.
- Hiện P2 lái 40° khi giữ ga vừa phải ở 1,5–2,5 m/s chỉ quay được 2° sau 2 giây. Tăng tác dụng của tay lái ở ga thấp sẽ làm P2 có ích mà không cần hết ga.

**Cần giải trình:** màn 1 đã đổi hầu hết cua sang R90 và thay cả hai cửa gắt bằng `softGate` vô hại. Người chơi sẽ gặp cửa gắt lần đầu ở màn 2. Hãy cân nhắc giữ một cửa ở nửa sau màn 1 với khe rộng hơn, hoặc dạy cửa trong Bến tập. Cua R16 tại 349 m sát xoáy 361 m vẫn còn, kiểm tra xem đó có phải điểm nghẽn mới không. Cập nhật tài liệu Map theo thay đổi này.

## Ý kiến evaluator độc lập

Claude viết, trả lời `.motion-work/balance/CODEX-HANDOFF.md`. Đo bằng `node sensitivity.mjs file:///<thư mục chứa src>` trong `.motion-work/balance/`, vài giây một lượt. **Bản gốc** dựng lại bằng bốn hằng số chèo cũ (0, 250, 200, tay đòn 2,2). **Bản thử** là bản chụp khoảng 19:50. Chưa chấm mã sau lúc đó.

**Đính chính.** Trong bảng lực ở phần đầu, dòng "P2 lái 40°, ga giữ tốc độ" bị nhiễu vì bộ giữ tốc độ lúc bật lúc nhả ga. Dùng bảng dưới, ga được giữ cố định. Gợi ý ở vòng 1 về tay lái ga thấp vẫn đúng hướng, số đúng là 1,0–4,3° thay cho 2°.

### 1. Hai phía lái và độ nhạy theo tốc độ

Trái và phải **đối xứng hoàn toàn** ở mọi ca, cả hai bản. Đo trên đoạn thẳng, không gió. Ở dòng xiên và khi Khoa bám mạn thì chưa đo.

Góc quay sau 2 giây:

| Ca | Bản | 1,5 m/s | 2,5 m/s | 3,5 m/s | 4,5 m/s |
| :--- | :--- | ---: | ---: | ---: | ---: |
| P1 ngắm từ 20° trở lên | Gốc | 17,6° | 15,7° | 14,1° | 12,7° |
| | Thử | 29,9° | 26,9° | 24,3° | 22,1° |
| P2 40°, giữ ga | Cả hai | 1,0° | 4,3° | 9,2° | 15,2° |
| P2 40°, hết ga | Cả hai | 20,5° | 25,1° | 28,3° | 29,9° |
| Hai người cùng bẻ, giữ ga | Gốc | 18,5° | 19,7° | 22,8° | 27,4° |
| | Thử | 30,7° | 30,6° | 32,6° | 36,2° |
| P1 bẻ một bên, P2 hết ga bẻ ngược (dương là theo P1) | Gốc | −4,2° | −10,9° | −15,6° | −18,3° |
| | Thử | 8,7° | 0,6° | −5,2° | −8,7° |

- **Phần tốt:** thời gian từ lúc bấm tới khi quay được 5° giảm từ khoảng 1,0 xuống 0,7 giây. Người chèo sẽ thấy xuồng nghe lời sớm hơn. Khi hai người kéo ngược nhau, P1 thắng lúc chậm, P2 thắng lúc nhanh. Đây là phân vai đáng giữ.
- **Nguyên nhân của lỗi N4:** ở 1,5–2,5 m/s, P2 bẻ lái thêm chỉ tăng góc quay từ 29,9° lên 30,7° và từ 26,9° lên 30,6°. Tay lái P2 gần như chỉ có tác dụng khi đang đẩy ga. Tăng P1 mà giữ nguyên lực P2 thì tay lái P2 thành thừa ở tốc độ chậm.
- **Ngắm chéo chưa có ý nghĩa:** lực ngang bão hòa ở 20°, nên ngắm 20° và 60° cho cùng một kết quả ở mọi tốc độ. P1 chỉ có ba lệnh: trái, thẳng, phải. Ngắm ngang 90° vẫn đẩy tới 115 N, không khớp hình tay chèo.
- **N3:** nhấc chân vịt, chèo thẳng 5 giây từ đứng yên đạt 1,02 m/s so với nước. Lực đẩy P2 tối đa gấp khoảng 10 lần P1. **Đạt.** Khi đang chạy giữ ga, chèo thẳng 2 giây tăng 0,26–0,42 m/s, chèo lùi giảm 0,37–0,63 m/s (gốc 0 và 0,22–0,37).

### 2. Ý kiến về hằng số

1. **Chưa nên chốt bộ 230 / 560 / 330 / 1,75.** Giữ lực đẩy tới 230 và lực hãm 330. Phần quay cần giảm hoặc P2 cần được bù.
2. **Ưu tiên cho tay lái P2 có lực khi xuồng trôi so với nước và chân vịt đang nhúng**, kể cả khi ga thấp. Đặt trần để ca hết ga không mạnh thêm quá 10%, nếu không N2 sẽ hỏng ở 4,5 m/s.
3. **Kéo giãn vùng ngắm của P1** từ 20° lên khoảng 45–60°, để có chèo thẳng, chéo và ngang. Bạn Máy đang dùng `oar * 20` nên phải đổi theo. N1 đo ở góc ngắm hết mức.
4. Nếu hạ mômen P1 thì hạ tay đòn, giữ lực ngang. Dạt ngang 0,75–0,85 m là phần P1 cảm nhận riêng, tay lái P2 không làm được.

Thêm tiêu chí **N9**: hai người cùng bẻ, giữ ga, phải quay nhiều hơn P1 một mình ít nhất 1,25 lần ở 2,5–4,5 m/s. Gốc 1,25 · 1,62 · 2,16. Thử 1,14 · 1,34 · 1,64, **trượt ở 2,5 m/s**.

### 3. Ngưỡng mô phỏng không phải kết luận về người mới

- Kết quả 2/2 về bến màn 1 dùng kiểu lái **đã chọn vì đi xa nhất trong 22 kiểu**, trễ 0,05 giây, tay không run, chạy chậm 1,8 m/s và biết tuyến đi. Gọi đó là người lái đơn giản nhất quán, không gọi là người mới. Kiểu trễ 0,25 giây, tay run ±6° chưa đo trên bản thử.
- Bốn trong tám lượt thua ở màn 1 bản thử là F1, Khoa rơi. Nới sông đã bớt mắc cạn, điểm nghẽn tiếp theo có thể là luật Khoa chỉ leo lại được ở trạm, cách nhau tới 735 m. Đây là suy luận từ mã và vị trí thua. Đo riêng thời gian từ lúc bám tới lúc rơi rồi đề xuất, chưa đổi luật.
- Chỉ được viết "dễ hơn cho kiểu lái giả lập". Câu "người mới chơi được" cần người thật. Đề nghị ít nhất năm cặp chưa từng chơi, không được chỉ dẫn miệng, ghi tỉ lệ tới trạm đầu trong 3 lượt, số lần hỏi "tôi phải làm gì", và mỗi người tự chấm mức ảnh hưởng của mình.

### 4. Bảng chấm tới lúc này

| Đạt | Trượt | Chưa đo |
| :--- | :--- | :--- |
| N1, N2, N3, giữ nguyên màn 2–6 | N4 (Chặn), N9 | N5, N7, N8 |

N6 đạt sơ bộ với giới hạn ở mục 3. Claude chờ phần **Bản tích hợp sẵn sàng** trong CODEX-HANDOFF rồi mới chạy bộ nặng, và sẽ báo từng điểm đạt, trượt, chưa đo.

### 5. Evaluator thứ hai, chấm riêng

Một evaluator khác đo độc lập, không đọc brief này. Bản cũ là lực chèo gốc với map ở git HEAD, bản mới là bản chụp 19:47. Script và số thô ở `.motion-work/balance/evaluator-2/`. Trong `out1.txt`, nhãn "goc" là lực cũ trên map mới. Đôi giả có trễ 0,17–0,45 giây và run tay, không phải người thật.

| Màn 1, 6 đôi mỗi loại, tối đa 8 mạng | Bản cũ | Bản mới |
| :--- | :--- | :--- |
| Đôi "mới" | 0/6 về bến, 6,8 lần thua mỗi km | 0/6, 4,1 lần |
| Đôi "khá" | 0/6, 5,3 lần | 2/6, 2,2 lần |

- **Bản mới vẫn quá khó cho đôi "mới".** Kết quả 2/2 của Claude ở vòng 1 chỉ đúng với kiểu lái tốt nhất.
- Phần lớn cải thiện có vẻ đến từ map: trên map mới, lực cũ 4,3 và lực mới 3,75 lần thua mỗi km (5 đôi, mẫu nhỏ).
- Tốc độ quay ổn định, P1 trên P2: 24,1/7,1 · 20,0/13,5 · 16,9/21,3 độ mỗi giây ở 2 · 3 · 4 m/s.
- Chèo không máy ở bản mới đạt 1,8 m/s so với bờ, P1 có thể đi phần lớn màn 1 mà không cần P2. Chưa chạy thử trọn màn.

**Nguyên nhân thua.** Bản cũ, 144 mạng: F1 68, F5 67, F7 6, F2 3. Bản mới, 81 mạng: F5 42, F1 24, F2 8, F7 7.

1. Khoa văng ngay khi sốc từ 3 trở lên (`actions.mjs:334`), tương đương va hiệu dụng 2,5 m/s. 59 trong 68 ca F1 bản cũ xảy ra trong 3 giây từ lúc bám hoặc không kịp bám.
2. Mắc cạn nặng 1 giây là thua (`run.mjs:265`). Từ cảnh báo tới thua trung vị 2,2–2,8 giây.
3. Xoáy ở 361 m chiếm 4/11 lần thua đầu của bản mới.
4. Bến tập không dạy phanh, đẩy khỏi cát, cua gắt hay xoáy.

**Đính chính mục 3.** Claude đoán điểm nghẽn là Khoa không leo lại được ngoài trạm. Số đo này không ủng hộ: chỉ 9/68 ca F1 thuộc dạng đó. Bỏ hướng ấy, tập trung vào cú va.

### 6. Chỗ hai evaluator khác nhau, và chốt của Claude

| Điểm | Ý kiến | Chốt |
| :--- | :--- | :--- |
| Lực đẩy tới 230 | Claude giữ, evaluator hai hạ xuống 150–180 | Thử khoảng 180, miễn N3 vẫn đạt |
| Lực ngang 560 | Claude giữ và giảm tay đòn, evaluator hai để người thật thử, nếu lái quá tay thì xuống khoảng 480 | Giữ dạt ngang ≥ 0,7 m của N1, dev chọn cách giảm phần quay |
| Tay lái P2 ở ga thấp | Claude muốn thêm lực, evaluator hai muốn giữ nguyên P2 | Evaluator hai chưa đo ca P2 không bẻ lái. N4 vẫn là mức Chặn, dev chọn cách nào cũng được nếu N4 và N9 đạt |

### 7. Việc thêm cho dev

1. **Làm trong đợt này:** giảm độ gắt của xoáy 361 m ở màn 1, hoặc dời nó. Thêm vào Bến tập một cua gắt hơn, một lần phanh dừng và một lần đẩy khỏi cát. Lời khuyên tốc độ cho người mới nên khoảng 2–2,5 m/s thay cho 3–3,5.
2. **Chỉ đo trên bản sao, không đưa vào game:** ngưỡng Khoa văng 3 → 4, thời gian mắc cạn 1 → 4 giây, thêm trạm quanh 350 m ở màn 1. Báo số lần thua mỗi km của đôi "mới" và "khá", riêng từng thay đổi. Đây là luật thua và bố cục trạm, chủ dự án sẽ quyết định khi có số.

**N6 thay bằng:** đo bằng cả hai bộ người lái. Báo số lần thua mỗi km và chỗ thua đầu tiên theo từng loại đôi, không chỉ báo tỉ lệ về bến.

## Nhận xét vòng 2 của Claude · 2026-12-24 20:17

Đo trên bản chụp lúc 20:13 (`physics.mjs` 0A6953A6DD, `bot.mjs` CBE0AF5F0D, `levels.js` FA859A3BEF). Số dưới đây do Claude tự chạy.

| Mã | Kết quả tự đo | Đánh giá |
| :--- | :--- | :--- |
| N1 | Ngắm 60°, 2,5 · 3,5 · 4,5 m/s: quay 27,0 · 24,4 · 22,1°, dạt 0,78 · 0,81 · 0,85 m, trái phải đối xứng | Đạt |
| N2 | 1,06 · 0,86 · 0,74 | Đạt |
| N3 | 1,02 m/s so với nước | Đạt |
| N4 | 6 màn × 2 seed: đủ hai vai 12/12. P1 ngồi yên 0/12, chỉ chống 0/12, P2 không lái 0/12 | **Đạt** |
| N5 | Trong trình duyệt, 2,5 m/s: Bạn Máy lái +10° cùng phía suốt 4 giây, trước là −39° | Đạt |
| N6 | Claude tự chạy `novice.mjs`, trễ 0,25 giây, nhiễu ±6°, 3 seed × 3 lượt: Bến tập 3/3 ngay lượt đầu. Màn 1 qua trạm 735 m cả 9 lượt nhưng 0/3 về bến, cả 9 lượt mắc cạn ở 813–840 m | Đạt mức brief, vướng L3 |
| N7 | Dev báo 213/213, 89/89, 12/12. `bot.mjs` đã đổi (890993DDEE) trước khi Claude chạy test, nên kết quả của Claude thuộc bản 20:16: 213/213, 89/89, 12/12, mã không đổi trong lúc chạy. Vòng 3 phải chạy lại | Đạt trên bản 20:16 |
| N8 | Đã chơi cả hai ghế ở Bến tập. HUD và cảnh báo cát đúng. Có hai lỗi bên dưới | **Chưa đạt** |
| N9 | 1,41 · 1,50 · 1,64 | Đạt |

Ngắm chéo giờ có nhiều mức: 10°, 20° và 60° cho ba góc quay khác nhau. Màn 2–6 giữ nguyên trên 4 seed. Lý do giữ lực tới 230 thay cho 180 chấp nhận được, vì N4 đã chặn khả năng đi một mình trong phép thử.

### Phải sửa

**L1 · Bạn Máy cầm máy không biết người chèo đã buông tay (Quan trọng, chặn N8).** Tập một mình ở Bến tập, vai P1:

| Người chơi làm gì | Kết quả ở Bến tập |
| :--- | :--- |
| Ngồi yên từ đầu | Về bến |
| Chèo trái 1 giây rồi buông | Vỡ xuồng, F2 tại 84 m |
| Chèo trái 1,5 giây, phải 2,5 giây rồi buông | Mắc cạn, F5 tại 183 m |

Chạy lại bằng `node handoff-idle.mjs` trong `.motion-work/balance/`. Claude cũng gặp trong trình duyệt: sau khi buông chèo, Bạn Máy đổi lái qua lại từ −30 đến +40° trong 8 giây, xuồng vẫn chếch khoảng 33° rồi nằm trên cát ở mét 57. Nguyên nhân có thể là bộ giải vẫn tính như P1 sẽ chèo tiếp. Đề nghị: khi ghế kia là người thật, dự báo theo thao tác thật vừa thấy (không chèo thì lực bằng 0), hãm ga khi mũi chếch. Người mới hay dừng tay để đọc chữ, nên Bến tập phải chịu được. Bốn dòng P2 trong script không tính là lỗi, vì tay lái giả ở đó không hãm khi cập bến.

Đạt khi: ba ca P1 trên đều qua được Bến tập, với thời điểm chèo bắt đầu ở 5, 9, 15 và 25 giây, cả hai phía. N4 vẫn đạt.

**L2 · Bạn Máy cầm chèo sửa hướng quá ít khi người cầm máy trả lái (Quan trọng).** Trong trình duyệt, vai P2, Bến tập, 4,1–4,8 m/s: lái phải hết cỡ 2 giây rồi trả lái về gần giữa (−5 đến −8°). Mũi chếch 54–55° trong ba giây, bạn chèo chỉ quạt sửa một nhịp, xuồng vào cát ở mét 40. Mới thấy một lần, dev cần tái hiện. Mong đợi: bạn chèo quạt sửa liên tục khi mũi chếch quá 25° và người máy không còn bẻ về phía đó.

**L3 · Điểm nghẽn mới ngay sau trạm nghỉ màn 1 (Quan trọng, N6).** Trong bảng N6 của dev, 6/6 đôi "khá" có lượt đầu dừng trong khoảng 823–1.204 m, 5 đôi ở 823–865 m. Bộ của Claude cũng dừng ở 813–838 m. Chỗ đó cua từ R90 xuống R37,8 rồi R31, kèm dòng đẩy ngang 1,7 m/s ở 811–853 m, có seed thêm ba đá. Độ khó nhảy bậc ngay khi rời trạm. Đề nghị cho đoạn 765–865 m thành bước chuyển, ví dụ cua khoảng R50 và dòng ngang khoảng một nửa. Giữ cửa gắt 941 m. Đạt khi không đoạn 50 m nào chiếm quá 1/3 số lần thua đầu của đôi "khá".

### Việc nhỏ

- `changelogs.md` mới ghi Bến tập và HUD. Thiếu thay đổi lực chèo, lực lái theo nước, Bạn Máy và chặng đầu màn 1, kèm giá trị cũ và mới.
- Giữ trái liên tục 4 giây ở 2,5 m/s làm mũi quay 66° và còn quay tiếp sau khi đổi phía. Đúng vật lý, nhưng cần người thật xác nhận có dễ quay quá tay không. Chưa yêu cầu sửa.

### Ba đối chứng luật chơi

Số của dev cho thấy không phương án nào giúp rõ đôi "mới" (3,21–3,87 so với 3,57 lần thua mỗi km). Claude đồng ý **không đưa vào game** đợt này.

## Nhận xét vòng 3 của Claude · 2026-12-24 20:52

Bản chấm: `bot.mjs` E501A3A633, `physics.mjs` 0A6953A6DD, `levels.js` 41AD9F9143. Mã băm không đổi trước và sau khi chạy test. `run.mjs` và `actions.mjs` giống vòng 2, tức luật thua không đổi. Số dưới đây do Claude tự chạy.

**Kết luận: đạt N1–N9 trong mô phỏng và khi chơi một mình trên trình duyệt. Chưa có người mới thật chơi, chưa thử phòng hai người qua mạng.**

| Mã | Kết quả tự đo | Đánh giá |
| :--- | :--- | :--- |
| N1, N2, N3, N9 | Trùng số vòng 2, vật lý không đổi | Đạt |
| N4 | Đủ hai vai 12/12. P1 ngồi yên, P1 chỉ chống, P2 không lái đều 0/12 | Đạt |
| N4, đường chơi đơn thật | `bot.act` với P1 ngồi yên, màn 1–6 × 2 seed: 0/12, dừng ở 178–370 m | Đạt |
| N5 | Trình duyệt: Bạn Máy lái +10° cùng phía suốt lúc giữ chèo | Đạt |
| N6 | Màn 1, số lần thua mỗi km: đôi "mới" 3,03 (6 đôi, 0 về bến), đôi "khá" 2,56 (14 đôi, 4 về bến). Bản cũ 6,82 và 5,32 (6 đôi mỗi loại) | Đạt mức brief |
| N7 | 213/213, 89/89, 12/12, `game:test:balance` 25/25 | Đạt |
| N8 | Chơi một mình cả hai ghế ở Bến tập, console không có lỗi | Đạt, trừ phòng hai người |

**L1, đã sửa.** Ba ca P1 cũ đều qua. Trong trình duyệt, chèo trái 2 giây rồi buông: xuồng lệch xa nhất 5,8 m rồi tự về giữa sau khoảng 14 giây. Phép thử riêng `poke.mjs aim` (nhìn hướng sông, ngắm lệch ±15° hoặc ±35°, hay dừng tay): về bến 22/24. Bấm bừa mọi hướng thì 0/16, bản vòng 2 cũng 0/16. Đó không phải lỗi chặn.

**L2, đã sửa.** Bẻ 1–2 giây rồi trả lái, hai phía, 2,5 và 4 m/s: 8/8 không chạm cát. Bẻ 3 giây: 4/4 chạm cát nhưng xuồng không thua trong 30 giây. Trong trình duyệt, bạn chèo quạt sửa liên tục, mũi từ 46° về 8° trong khoảng 4 giây.

**L3, vừa chạm ngưỡng.** 14 đôi "khá", 12 điểm thua đầu: 1178, 1119, 850, 940, 120, 828, 824, 1194, 472, 120, 848, 121 m. Đoạn 824–850 m chiếm 4/12, đúng mức 1/3 cho phép. Bộ lái đơn giản vẫn dừng cả 9 lượt ở 831–887 m. Mét 120 chiếm 3/12. Không yêu cầu chỉnh thêm bằng mô phỏng. Nếu người thật cũng kẹt ở hai chỗ này thì sửa tiếp.

### Việc còn lại

1. **Dev:** khởi động lại server cổng 4200 của mình. Tiến trình mở từ 19:18, trước mã vòng 3, và nạp `room.mjs` một lần. Chơi một mình chạy trong trình duyệt nên đã là mã mới, còn phòng hai người vẫn chạy mã cũ. Sau đó thử một phòng hai tab và ghi kết quả.
2. **Dev:** giữ nguyên hằng số và luật chơi. Không commit khi chủ dự án chưa duyệt.
3. **Chủ dự án:** chơi thử với người thật, rồi quyết định commit.
