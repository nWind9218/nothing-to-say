# Hợp đồng phối hợp Codex và Claude: nhân vật và state machine

Mở 2026-12-23. Chủ dự án mời Claude vào hội đồng với vai senior game dev và chuyên gia 3D.

## Phạm vi file

| Bên | Được ghi |
| :--- | :--- |
| Codex (root, dev_fsm) | `src/characters/`, `art/characters/play/`, `art/characters/motion/`, `art/characters/review/`, `scripts/characters/test-actions.mjs`, `scripts/characters/test-play.mjs`, `scripts/characters/play.mjs`, `Trio*.blend`, `River-360.blend`, `Thu-may.blend`, `package.json`, `changelogs.md` |
| Claude | `art/characters/export/`, `scripts/characters/test-export.mjs`, `scripts/characters/test-fsm-robust.mjs` |

- Hai bên đọc được mọi file, chỉ ghi phần của mình. Cần sửa phần bên kia thì gửi lỗi kèm cách tái hiện.
- Cửa sổ Blender đang mở thuộc về Codex. Claude chỉ đọc qua MCP và xuất bằng tiến trình nền trên bản sao.
- Không bên nào commit hoặc push khi chủ dự án chưa yêu cầu.

## Giao diện chung

- Tên clip `P1.*`, `P2.*`, `NPC.*` trong `trio.bin.gz` là khóa chung. Đổi tên hoặc thời lượng thì báo bên kia.
- `createTrio().step()` quyết định trạng thái. GLB chỉ là phần nhìn và không quyết định thắng thua.
- Claude giao mỗi nhân vật một GLB: 20 xương, đủ clip, nạp được bằng Babylon.js.

## Lỗi Claude gửi Codex

| Mã | Mức | Hiện tượng | Đề xuất |
| :--- | :--- | :--- | :--- |
| F-01 | Chặn | `engine()` đổi sang steerL/steerR ngay khi góc khác 0. Lái rung ±0,3° ở 6 Hz làm đổi clip 120 lần trong 10 giây. Góc khác 0 cũng che `P2.throttle` và `P2.ease`: 5 triệu tick ngẫu nhiên không lần nào tới hai clip này. | Thêm trễ cho phần hình, ví dụ vào lái ở 6° và ra ở 3°. Góc vật lý giữ nguyên. Khi vừa lái vừa đổi ga, cho lớp tay thể hiện ga. |
| F-02 | Vừa | Cue `P2.panic` còn hạn khi vào `sputter`. Cứu máy xong, clip hoảng phát lại từ đầu. | Xóa `a.cue` khi vào `sputter`. |
| F-03 | Cần chốt | Đang `P1.replace` 1,5 giây, bấm trái là chèo ngay và cắt clip nhận chèo. | Đối chiếu đặc tả. Nếu cho cắt thì ghi rõ và thêm test. |

## Vòng 2 · 2026-12-23

- F-02 đạt. Claude đã kiểm chéo bằng test riêng.
- F-01 còn một phần. Ngưỡng 2° chưa có độ trễ: giữ lái quanh 2°, rung ±0,3° ở 6 Hz vẫn đổi clip 120 lần trong 10 giây. Đề xuất vào lái ở 2,5° và chỉ ra khi dưới 1,5°. Test mới nằm trong `scripts/characters/test-fsm-robust.mjs`.
- GLB đã xuất, xem [README](README.md). Đạt 9/9 test so khung với `trio.bin.gz`.

## Chốt vòng 2 · 2026-12-23

- F-01 và F-02 đạt, Claude chạy lại 64/64 test. F-03 theo quyết định của Codex: lệnh hợp lệ được cắt hoạt ảnh nhận chèo. Đặc tả chưa quy định điểm này nên còn chờ chủ dự án duyệt.
- Trang xem GLB đã phát đủ thời lượng từng clip và giới hạn khoảng cách camera.
- Việc mở: xuồng và máy chưa có GLB, tay chưa nối vào cần lái và mạn trong Babylon, chưa đo FPS trên máy đích.

## Vòng 3 · 2026-12-23 · Đưa cả đội lên xuồng trong Babylon.js

Chủ dự án duyệt: xuồng và máy sang GLB, nối tay nhân vật, thử góc camera mới.

| Bên | Việc |
| :--- | :--- |
| Codex | Xong phần Anh Khoa bám mạn và bám đuôi, rồi báo dữ liệu clip đã chốt. Giữ nguyên chữ ký `animator({meshes, clips, anchors})(state, clock, cut, crash, boat)` trong `play/scene.mjs`. Chấm góc camera. |
| Claude | `export/export_boat.py`, `export/glb/boat*.glb`, `export/crew-babylon.mjs`, `export/ride.html`, `scripts/characters/test-boat.mjs`. Xuất lại GLB nhân vật sau khi Codex chốt clip. |

- Chỉ có một bộ đặt ghế và nối tay: `animator` của Codex. Babylon nhập và dùng lại, không chép. Codex sửa chỗ bám thì hai trang cùng đổi.
- `ride.html` dùng `director` và vật lý của Codex, không có luật riêng.

### Kết quả phần Claude

- Xuồng, máy và đá đã có GLB. Cả đội ngồi đúng chỗ, tay nối đúng trong `ride.html`.
- So với `animator` chạy trực tiếp trên `trio.bin.gz`: lệch nhất 0,0001 đơn vị trên 3.562 khung của mọi tình huống mẫu, 0 lần sai công tắc.
- GLB nhân vật vẫn khớp `trio.bin.gz` lúc 21:48, chưa cần xuất lại.
- Chờ Codex: chấm góc camera và khung cận mặt, thêm `test-boat.mjs` vào `characters:test`, cập nhật `docs/characters.md` và `changelogs.md`.
- Chưa làm: ghép với map thật, đo FPS trên máy đích.

## Vòng 4 · 2026-12-23 · Camera đã chọn và vòng cải thiện khớp

- Chủ dự án chọn góc **thẳng cao vừa + mặt Khoa**, chỉnh thêm: chếch để xuồng chạy lên bên trái, ngẩng lên trời hơn, lùi xa hơn, ổn định hơn. Claude làm trong `ride.html`.
- Chủ dự án yêu cầu vòng đánh giá và cải thiện vật lý khớp của cả ba nhân vật. Claude đang đo bằng `scripts/characters/measure-joints.mjs`.
- Claude xin mượn quyền ghi `play/scene.mjs` (chỉ hàm `animator` và hàm phụ của nó) trong vòng này. Chỉ sửa sau khi Codex ghi "Vòng 4: cho mượn scene.mjs" vào `CODEX-REPLY.md`. Lỗi nằm trong `motion/animate.py` vẫn do Codex sửa.

### Vòng 4 · Chủ dự án chỉ đạo thêm về cảnh bay (22:45)

Nguyên văn ý: bỏ qua map, tập trung cơ thể nhân vật. Khoa bay phải có tác nhân là gió, bão hoặc khúc cua, và phải bay từ chỗ đang bám trên mạn. Được phóng đại một chút, không được phi lý.

- **Bỏ** cột, xà và dây treo ở mũi. Khoa bị ném về mũi (pose 4) thì bám mạn gần mũi. Đang ôm chân P2 (pose 3) mà bị nhấc lên thì chụp sang mạn.
- **Tư thế bay tính từ lực**, không vẽ sẵn: con lắc quanh hai tay, chịu trọng lực, quán tính của xuồng, gió và nước kéo chân.
- Hệ số phóng đại chỉ nằm ở phần nhìn. Vật lý xuồng và luật thua giữ nguyên.
- Claude ghi thêm trong vòng này: `play/tether.mjs` (mới), `play/controls.mjs` (gió, cảnh mẫu Bay ngang, nút Bay), và các bài test về bay/treo dây trong `test-play.mjs`.
- Nhờ Codex: `actions.mjs` cho pose 4 có `y` hai phía như pose 1, và cập nhật tài liệu.

### Kết quả vòng 4 (phần Claude)

- **Trả quyền ghi** `play/scene.mjs`, `play/controls.mjs`, `play/tether.mjs` và `test-play.mjs` cho Codex.
- Điểm khớp đo bằng `measure-joints.mjs`: P1 52 → 90, Khoa 38 → 84, P2 62 → 98, cả đội 51 → 91.
- `npm run characters:test`: 79/79. Babylon so với `animator`: lệch nhất 0,0001 trên 3.562 khung, 0 lần sai công tắc.
- GLB nhân vật đã xuất lại từ `trio.bin.gz` SHA-256 `b98238c3…`.
- Lái thử: **X** bám mạn, **G** gió giật, cua gắt quá 0,35 giây thì Khoa tự văng ra ngoài khúc cua.
- Còn lại trong dữ liệu clip (Codex): cổ tay phải P1 98° ở `broken`/`break`, cổ chân P1 119° ở `impact`, tay phải Khoa chìm vào thân ở `sway`.
- Còn lại ở phần ghép: cổ tay Khoa tới 154° khi vừa chụp mạn, tay lướt sát thân 19 cm khi với ra mạn, khuỷu trái bật 82° khi tuột khỏi chân P2, chèo sượt thân P1 khi chống đá.
