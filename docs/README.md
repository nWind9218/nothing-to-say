# Nguồn tài liệu của Nothing to Say

Danh mục này là nơi kiểm tra nguồn nào còn hiệu lực. Các mục `active` là nguồn chuẩn cho thiết kế, triển khai và kiểm thử, trong phạm vi nêu ở từng mục. Các mục `deprecated` được lưu trong danh mục để truy vết và phải được bỏ qua khi tra cứu nội dung.

Tiến độ từng phần xem tại [Trạng thái: đã có và chưa có](STATUS.md).

## Nguồn đã đăng ký

| Tài liệu | Trạng thái | Phạm vi |
| :--- | :---: | :--- |
| [Đặc tả kỹ thuật game lái thuyền 2 người](https://claude.ai/artifact/7hv9U1bXA6wGgfki6GLBX2#3e16bfed-8179) | `active` | Nguồn chính cho cơ chế điều khiển hai vai, vật lý xuồng/nhiệt/khách và các quy tắc nền của game (mốc v0.5). **Lưu ý:** phần bố cục 6 màn chơi và bảng tọa độ Tab 5.8 đã được thay thế bởi gói cấu hình Map v0.9 bên dưới. |
| [Thuật ngữ game lái xuồng](https://claude.ai/artifact/SnEaGUps3MdtnwmmBKUWwK#sec-songcon) | `active` | Sổ tay, thuật ngữ và mô phỏng thử. Các con số minh họa là điểm xuất phát để chơi thử. Dùng đặc tả kỹ thuật và gói Map v0.9 để đối chiếu quy tắc. |
| [Tài liệu thiết kế & cấu hình Map v0.9 Final](map/README.md) | `active` | Cổng tài liệu chuẩn cho chiến dịch 6 màn (`12 km`), lộ trình tiến hóa v0.5 → v0.9, sơ đồ 6 tuyến sông và liên kết tới bộ sinh map. |
| [Đặc tả cơ chế, thông số sông & Combo Domino v0.9](map/mechanics-and-parameters.md) | `active` | Nguồn chuẩn, gồm cập nhật dòng nước v0.10 (`2026-12-24`), cho hệ tọa độ `(s, y)`, mặt cắt sông siêu hẹp `~14 m / 10 m / 16–17 m`, cát nông `1,5 m`, `10` trạm nghỉ, `18` xoáy R16, 21 loại `feature.type`, chuỗi Combo Domino và quy tắc an toàn. |
| [Hướng dẫn tích hợp Seed & Checkpoint Respawn](map/seed-checkpoint-respawn.md) | `active` | Hợp đồng API `MAP_DATA.buildCampaign(seed)` và quy trình đổi Seed không trùng lặp khi người chơi chết và hồi sinh tại trạm nghỉ (bao gồm đồng bộ co-op). |
| [Bộ sinh chiến dịch Map v0.9 (`src/map/levels.js`)](../src/map/levels.js) | `active` | Nguồn mã thực thi chuẩn sinh dữ liệu 6 màn theo Seed xác định (`mulberry32`), kèm ảnh chụp tĩnh tại [`map-config-snapshot.json`](../src/map/data/map-config-snapshot.json) và dữ liệu xương sống [`v09-spines-domino.json`](../src/map/data/v09-spines-domino.json). |
| [Gói khung cảnh Rạch dừa Bến Tre v1.0.0](../src/environment/README.md) | `active` | Nguồn chuẩn cho phần nhìn của map và 20 vật cản đã chốt ngày `2026-12-24`: mã dựng hình, `.glb`, manifest và API nhúng. Thông số gameplay vẫn theo đặc tả v0.9 ở trên. |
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
