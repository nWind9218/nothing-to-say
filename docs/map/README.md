# Thiết Kế & Cấu Hình Map Chiến Dịch — v0.9 Final

Thư mục này tổng hợp toàn bộ tài liệu thiết kế, đặc tả cơ chế, lộ trình chiến dịch 6 màn (`12 km`), hướng dẫn tích hợp sinh bản đồ theo Seed và hồ sơ kiểm định cho gói cấu hình bản đồ **v0.9 Final** của **Nothing to Say** (*Hai Người Một Xuồng*).

Bản chốt **v0.9 Final** đã vượt qua kiểm định tự động `500/500` seed (`3.000` màn, `0` lỗi) và đạt **`9,80 / 10`** từ Hội đồng 3 giám khảo độc lập. Các số này thuộc mốc v0.9.

Trong đợt cân bằng ngày 2026-12-24, màn 1 có chặng làm quen tới trạm `735–765 m`. Sau trạm, cua dịu hơn trong 100 m đầu và dòng ngang tăng dần qua hai đoạn tới mét 915. Hai cặp phao mềm giúp tập đổi hướng trước cửa gắt `941 m`. Xem thông số và lý do thay đổi trong [Đặc tả chặng đầu màn 1](mechanics-and-parameters.md#chặng-làm-quen-và-đoạn-chuyển-màn-1).

![Tổng quan 6 tuyến sông chiến dịch v0.9](assets/six-river-routes-v09.png)

*Sơ đồ lịch sử của mốc v0.9, dùng đối chiếu tuyến gốc. Hình học và mốc vật cản hiện hành lấy từ bộ sinh bản đồ.*

---

## Mục lục tài liệu

### Tài liệu hiện hành (`active`)

| Tài liệu | Nội dung chính |
| :--- | :--- |
| [Đặc tả cơ chế, thông số sông & Combo Domino](mechanics-and-parameters.md) | Hệ tọa độ `(s, y)`, bảng kích thước 6 màn, cấu hình chặng đầu màn 1, danh mục 21 `feature.type` và các chuỗi Combo Domino. |
| [Hướng dẫn tích hợp Seed & Checkpoint Respawn](seed-checkpoint-respawn.md) | Hợp đồng API `MAP_DATA.buildCampaign(seed)`, chiến lược sinh Seed không trùng khi chết và hồi sinh tại trạm nghỉ, mã mẫu JS/TS và đồng bộ co-op. |

### Hồ sơ chỉ đạo & truy vết lịch sử (`history/`)

| Tài liệu | Mục đích |
| :--- | :--- |
| [Tổng quan tiến hóa v0.5 → v0.9](overview.md) | Lịch sử nâng cấp v0.5 → v0.7 → v0.8 → v0.9, hình học gốc và kết quả kiểm định ở từng mốc. |
| [Chỉ đạo thiết kế chiến dịch (v0.7 → v0.9)](history/campaign-brief.md) | Ghi nhận đầy đủ các chỉ đạo thiết kế của chủ dự án qua từng mốc v0.7, v0.8, v0.9 cùng các hợp đồng an toàn bắt buộc. |
| [Nhật ký đánh giá Hội đồng 3 giám khảo](history/council-review-log.md) | Kết quả chấm điểm, phát hiện và khắc phục qua các vòng v0.6 → v0.7 (`9,63`) → v0.8 (`9,63`) → v0.9 (`9,80`). |
| [Trích xuất đặc tả gốc Tab 5 (v0.5)](history/source-spec-tab5-v05.md) | Bản trích xuất Tab 5 v0.5 dùng để đối chiếu quy tắc cơ chế gốc và truy vết các xung đột thiết kế (bố cục cũ đã được thay bằng v0.9). |

---

## Liên kết nhanh tới mã nguồn & dữ liệu map

| Đường dẫn | Vai trò |
| :--- | :--- |
| [`src/map/levels.js`](../../src/map/levels.js) | **[CHÍNH]** Bộ sinh chiến dịch xác định theo Seed (`globalThis.MAP_DATA`, `MAP_DATA.buildCampaign(seed)`). |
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
4. **Tra cứu 21 cơ chế & thông số lòng sông:** Xem [Đặc tả cơ chế, thông số sông & Combo Domino](mechanics-and-parameters.md).

---

## Lệnh build & kiểm định tự động

Chạy từ thư mục gốc của kho mã (yêu cầu Node.js `>= 18`):

```bash
# Biên dịch lại src/map/levels.js từ xương sống v09-spines-domino.json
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
