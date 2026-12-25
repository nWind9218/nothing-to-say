# Hướng Dẫn Tích Hợp Cơ Chế Random Seed Khi Chết & Respawn Tại Checkpoint

Khi hồi sinh trong chiến dịch, [phòng chơi](../../src/server/room.mjs) chọn seed chưa dùng trong phòng. [`MAP_DATA.buildCampaign(seed)`](../../src/map/levels.js) sinh lại các chặng. Một số vật cản, chuỗi Combo Domino và thời tiết có thể lặp lại. Vị trí trạm, cấp xoáy và kết quả phao đã lưu vẫn giữ nguyên.

> Quay lại [Mục lục Map v0.9](README.md) · Xem [Đặc tả cơ chế & thông số](mechanics-and-parameters.md)

---

## 1. Thành phần cố định và thành phần thay đổi

Hàm `MAP_DATA.buildCampaign(seed)` sử dụng PRNG xác định `mulberry32` trên **xương sống hình học bất biến** (`SPINES` trong [`v09-spines-domino.json`](../../src/map/data/v09-spines-domino.json)):

| Thành phần | Cố định theo màn | Có thể thay đổi theo seed |
| :--- | :---: | :--- |
| Chiều dài `length`, đường cong sông `bends` | **Cố định** | — |
| Tọa độ `start`, các `rest` (checkpoint), `finish` (`sections`) | **Cố định** | — |
| Cửa đá `gate` | Vị trí `s` | Hướng mở cửa (`left-right` hoặc `right-left`) |
| [Xoáy theo chặng](mechanics-and-parameters.md#xoáy-theo-chặng) | Tâm, cấp, tốc độ xoay, tốc độ hút và giới hạn F3/F7 | Chướng ngại sau xoáy như dòng đẩy bờ, đá, gỗ, ống xả, bãi cạn hoặc vịt |
| [Phao đổi nhịp màn 1](mechanics-and-parameters.md#phao-đổi-nhịp-màn-1) | Mốc 194, 206, 528, 540 m, sai số cho phép và dải tốc độ | Hướng lệch của hai làn trong từng cặp |
| Các chuỗi Combo Domino và chướng ngại vật động (`features`, `encounters`) | — | Tổ hợp và thứ tự theo từng chặng dài `593–805 m` |
| Dòng cua đẩy bờ (`role: 'bendPush'`) | [Hệ số riêng đầu màn 1](mechanics-and-parameters.md#chặng-làm-quen-và-đoạn-chuyển-màn-1) | Khúc cua có dòng đẩy và cường độ, thông thường `1,61–2,03 m/s` |
| Lớp thời tiết (`rain`, `wind`, `waves`) & vật vô hại | — | **Đổi vị trí, chặng phủ và hướng gió** |

**Ví dụ màn 1.** Đội thua ở `1.120 m` sau khi qua trạm `735–765 m`. Lượt mới bắt đầu tại `750 m`, giữ các hàng phao đã chấm và kết quả qua trọn cặp. Xoáy ở `1.202 m` vẫn là cấp Vừa, nhưng tổ hợp phía sau có thể đổi. Nếu thua trước trạm đầu, đội xuất phát lại ở `15 m` và được thử lại cả bốn hàng.

---

## 2. Hợp đồng API của [`src/map/levels.js`](../../src/map/levels.js)

Khi nạp `src/map/levels.js` (qua `<script src="src/map/levels.js">` hoặc `vm`/bundler):

```js
// Biến toàn cục được xuất ra (mặc định dựng sẵn Seed #20261223):
const MAP_DATA = globalThis.MAP_DATA;

// 1. Sinh toàn bộ chiến dịch 6 màn với seed nguyên dương (1 .. 99_999_998):
const campaign = MAP_DATA.buildCampaign(seed);

// 2. Lấy dữ liệu màn đang chơi (id: 1..6):
const level = campaign.levels.find((l) => l.id === levelId);
```

### Các trường chính trong `level`

- `level.seed`: Số Seed thực tế đã được chuẩn hóa (`1 .. 99_999_998`).
- `level.length`, `level.width`, `level.pinchWidth`, `level.openWidth`, `level.shallowEdge`: Thông số lòng sông.
- `level.sections`: Danh sách nối tiếp nhau `{ kind: 'start' | 'segment' | 'rest' | 'finish', start, end, name }`.
- `level.bends`: Danh sách khúc cua `{ start, end, radius, direction }`.
- `level.features`: Danh sách toàn bộ vật thể, dòng chảy, eo hẹp, thời tiết đã sắp xếp tăng dần theo `s`.
- `level.encounters`: Danh sách cụm thử thách (có cờ `domino: true/false`, `theme`, `featureIds`, `purpose`).

> Mốc `500/500` seed thuộc đợt kiểm định v0.9. Bộ kiểm tra hiện hành lấy mẫu 50 seed cho cấu hình và 5 seed cho hình học. Xem [các lệnh kiểm định](README.md) để chạy lại khi đổi luật.

---

## 3. Chiến lược sinh Seed không trùng lặp khi chết & hồi sinh

### Quy tắc khuyến nghị

1. **Lưu lịch sử `usedSeeds` trong phiên chơi (hoặc theo từng màn):** Đảm bảo mỗi lần chết ở cùng một checkpoint sẽ không bao giờ ra lại Seed vừa chơi.
2. **Dùng vùng Seed sạch `[100_000 .. 99_999_998]`:** Tránh `0` (vì `buildCampaign(0)` tự fallback về `DEFAULT_SEED = 20261223`).
3. **Chọn một trong hai chiến lược áp dụng khi respawn:**
   - **Cách A — Đổi toàn bộ `level` khi hồi sinh.** Bản chơi hiện hành dùng cách này.
     - Sinh `nextSeed`, gọi `MAP_DATA.buildCampaign(nextSeed)`, lấy `nextLevel` và dựng lại vật cản. [`createRun`](../../src/game/run.mjs) nhận `start` từ checkpoint xa nhất, đặt xuồng ở giữa trạm hoặc bến đi (`s = section.start + 15`, `n = 0`, vận tốc `0`). Số vết nứt lấy từ mốc đã lưu. Giận lúc hồi sinh tối đa `70`.
     - Vì `bends` và `sections` bất biến, dòng sông và trạm nghỉ giữ nguyên vị trí 100%.
   - **Cách B — Chỉ xáo trộn phần chặng phía trước (`s >= checkpoint.end`):**
     - Lấy `nextLevel = MAP_DATA.buildCampaign(nextSeed).levels[levelId - 1]`.
     - Giữ lại các `features` cũ có `(f.end ?? f.s) <= checkpoint.start`, và thay toàn bộ các `features` có `f.s >= checkpoint.end` từ `nextLevel.features`.
     - **Lưu ý:** Cần giữ đồng bộ các `narrow` (eo hẹp / đoạn mở) của chặng mới từ `checkpoint.end` trở đi để bề rộng mặt nước khớp 100% với chướng ngại vật mới.

### Dữ liệu phao ở checkpoint

[`run.mjs`](../../src/game/run.mjs) lưu `checkpoint.rhythm` khi cập nhật mốc. Hai số `passed` và `won` đều dùng 4 bit, từ thấp đến cao ứng với các hàng 1A, 1B, 2A, 2B. `passed` đánh dấu hàng đã chấm, `won` đánh dấu hàng đạt cả làn và tốc độ. [`rhythmState`](../../src/game/encounters.mjs) dựng lại số hàng đạt `hits` và cờ trọn cặp `pair` khi hồi sinh. Lưu theo thứ tự mốc dọc sông nên đổi hướng làn không làm mất kết quả.

Truyền toàn bộ mốc đã lưu vào `createRun({ level, seed, start })`. Nếu mốc chưa có dữ liệu phao, hai mặt nạ khởi tạo bằng `0`. Trạng thái xoáy, hai đồng hồ và đà thưởng được tạo mới cho từng lượt.

---

## 4. Mã mẫu tích hợp (JavaScript / TypeScript)

```js
class CheckpointSeedManager {
  constructor(mapData, initialSeed = null) {
    this.mapData = mapData;
    this.usedSeeds = new Set();
    this.currentSeed = initialSeed ?? mapData.defaultSeed;
    this.usedSeeds.add(this.currentSeed);
    this.attemptCount = 1;
  }

  /** Tạo một Seed ngẫu nhiên mới chưa từng dùng trong phiên chơi */
  nextUniqueSeed() {
    const first = 100_000, last = 99_999_998;
    const draw = first + Math.floor(Math.random() * (last - first + 1));
    let candidate = draw;
    while (this.usedSeeds.has(candidate)) {
      candidate = candidate === last ? first : candidate + 1;
      if (candidate === draw) throw new Error('Đã dùng hết dải seed');
    }

    this.usedSeeds.add(candidate);
    this.currentSeed = candidate;
    this.attemptCount++;
    return candidate;
  }

  /**
   * Gọi hàm này mỗi khi người chơi chết (F2/F3/F4/F5/F7...) và hồi sinh tại checkpoint.
   * @param {number} levelId - 1..6
   * @param {object} checkpointSection - Phần tử { kind: 'start'|'rest', start, end } gần nhất đã lưu
   * @param {object|null} prevLevel - (Tùy chọn) truyền vào nếu dùng Cách B (chỉ đổi phần phía trước checkpoint)
   */
  respawnAtCheckpoint(levelId, checkpointSection, prevLevel = null) {
    const newSeed = this.nextUniqueSeed();
    const freshCampaign = this.mapData.buildCampaign(newSeed);
    const freshLevel = freshCampaign.levels.find((l) => l.id === levelId);

    // Cách A (khuyến nghị): trả về freshLevel hoàn chỉnh, spawn xuồng tại checkpoint
    if (!prevLevel || checkpointSection.kind === 'start') {
      return {
        seed: newSeed,
        attempt: this.attemptCount,
        spawnS: checkpointSection.start + 15, // Giữa bến/trạm 30 m
        spawnY: 0,
        level: freshLevel,
      };
    }

    // Cách B (tùy chọn): giữ nguyên các chặng đã vượt qua, chỉ thay mới từ checkpoint.end trở đi
    const cutS = checkpointSection.end;
    const mergedFeatures = [
      ...prevLevel.features.filter((f) => (f.end ?? f.s) <= checkpointSection.start),
      ...freshLevel.features.filter((f) => f.s >= cutS),
    ].sort((a, b) => a.s - b.s);

    const mergedEncounters = [
      ...prevLevel.encounters.filter((e) => e.end <= checkpointSection.start),
      ...freshLevel.encounters.filter((e) => e.start >= cutS),
    ].sort((a, b) => a.start - b.start);

    return {
      seed: newSeed,
      attempt: this.attemptCount,
      spawnS: checkpointSection.start + 15,
      spawnY: 0,
      level: {
        ...freshLevel,
        features: mergedFeatures,
        encounters: mergedEncounters,
      },
    };
  }
}
```

### Ví dụ khôi phục lượt chơi

Đoạn mẫu dưới mô phỏng một lần thua thông thường trong chiến dịch, dùng `createRun` từ [`src/game/run.mjs`](../../src/game/run.mjs). Trong phòng thật, [`room.mjs`](../../src/server/room.mjs) đảm nhiệm việc chọn seed, tính số lần thua và chuyển lượt cho cả hai ghế.

```js
// Khởi tạo một lần khi bắt đầu chuyến.
const seedMgr = new CheckpointSeedManager(globalThis.MAP_DATA, run.seed);

function retryCampaign(previousRun) {
  const checkpoint = previousRun.state.checkpoint;
  const section = previousRun.level.sections[checkpoint.section];
  const { level, seed } = seedMgr.respawnAtCheckpoint(previousRun.level.id, section);
  const start = { ...checkpoint, fails: checkpoint.fails + 1 };
  return createRun({ level, seed, start });
}
```

---

## 5. Lưu ý kỹ thuật khi triển khai

1. **Chuẩn bị trước.** `MAP_DATA.buildCampaign(seed)` chạy đồng bộ. Phòng gửi trước dữ liệu `next` ở sảnh, khi thua và khi có kết quả để máy khách kịp dựng cảnh.
2. **Đồng bộ hai ghế.** Phòng cấp `level`, `seed` và `start`. Hai máy dùng cùng phiên bản bộ sinh. [Giao thức](../../src/net/protocol.mjs) đồng bộ cả `rhythm.passed`, `rhythm.won`, chỉ số xoáy, trạng thái và đồng hồ. Seed chỉ xác định cấu hình bản đồ.
3. **Cập nhật bề rộng sông.** Vị trí eo `pinchChute` và đoạn mở `openPocket` có thể đổi theo các cụm vật cản. Cập nhật lưới bờ sông hoặc hàm truy vấn `_widthAt(s)` theo `currentLevel.features` mới.
4. **Tái hiện lỗi.** Ghi phiên bản, màn và seed để tái tạo bản đồ theo cách A. Với cách B còn cần dữ liệu đoạn trước trạm. Để tái hiện diễn biến khi chơi, lưu thêm `start` và lệnh từng bước của cả hai ghế.
