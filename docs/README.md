# Nguồn tài liệu của Nothing to Say

Danh mục này là nơi kiểm tra nguồn nào còn hiệu lực. Các mục `active` là nguồn chuẩn cho thiết kế, triển khai và kiểm thử, trong phạm vi nêu ở từng mục. Các mục `deprecated` được lưu trong danh mục để truy vết và phải được bỏ qua khi tra cứu nội dung.

Tiến độ từng phần xem tại [Trạng thái: đã có và chưa có](STATUS.md).

## Nguồn đã đăng ký

| Tài liệu | Trạng thái | Phạm vi |
| :--- | :---: | :--- |
| [Chuyển động và phản hồi khi chơi hai người](coop-gdd.md) | `active` | Từ 26/12/2026, xem hai sơ đồ trạng thái, hướng quạt, gãy chèo, sức kéo dây, mặt nước và cấp xoáy. Đối chiếu [hướng dẫn](huong-dan-choi.md), [bộ đo dây](../src/characters/starter.mjs), [nhịp Blender](../art/characters/motion/action_curves.py), [vật nổi](../web/float-contact.mjs) và [xoáy](../src/environment/obstacles/vortex.js). |
| Tư thế P2 giữ cần bằng tay trái khi kéo dây và hình bàn tay trong ảnh thử cũ | `deprecated` | Từ 26/12/2026, tư thế này làm tay vắt qua người và cổ tay gập ngược. Thay bằng [chuyển động hai ghế](game.md#chuyển-động-nhân-vật) và [kiểm thử tư thế](../scripts/characters/test-game-motion.mjs). Ảnh vẫn minh họa được thanh lực và số nấc. |
| Chèo một bên, quạt bằng nón, nhận nhiều nấc từ một lần rê, vị trí dạt tức thời và viền xoáy nét đứt trong bản chơi trước | `deprecated` | Từ 26/12/2026, những phần trình diễn này dễ gây hiểu nhầm mạn chèo, lực kéo và bán kính nguy hiểm. Thay bằng [GDD](coop-gdd.md) và [sổ tay](../web/field-guide.html). Giữ luật vật lý về xoáy, độ bền xuồng và điều kiện gãy chèo. Cảnh mẫu hoạt ảnh riêng không thay cho bản chơi. |
| [Sổ tay chơi thử hai người](../web/field-guide.html) | `active` | Từ `2026-12-26` hướng dẫn gỡ đuôi mắc chéo, phân vai, phao khởi động, phản ứng vật nổi, con trỏ, cơ sở nghiên cứu và phiếu quan sát. [Số đo theo seed](../web/review/opening.js) lấy từ [phép thử đoạn đầu](../scripts/game/probe-opening.mjs). |
| [GDD và máy trạng thái co-op](coop-gdd.md) | `active` | Bản cập nhật `2026-12-26` ưu tiên cho quyền điều hướng và điều tốc, nhịp phao, lực, Bạn Máy, cấp xoáy theo chặng, điều kiện F3/F7, phản hồi và sao. Xem [luật chạy](../src/game/encounters.mjs) và [lực máy, lái](../src/game/propulsion.mjs). |
| Công thức chia lực máy theo góc lái, gợi ý hạ chân vịt nhấp ga khi chỉ đuôi mắc, đoạn đầu chờ đến 194 m mới có bài phao phối hợp của bản 25/12 | `deprecated` | Từ `2026-12-26`, thay các phần này bằng [GDD](coop-gdd.md), [hướng dẫn](huong-dan-choi.md) và [phao khởi động](map/mechanics-and-parameters.md#phao-đổi-nhịp-màn-1). Lực máy cũ góp mômen khi lái, nhấp ga không đủ gỡ nhiều tư thế và bài phối hợp xuất hiện muộn. Các quy tắc khác tiếp tục có hiệu lực. |
| [Cơ sở thiết kế và đề cương chơi thử](coop-research.md) | `active` | Phương pháp nghiên cứu và phép thử. Các ngưỡng chơi thử là đề xuất của đội thiết kế. |
| [Bản cập nhật tương tác](../web/update.html) | `active` | Phát lại mô phỏng, đối chiếu kết quả và phiếu nghiệm thu. Dữ liệu kiểm chứng nằm ở [hai vai](bench/roles-after.json) và [đường sông](bench/course-after.json). Hai tệp `*-before.json` chỉ làm đối chứng lịch sử trong cùng phép đo. |
| Phân vai, lực chèo và trợ lái của bản chơi ngày 24/12, luật kẹt 8 giây và lõi chung của v0.5 và Map v0.9, phao chỉ dẫn và sao màn 1 cũ | `deprecated` | Ngừng dùng từ `2026-12-25` vì luật cũ cho phép hai ghế làm thay việc của nhau và mọi lõi đều gây thua tức thì. Thay các phần này bằng [GDD co-op](coop-gdd.md), [bản chơi](game.md) và [thông số sông](map/mechanics-and-parameters.md). Tài liệu hoạt ảnh chỉ mô tả bộ thử nhân vật riêng. |
| [Đặc tả kỹ thuật game lái thuyền 2 người](https://claude.ai/artifact/7hv9U1bXA6wGgfki6GLBX2#3e16bfed-8179) | `active` | Nguồn chính cho cơ chế điều khiển hai vai, vật lý xuồng/nhiệt/khách và các quy tắc nền của game (mốc v0.5). Loại trừ phạm vi GDD co-op, bố cục 6 màn, bảng tọa độ Tab 5.8 và các thông số đã được thay thế. |
| Lực chèo và lực lái khi chân vịt nhúng của v0.5 | `deprecated` | Từ `2026-12-24`, dùng [bản chơi](game.md#lực-và-phối-hợp-hai-vai) và [nhân vật](characters.md) để tính lực tiến, ngang, hãm, tay đòn mái chèo và tải nước ở chân vịt. Các giá trị của lần thay thế này đã được cập nhật lần nữa trong GDD ngày 25/12. |
| Cấu hình gốc chặng đầu màn 1 đến trước cửa 941 m | `deprecated` | Từ `2026-12-24`, thay riêng các thông số đã liệt kê trong [chặng làm quen và đoạn chuyển](map/mechanics-and-parameters.md#chặng-làm-quen-và-đoạn-chuyển-màn-1) vì độ khó tăng đột ngột khi rời Bến tập và trạm đầu. Các quy tắc khác của Map tiếp tục có hiệu lực. |
| [Thuật ngữ game lái xuồng](https://claude.ai/artifact/SnEaGUps3MdtnwmmBKUWwK#sec-songcon) | `active` | Sổ tay, thuật ngữ và mô phỏng thử. Các con số minh họa là điểm xuất phát để chơi thử. Dùng đặc tả kỹ thuật và gói Map v0.9 để đối chiếu quy tắc. |
| [Tài liệu thiết kế & cấu hình Map v0.9 Final](map/README.md) | `active` | Cổng tài liệu chuẩn cho chiến dịch 6 màn (`12 km`), lộ trình tiến hóa v0.5 → v0.9, sơ đồ 6 tuyến sông và liên kết tới bộ sinh map. |
| [Đặc tả cơ chế, thông số sông & Combo Domino v0.9](map/mechanics-and-parameters.md) | `active` | Nguồn chuẩn, gồm cập nhật dòng nước v0.10 (`2026-12-24`), cho hệ tọa độ `(s, y)`, mặt cắt sông siêu hẹp `~14 m / 10 m / 16–17 m`, cát nông `1,5 m`, `10` trạm nghỉ, `18` xoáy R16, 19 loại `feature.type`, chuỗi Combo Domino và quy tắc an toàn. |
| [Hướng dẫn tích hợp Seed & Checkpoint Respawn](map/seed-checkpoint-respawn.md) | `active` | Hợp đồng API `MAP_DATA.buildCampaign(seed)` và quy trình đổi Seed không trùng lặp khi người chơi chết và hồi sinh tại trạm nghỉ (bao gồm đồng bộ co-op). |
| [Bộ sinh chiến dịch Map v0.9 (`src/map/levels.js`)](../src/map/levels.js) | `active` | Nguồn mã thực thi chuẩn sinh dữ liệu 6 màn theo Seed xác định (`mulberry32`), kèm ảnh chụp tĩnh tại [`map-config-snapshot.json`](../src/map/data/map-config-snapshot.json) và dữ liệu xương sống [`v09-spines-domino.json`](../src/map/data/v09-spines-domino.json). |
| [Gói khung cảnh Rạch dừa Bến Tre v1.0.0](../src/environment/README.md) | `active` | Nguồn chuẩn cho phần nhìn của map và 20 vật cản đã chốt ngày `2026-12-24`: mã dựng hình, `.glb`, manifest và API nhúng. Màu, hình cấp xoáy và phao nhịp trong game theo GDD co-op. Các GLB tĩnh không chứa trạng thái động. |
| [Bản chơi hai người trên trình duyệt](game.md) | `active` | Cách chạy, điều khiển, sơ đồ mã, số đo và các điểm còn khác đặc tả v0.5. |
| [Hướng dẫn chơi](huong-dan-choi.md) | `active` | Mở game, chọn vai, điều khiển và tính sao. |
| [Tài nguyên nhân vật](../art/characters/README.md) | `active` | Nguồn Blender, GLB và phim mẫu đi kèm bản clone. |
| [Brief cân bằng hai vai và độ khó cho người mới](../src/game/BALANCE-BRIEF.md) | `deprecated` | Từ `2026-12-25`, tiêu chí chèo tự tiến và P2 trợ lái xung đột với quyền riêng từng ghế. Thay bằng [GDD và tiêu chí thử co-op](coop-gdd.md). |
| [Đạo cụ trên sông](../art/props/README.md) | `deprecated` | **Ngừng dùng trong bản chơi từ `2026-12-24`.** Thay bằng [gói khung cảnh](../src/environment/README.md) mà chủ dự án đã chốt. Giữ lại để truy vết. Phạm vi cũ: Hướng dẫn dựng 15 GLB, hệ trục, nút động vật và kiểm tra hình học. Luật chơi theo đặc tả v0.5 và Map v0.9. |
| [Bến tập và phim thử nhân vật](characters.md) | `active` | Hướng dẫn lái thử, đo khớp, dựng cảnh Blender và đọc phim trên sông thẳng. Phần bám mạn và bay ngang dùng bản vòng 4. Cảnh dây treo trong phim 360° cũ chỉ dùng đối chiếu lịch sử. Quy tắc chơi tiếp tục theo đặc tả kỹ thuật và Map v0.9. |
| [Bản lưu trữ tọa độ Tab 5.8 v0.5 (`src/map/archive/levels-source-v05.js`)](../src/map/archive/levels-source-v05.js) | `deprecated` | **Ngừng dùng từ `2026-12-23`.** Phạm vi bị thay thế: toàn bộ bố cục 6 màn ngắn (`600–900 m`) chia cơ chế theo màn của v0.5. Lý do: chủ dự án chỉ đạo mở rộng chiến dịch `12 km`, trộn ngẫu nhiên theo Seed và thu hẹp sông (v0.7 → v0.9). Kế nhiệm: [`src/map/levels.js`](../src/map/levels.js). |
| [Trích xuất đặc tả gốc Tab 5 (v0.5)](map/history/source-spec-tab5-v05.md) | `deprecated` | **Ngừng dùng cho thiết kế bố cục từ `2026-12-23`.** Chỉ giữ lại để truy vết lịch sử quy tắc gốc Tab 5 và bảng xung đột. Kế nhiệm cho thiết kế map: [Đặc tả cơ chế & thông số v0.9](map/mechanics-and-parameters.md). |

## Tài liệu lịch sử & kiểm định (tham khảo truy vết)

- [Kiểm chứng vật lý xuồng](physics/boat-physics-evidence.md) (kết quả đo ngày `2026-12-24`, chưa phải nguồn chuẩn)
- [Tổng quan tiến hóa v0.5 → v0.9](map/overview.md)
- [Chỉ đạo thiết kế chiến dịch (v0.7 → v0.9)](map/history/campaign-brief.md)
- [Nhật ký đánh giá Hội đồng 3 giám khảo](map/history/council-review-log.md)

## Duy trì danh mục

- Khi thêm tài liệu được tin dùng, ghi liên kết, trạng thái `active` và phạm vi áp dụng.
- Khi một nguồn mất hiệu lực, giữ mục cũ với trạng thái `deprecated`. Ghi ngày, lý do và liên kết tới nguồn thay thế nếu có. Nếu chỉ một phần bị thay thế, ghi rõ phạm vi ngừng dùng và giữ các phần còn hiệu lực qua mục riêng hoặc tài liệu kế nhiệm.
- Ghi các chuyển đổi trạng thái vào [changelogs.md](../changelogs.md).
