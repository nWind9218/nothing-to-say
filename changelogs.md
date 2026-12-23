# Lịch sử phát triển Nothing to Say

## Chưa phát hành

- Thêm tài liệu trạng thái [đã có và chưa có](docs/STATUS.md), hướng dẫn dùng [vật lý xuồng](src/physics/README.md) và lệnh `physics:flow` kiểm tra dòng chảy trên đủ 12 km. Giao diện 3D cho cả 12 km chưa làm, hiện chỉ có template 742 m của màn 3.
- **Map v0.10 · tăng 40% mọi dòng nước** theo chỉ đạo của chủ dự án để tăng cảm giác mất lái, áp dụng cho cả 6 màn: dòng nền `0,5 → 0,7`, ghềnh `−3,6 → −5,04`, luồng xuôi `+3 → +4,2`, ngược dòng và dòng xiên `1,2 → 1,68`, dòng cua `1,15–1,45 → 1,61–2,03`, ống xả `1,5 → 2,1`, cửa gắt `1 → 1,4`, xoáy hút `0,8 → 1,12` và xoáy `3 → 4,2` m/s. Bỏ giới hạn đổi dòng `0,5 m/s` mỗi `10 m` và trần dòng cua `1,45 m/s` trong bộ kiểm định. Bề rộng sông và vị trí vật cản không đổi. Chỉnh mức tăng bằng `FLOW_SCALE` trong `scripts/map/build-levels.mjs`.
- Mô phỏng vật lý đọc dòng nền, cửa gắt và xoáy từ dữ liệu map. Kịch bản kiểm chứng cập nhật theo v0.10.
- Thêm gói khung cảnh **Rạch dừa Bến Tre v1.0.0** ([`src/environment/`](src/environment/README.md)) theo mẫu chủ dự án chốt ngày 2026-12-24: 1 map màn 3 chia ba chặng (s = 620–1.362 m), 20 vật cản, `manifest.json`, API `NTS.createEnvironment`, trang chạy thử và 39 file `.glb`. Gói chỉ có phần nhìn, chưa có va chạm và vật lý.
- Thêm lệnh `env:check`, `env:check:browser`, `env:export` trong `scripts/environment/`.
- Thêm mô phỏng vật lý xuồng ([`src/physics/`](src/physics/boat-physics.js)), 20 kịch bản tương tác với vật cản, dòng nước, thời tiết và công cụ quay video kiểm chứng. Kết quả hiện hành xem [báo cáo](docs/physics/boat-physics-evidence.md). Đây là bản kiểm chứng, chưa nối vào điều khiển của người chơi.
- Đàn vịt trong gói khung cảnh nhận điều khiển từ game qua `root.metadata.drive`.
- Khung cảnh và vật cản được chọn từ 10 map mẫu và 100 mẫu vật cản. Các mẫu không chọn và video kiểm chứng không nằm trong kho mã.
- Đăng ký gói khung cảnh làm nguồn `active` trong [danh mục tài liệu](docs/README.md).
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
