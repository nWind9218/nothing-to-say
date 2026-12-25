# Thiết Kế & Cấu Hình Map Chiến Dịch — v0.9 Final

Thư mục này tổng hợp toàn bộ tài liệu thiết kế, đặc tả cơ chế, lộ trình chiến dịch 6 màn (`12 km`), hướng dẫn tích hợp sinh bản đồ theo Seed và hồ sơ kiểm định cho gói cấu hình bản đồ **v0.9 Final** của **Nothing to Say** (*Hai Người Một Xuồng*).

Bản chốt **v0.9 Final** đã vượt qua kiểm định tự động `500/500` seed (`3.000` màn, `0` lỗi) và đạt **`9,80 / 10`** từ Hội đồng 3 giám khảo độc lập. Các số này thuộc mốc v0.9.

**Cập nhật ngày 25/12/2026.** Chiến dịch giữ nguyên 6 tuyến sông và 10 trạm. [18 xoáy trong 16 chặng](mechanics-and-parameters.md#xoáy-theo-chặng) dùng bốn cấp Chill, Vừa, Lớn và Tử thần. Đổi seed khi hồi sinh giữ nguyên cấp và vị trí từng xoáy. Chuỗi chướng ngại phía sau có thể đổi.

Từ ngày 26/12/2026, [chặng đầu màn 1](mechanics-and-parameters.md#chặng-làm-quen-và-đoạn-chuyển-màn-1) có cặp khởi động ở `42–54 m` để P1 đổi làn và P2 đổi tốc độ trước mối nguy đầu tiên. Ba sao vẫn cần đạt trọn ít nhất một trong [hai cặp tính điểm](mechanics-and-parameters.md#phao-đổi-nhịp-màn-1) ở `194–206 m` và `528–540 m`. Giữa hai cặp này, xoáy Chill ở `361 m` cho đội cơ hội lấy thêm đà.

Đoạn chuyển sau trạm `735–765 m` giữ cấu hình ngày 24/12/2026. Cua dịu hơn trong 100 m đầu và dòng ngang tăng dần tới mét 915, trước cửa đá `941 m`.

![Tổng quan 6 tuyến sông chiến dịch v0.9](assets/six-river-routes-v09.png)

*Sơ đồ lịch sử của mốc v0.9, dùng đối chiếu tuyến gốc. Hình học và mốc vật cản hiện hành lấy từ bộ sinh bản đồ.*

---

## Mục lục tài liệu

### Tài liệu hiện hành (`active`)

| Tài liệu | Nội dung chính |
| :--- | :--- |
| [Đặc tả cơ chế, thông số sông & Combo Domino](mechanics-and-parameters.md) | Hệ tọa độ `(s, y)`, kích thước 6 màn, 19 loại `feature.type`, điều kiện qua phao, vận tốc và giới hạn thời gian của xoáy, các chuỗi Combo Domino. |
| [GDD phối hợp hai vai](../coop-gdd.md) | Phân vai, chuyển trạng thái khi tương tác và điều kiện thắng thua. |
| [Hướng dẫn tích hợp Seed & Checkpoint Respawn](seed-checkpoint-respawn.md) | Hợp đồng API `MAP_DATA.buildCampaign(seed)`, chiến lược sinh Seed không trùng khi chết và hồi sinh tại trạm nghỉ, mã mẫu JS/TS và đồng bộ co-op. |

### Hồ sơ chỉ đạo & truy vết lịch sử (`history/`)

| Tài liệu | Mục đích |
| :--- | :--- |
| [Tổng quan tiến hóa v0.5 → v0.9](overview.md) | Lịch sử nâng cấp v0.5 → v0.7 → v0.8 → v0.9, hình học gốc và kết quả kiểm định ở từng mốc. |
| [Chỉ đạo thiết kế chiến dịch (v0.7 → v0.9)](history/campaign-brief.md) | Ghi nhận đầy đủ các chỉ đạo thiết kế của chủ dự án qua từng mốc v0.7, v0.8, v0.9 cùng các hợp đồng an toàn bắt buộc. |
| [Nhật ký đánh giá Hội đồng 3 giám khảo](history/council-review-log.md) | Kết quả chấm điểm, phát hiện và khắc phục qua các vòng v0.6 → v0.7 (`9,63`) → v0.8 (`9,63`) → v0.9 (`9,80`). |
| [Trích xuất đặc tả gốc Tab 5 (v0.5)](history/source-spec-tab5-v05.md) | `deprecated` từ 23/12/2026. Chỉ giữ để truy vết. Bố cục hiện hành theo [bộ sinh chiến dịch](../../src/map/levels.js). |

---

## Liên kết nhanh tới mã nguồn & dữ liệu map

| Đường dẫn | Vai trò |
| :--- | :--- |
| [`src/map/levels.js`](../../src/map/levels.js) | **[CHÍNH]** Bộ sinh chiến dịch xác định theo Seed (`globalThis.MAP_DATA`, `MAP_DATA.buildCampaign(seed)`). |
| [`src/game/encounters.mjs`](../../src/game/encounters.mjs) | Bảng `STAGES` theo màn và chặng, các ngưỡng vùng xoáy, trạng thái tương tác và dải tốc độ cho từng hàng phao. |
| [`scripts/map/build-levels.mjs`](../../scripts/map/build-levels.mjs) | Ghép dữ liệu tuyến với bảng xoáy để xuất `levels.js` chạy độc lập trên trình duyệt. |
| [`src/map/scene.js`](../../src/map/scene.js) | Module dựng cảnh minh họa 3D Babylon.js & các hàm toán học trục sông (`_path`, `_widthAt`, `_bypassEval`). |
| [`src/map/data/v09-spines-domino.json`](../../src/map/data/v09-spines-domino.json) | Dữ liệu xương sống làm đầu vào bộ sinh cho 6 tuyến sông v0.9. Bộ sinh áp dụng thêm cấu hình cân bằng màn 1. |
| [`src/map/data/map-config-snapshot.json`](../../src/map/data/map-config-snapshot.json) | Bản xuất JSON tĩnh của Seed mặc định `#20261223`. |
| [`src/map/archive/levels-source-v05.js`](../../src/map/archive/levels-source-v05.js) | Bản lưu trữ nguyên bản tọa độ v0.5 (`deprecated` — chỉ để đối chiếu lịch sử). |

---

## Bắt đầu nhanh cho đội gameplay / giao diện

1. **Nạp bộ sinh bản đồ:** Nhúng [`src/map/levels.js`](../../src/map/levels.js) (khởi tạo `globalThis.MAP_DATA` / `window.MAP_DATA` với Seed mặc định `#20261223`) hoặc đọc JSON tĩnh từ [`src/map/data/map-config-snapshot.json`](../../src/map/data/map-config-snapshot.json).
2. **Sinh chiến dịch theo Seed bất kỳ (`1 .. 99_999_998`):**
   ```js
   const campaign = window.MAP_DATA.buildCampaign(seedNumber);
   const level = campaign.levels.find((l) => l.id === currentLevelId);
   ```
3. **Tích hợp đổi Seed khi chết & hồi sinh tại Checkpoint:** Xem chi tiết tại [Hướng dẫn tích hợp Seed & Checkpoint Respawn](seed-checkpoint-respawn.md).
4. **Đọc luật tương tác** trong [đặc tả bản đồ](mechanics-and-parameters.md). `feature.params` của xoáy có vận tốc và giới hạn thời gian từng chặng. Dùng `rhythmRows(level)` từ [`encounters.mjs`](../../src/game/encounters.mjs) để lấy làn và tốc độ của phao đầu màn 1.

---

## Lệnh build & kiểm định tự động

Chạy từ thư mục gốc của kho mã với Node.js `>= 18`. Khi chỉnh bảng `STAGES`, tên cấp hoặc bán kính xoáy trong `encounters.mjs`, chạy `npm run map:rebuild` để đồng bộ bộ sinh và ảnh chụp tĩnh. Bộ kiểm tra so khớp từng xoáy với luật chơi tính theo vị trí trên sông.

```bash
# Biên dịch lại src/map/levels.js từ v09-spines-domino.json và bảng xoáy
npm run map:build

# Xuất lại ảnh chụp tĩnh src/map/data/map-config-snapshot.json (Seed mặc định)
npm run map:snapshot

# Kiểm định tự động 50 seed + đa dạng chéo 15 seed (luật an toàn, đơn điệu, thời lượng)
npm run map:validate

# Chạy trọn chuỗi build -> snapshot -> validate
npm run map:rebuild

# Kiểm định hình học 3D bằng Babylon.js NullEngine (yêu cầu cài babylonjs hoặc đặt BABYLON_PATH)
npm run map:check-geometry
```
