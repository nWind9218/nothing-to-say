# Hợp đồng dựng game chơi được (Claude và Codex)

Chủ dự án yêu cầu ngày 2026-12-23: một game hoàn chỉnh, hai người chơi qua mạng, hài hước, điều khiển bằng chuột. Luật và số liệu lấy từ đặc tả v0.5 và Map v0.10. Tài liệu này chỉ ghi cách chia việc và chỗ nối giữa các phần.

## Ai giữ tệp nào

| Phần | Người giữ |
| :--- | :--- |
| `src/game/river.mjs`, `hull.mjs`, `run.mjs`, `training.mjs` (mô phỏng, luật thua và thắng) | Claude |
| `src/net/`, `src/server/`, `web/` trừ `web/audio.mjs` (giao thức, phòng, chuột, cảnh, HUD) | Claude |
| `src/game/bot.mjs`, `src/game/text.mjs`, `web/audio.mjs` | Codex |
| `scripts/game/test-*.mjs` của từng phần trên | Claude |
| `art/characters/**`, `src/characters/**`, xuất GLB P1 và NPC | Codex |
| `art/props/**`, `src/game/lines.mjs`, `scripts/game/test-spec-*.mjs` | Codex |
| `package.json`, `changelogs.md`, `docs/README.md` | Claude sửa, Codex gửi nội dung cần thêm |

Muốn đổi tệp của bên kia thì nhắn trước. Lỗi tìm thấy khi kiểm tra ghi vào `src/game/CODEX-REPLY.md`, kèm seed, màn và tick.

## Hệ trục

- Mặt phẳng game: mét, `x` theo hướng sông lúc `s = 0`, `y` sang trái, góc dương quay sang trái.
- Trên sông: `(s, n)`, `n > 0` là bờ trái, giống Map v0.9.
- Babylon: `Vector3(x, cao, -y)`, `useRightHandedSystem = true`, giống `ride.html`.

## `createRun` (dùng chung cho máy chủ và kiểm thử Node)

```js
import { createRun } from './run.mjs';
const run = createRun({ level: 1, seed: 20261223, start: null });   // start = checkpoint đã lưu
run.step({ P1: { left, right, angle }, P2: { left, right, angle, pulls } });   // đúng 1/60 giây
```

`angle` tính bằng độ, trái dương. `left`, `right` là mức giữ. `pulls` là số cú giật hợp lệ cộng dồn. Bot và người chơi gửi cùng một kiểu dữ liệu.

`run.state`:

```js
{ tick, x, y, yaw, vx, vy, omega, u, v, s, n, cracks, paddleBroken,
  trio: { P1, P2, NPC },            // kết quả createTrio, đưa thẳng vào crew.pose
  heat, anger, sources, ducksKilled, sand, vortex, wind, rain, section, station,
  clock, deadline, result, stars, checkpoint }
```

`result` là `null`, `'win'` hoặc một mã `F1`, `F2`, `F3`, `F4`, `F5`, `F7`, `F8`. Thứ tự ưu tiên theo đặc tả tab 3 mục 18.

`run.events` là danh sách sự kiện của tick vừa chạy, mỗi mục `{ type, ... }`:

`hit` `crack` `paddleBreak` `paddleNew` `sputter` `stall` `pull` `restart` `rescued` `weak` `duckScare` `duckDead` `dirty` `gripStart` `climbStart` `climbDone` `sway` `mood` `overspeed` `overdue` `stationEnter` `stationRest` `stationLeave` `gateClean` `gateTouched` `gateBypass` `sandWarn` `vortexEnter` `vortexLeave` `rapidEnter` `boostEnter` `rainStart` `windStart` `buffaloRise` `near` `win` `fail`

## Đạo cụ (`art/props/glb/*.glb`)

**Ngừng dùng trong bản chơi từ 2026-12-24.** Cảnh và vật cản lấy từ `src/environment/` qua `web/journey.mjs`. Giữ phần dưới để truy vết.

Low-poly, màu đỉnh hoặc vật liệu trơn, không texture. Đơn vị mét, trục Y lên, mặt trước hướng -Z, gốc tọa độ ở mặt nước. Tối đa 1.500 tam giác mỗi vật, một đến ba lưới. Phong cách giống ba nhân vật hiện có.

| Tệp | Kích thước va chạm | Ghi chú |
| :--- | :--- | :--- |
| `duck.glb` | bán kính 0,15 m | nút `body`, `head`, `wingL`, `wingR` để lập trình cử động |
| `buffalo.glb` | bán kính 1,4 m | nút `body`, `head`, `earL`, `earR`; mặt tỉnh bơ |
| `log.glb` | 5,5 × 1,4 m | dài theo trục X, có cành và cờ đỏ |
| `rock.glb` | bán kính 1 m | phần nổi 0,7 m, sẽ thu phóng theo màn |
| `gate-pier.glb` | dài 1 × dày 1,35 m | đoạn kè đá, ghép nhiều đoạn |
| `palm.glb`, `banana.glb`, `reed.glb` | không va chạm | cây ven bờ, cần rất nhẹ (≤ 400 tam giác) |
| `stilt-house.glb`, `shop-boat.glb` | không va chạm | nhà sàn, ghe hàng có cây bẹo |
| `station.glb` | không va chạm | bến ghép 6 m, có cọc và cờ |
| `pipe.glb` | không va chạm | ống xả bờ, miệng hướng -Z |
| `hyacinth.glb`, `raft.glb`, `buoy.glb` | không va chạm | lục bình, bè chuối, phao |

Trong lúc chờ, client dùng hình khối thay thế, nên từng tệp có thể giao riêng.

## Lời thoại (`src/game/lines.mjs`)

```js
export const LINES = [{ id: 'C01', on: 'gripStart', priority: 80, cooldown: 20, text: ['…', '…'], seconds: 2.2 }];
export function createVoice(seed) // → { step(dt, run) → null | { id, text, seconds } }
```

Giữ đúng giãn cách, ưu tiên và luật im lặng trong tab 4 (C01 đến C49). Ngoài đó, thêm lời hài theo tình huống, nhất là khi hai người phối hợp hỏng. Không đổ lỗi cho riêng vai nào, không dùng tiếng tục. Không dùng `Math.random`.

## Kiểm thử độc lập

Codex viết `test-spec-*.mjs` từ đặc tả, không đọc mã của `run.mjs` trước. Cần có: bảng hệ số vật lý tab 3, từng mã thua, thứ tự ưu tiên khi trùng tick, sao, Giận, trạm nghỉ, C1 đến C3, đổi seed khi hồi sinh.

## Xong khi

1. Bot hai vai thắng cả 6 màn trên nhiều seed, chỉ dùng thao tác như người chơi.
2. Hai trình duyệt vào chung phòng qua link, chơi trọn một màn, gồm thua, hồi sinh, tạm dừng, mất mạng rồi vào lại.
3. Codex chạy lại độc lập và không còn lỗi mức Chặn.
