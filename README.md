# Nothing to Say (*Hai Người Một Xuồng*)

Dự án game co-op lái xuồng hai người. Kho mã hiện có dữ liệu chiến dịch 6 màn (`12 km`, bố cục v0.9, dòng nước v0.10), mô phỏng vật lý xuồng, và template khung cảnh 3D Rạch dừa Bến Tre với 20 vật cản. Chưa phải game chơi được.

**Xem trước: [đã có gì và chưa có gì](docs/STATUS.md).**

![Tổng quan 6 tuyến sông chiến dịch v0.9](docs/map/assets/six-river-routes-v09.png)

---

## Cấu trúc kho mã

```text
nothing-to-say/
├── README.md                                  # Tổng quan dự án & hướng dẫn nhanh
├── AGENTS.md                                  # Quy chuẩn làm việc cho coding agent
├── changelogs.md                              # Lịch sử phát triển & các mốc phiên bản
├── package.json                               # Khai báo lệnh build & kiểm định map
├── docs/
│   ├── README.md                              # Danh mục nguồn tài liệu (active / deprecated)
│   ├── STATUS.md                              # Đã có gì, chưa có gì
│   ├── physics/                               # Báo cáo kiểm chứng vật lý
│   └── map/
│       ├── README.md                          # Cổng tài liệu thiết kế Map v0.9 Final
│       ├── overview.md                        # Tiến hóa v0.5 -> v0.9 & kết quả kiểm định (9,80/10)
│       ├── mechanics-and-parameters.md        # 21 cơ chế, kích thước sông ~14 m / 10 m & Combo Domino
│       ├── seed-checkpoint-respawn.md         # Hướng dẫn API Seed & đổi Seed khi hồi sinh tại checkpoint
│       ├── assets/
│       │   └── six-river-routes-v09.png       # Sơ đồ 2D cả 6 tuyến sông v0.9
│       └── history/
│           ├── campaign-brief.md              # Chỉ đạo thiết kế v0.7 -> v0.8 -> v0.9 & hợp đồng an toàn
│           ├── council-review-log.md          # Nhật ký đánh giá 4 vòng của Hội đồng 3 giám khảo
│           └── source-spec-tab5-v05.md        # Trích xuất đặc tả gốc Tab 5 v0.5 (lưu trữ truy vết)
├── src/
│   ├── physics/                               # Vật lý xuồng, dòng chảy, 20 kịch bản kiểm chứng
│   ├── environment/                           # Template khung cảnh 3D, 20 vật cản, .glb, trang chạy thử
│   └── map/
│       ├── levels.js                          # [CHÍNH] Bộ sinh chiến dịch theo Seed: MAP_DATA.buildCampaign(seed)
│       ├── scene.js                           # Module dựng cảnh 3D Babylon.js & toán học hình học sông
│       ├── data/
│       │   ├── v09-spines-domino.json         # Xương sống hình học bất biến của 6 tuyến sông v0.9
│       │   └── map-config-snapshot.json       # Bản xuất JSON tĩnh của Seed mặc định #20261223
│       └── archive/
│           └── levels-source-v05.js           # Lưu trữ nguyên bản tọa độ v0.5 (chỉ đối chiếu lịch sử)
└── scripts/
    ├── physics/                               # Kiểm tra vật lý, dòng chảy 12 km, quay video
    ├── environment/                           # Kiểm tra và xuất asset khung cảnh
    └── map/
        ├── solve-v09-spines.mjs               # Giải xương sống 6 tuyến sông v0.9
        ├── build-levels.mjs                   # Biên dịch src/map/levels.js từ xương sống JSON
        ├── export-snapshot.mjs                # Xuất src/map/data/map-config-snapshot.json
        ├── validate-campaign.mjs              # Kiểm định tự động 50 seed + đa dạng chéo 15 seed
        └── check-campaign-geometry.mjs        # Kiểm định 3D Babylon.js NullEngine & va chạm thân xuồng
```

---

## Tài liệu dự án

- [Trạng thái: đã có và chưa có](docs/STATUS.md)
- [Vật lý xuồng và dòng chảy](src/physics/README.md) · [Báo cáo kiểm chứng](docs/physics/boat-physics-evidence.md)
- [Gói khung cảnh Rạch dừa Bến Tre](src/environment/README.md)
- [Danh mục nguồn và trạng thái (`active` / `deprecated`)](docs/README.md)
- [Tài liệu thiết kế & tích hợp Map v0.9 Final](docs/map/README.md)
- [Đặc tả 21 cơ chế, thông số sông & Combo Domino](docs/map/mechanics-and-parameters.md)
- [Hướng dẫn Random Seed & Checkpoint Respawn](docs/map/seed-checkpoint-respawn.md)
- [Lịch sử phát triển](changelogs.md)

---

## Bắt đầu nhanh

### 1. Sinh dữ liệu chiến dịch trong runtime

```js
// Nạp src/map/levels.js để khởi tạo globalThis.MAP_DATA (Seed mặc định #20261223)
const campaign = window.MAP_DATA.buildCampaign(seedNumber);
const level = campaign.levels.find((l) => l.id === 1);
```

### 2. Build & kiểm định cấu hình map (Node.js `>= 18`)

```bash
npm run map:validate        # Kiểm định 50 seed + đa dạng chéo 15 seed
npm run map:rebuild         # Build lại levels.js, xuất snapshot JSON và chạy kiểm định
npm run physics:check       # 49 phép đo vật lý xuồng
npm run physics:flow        # Kiểm tra dòng chảy trên đủ 12 km
npm run env:check           # Kiểm tra gói khung cảnh và file .glb
npm run map:check-geometry  # Kiểm định hình học 3D bằng Babylon.js NullEngine (cần cài babylonjs)
```
