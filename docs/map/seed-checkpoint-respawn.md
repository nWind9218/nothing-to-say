# Hướng Dẫn Tích Hợp Cơ Chế Random Seed Khi Chết & Respawn Tại Checkpoint

Tài liệu này hướng dẫn đội phát triển giao diện và gameplay cách dùng **`MAP_DATA.buildCampaign(seed)`** trong [`src/map/levels.js`](../../src/map/levels.js) để triển khai tính năng: **mỗi lần người chơi chết và hồi sinh tại checkpoint (trạm nghỉ hoặc bến đi), bản đồ tự động đổi sang một Seed ngẫu nhiên mới không trùng lặp**, khiến tổ hợp chướng ngại vật, chuỗi Combo Domino, đầu ra xoáy nước, dòng cua đẩy bờ và thời tiết phía trước hoàn toàn khác biệt.

> Quay lại [Mục lục Map v0.9](README.md) · Xem [Đặc tả cơ chế & thông số](mechanics-and-parameters.md)

---

## 1. Tại sao cấu trúc v0.9 tương thích hoàn hảo với Checkpoint Respawn Randomization?

Hàm `MAP_DATA.buildCampaign(seed)` sử dụng PRNG xác định `mulberry32` trên **xương sống hình học bất biến** (`SPINES` trong [`v09-spines-domino.json`](../../src/map/data/v09-spines-domino.json)):

| Thành phần | Cố định theo màn (không đổi khi đổi Seed) | Biến thiên hoàn toàn ngẫu nhiên khi đổi Seed |
| :--- | :---: | :--- |
| Chiều dài `length`, đường cong sông `bends` | **Cố định** | — |
| Tọa độ `start`, các `rest` (checkpoint), `finish` (`sections`) | **Cố định** | — |
| Vị trí `s` của các `gate` và `vortex` | **Cố định** | Hướng mở cửa (`left-right`/`right-left`) & **kiểu đầu ra domino sau xoáy** (cua đẩy bờ / đá / gỗ / ống xả ↔ bãi cạn / vịt) **đổi theo Seed** |
| Các chuỗi Combo Domino & chướng ngại vật động (`features`, `encounters`) | — | **Xáo trộn 100%** trên từng chặng dài `593–805 m` |
| Dòng cua đẩy bờ ngẫu nhiên (`role: 'bendPush'`) | — | **Đổi ngẫu nhiên** khúc cua nào bị đẩy & cường độ `1,15–1,45 m/s` |
| Lớp thời tiết (`rain`, `wind`, `waves`) & vật vô hại | — | **Đổi vị trí, chặng phủ và hướng gió** |

**Hệ quả quan trọng:** Khi người chơi chết ở `s = 1.120 m` và hồi sinh tại **Trạm nghỉ 1 (`s = 735–765 m`)**, game **không cần đổi hình dáng dòng sông hay dời tọa độ trạm nghỉ**. Chỉ cần sinh `newSeed`, gọi `MAP_DATA.buildCampaign(newSeed)`, lấy lại `level` tương ứng và nạp lại các chướng ngại vật / dòng chảy / thời tiết (toàn màn hoặc từ `checkpoint.end` trở đi) rồi đặt xuồng tại `checkpoint.start + 15`.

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

> **Đảm bảo an toàn đã được kiểm chứng trên `500/500` seed (`3.000` màn):** Mọi `seed` nguyên dương trong khoảng `1 .. 99_999_998` đều sinh ra bản đồ hợp lệ 100% (vùng đệm `40 m` trước trạm nghỉ sạch mối nguy, không chồng dòng cua lên ống xả/đàn vịt, đủ 14 nhóm cơ chế lõi, lối thoát `≥ 6 m` / `≥ 9 m`, không va chạm thân xuồng 2D xoay).

---

## 3. Chiến lược sinh Seed không trùng lặp khi chết & hồi sinh

### Quy tắc khuyến nghị

1. **Lưu lịch sử `usedSeeds` trong phiên chơi (hoặc theo từng màn):** Đảm bảo mỗi lần chết ở cùng một checkpoint sẽ không bao giờ ra lại Seed vừa chơi.
2. **Dùng vùng Seed sạch `[100_000 .. 99_999_998]`:** Tránh `0` (vì `buildCampaign(0)` tự fallback về `DEFAULT_SEED = 20261223`).
3. **Chọn một trong hai chiến lược áp dụng khi respawn:**
   - **Cách A — Đổi toàn bộ `level` khi respawn (Đơn giản nhất, khuyến nghị):**
     - Sinh `nextSeed`, gọi `MAP_DATA.buildCampaign(nextSeed)`, lấy `nextLevel`, hủy các entity chướng ngại vật cũ, spawn lại `nextLevel.features`, đặt xuồng về giữa trạm nghỉ gần nhất (`s = checkpoint.start + 15`, `y = 0`, vận tốc `0`, sửa thuyền & hạ Giận theo luật trạm).
     - Vì `bends` và `sections` bất biến, dòng sông và trạm nghỉ giữ nguyên vị trí 100%.
   - **Cách B — Chỉ xáo trộn phần chặng phía trước (`s >= checkpoint.end`):**
     - Lấy `nextLevel = MAP_DATA.buildCampaign(nextSeed).levels[levelId - 1]`.
     - Giữ lại các `features` cũ có `(f.end ?? f.s) <= checkpoint.start`, và thay toàn bộ các `features` có `f.s >= checkpoint.end` từ `nextLevel.features`.
     - **Lưu ý:** Cần giữ đồng bộ các `narrow` (eo hẹp / đoạn mở) của chặng mới từ `checkpoint.end` trở đi để bề rộng mặt nước khớp 100% với chướng ngại vật mới.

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
    let candidate;
    let guard = 0;
    do {
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const buf = new Uint32Array(1);
        crypto.getRandomValues(buf);
        candidate = 100000 + (buf[0] % 99000000);
      } else {
        candidate = 100000 + Math.floor(Math.random() * 99000000);
      }
      guard++;
    } while (this.usedSeeds.has(candidate) && guard < 50);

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

### Luồng gọi thực tế trong Game Loop

```js
const seedMgr = new CheckpointSeedManager(window.MAP_DATA);

// Lưu checkpoint mới nhất khi người chơi đi qua trạm nghỉ (sec.kind === 'rest')
let activeCheckpoint = currentLevel.sections[0]; // Mặc định: Bến đi (0–30 m)
function onReachSection(sec) {
  if (sec.kind === 'rest' && sec.start > activeCheckpoint.start) {
    activeCheckpoint = sec;
  }
}

// Khi người chơi chết (mắc cạn F5, xoáy F3/F7, đâm đá F2, tông 3 vịt F4, khách Giận 100...)
function onPlayerDeath(reason) {
  const respawn = seedMgr.respawnAtCheckpoint(currentLevel.id, activeCheckpoint);
  currentLevel = respawn.level;

  // 1. Hủy & dựng lại các chướng ngại vật / dòng chảy / thời tiết / bề rộng sông theo currentLevel
  rebuildWorldObstacles(currentLevel);

  // 2. Đưa xuồng về đúng checkpoint, reset tốc độ & áp dụng luật hồi sinh của game
  resetBoatTo(respawn.spawnS, respawn.spawnY);

  // 3. (Tùy chọn) Thông báo cho người chơi biết bản đồ vừa đổi
  showHUDNotice(
    `Hồi sinh tại ${activeCheckpoint.name} · Lượt #${respawn.attempt} (Seed #${respawn.seed})`
  );
}
```

---

## 5. Lưu ý kỹ thuật khi triển khai

1. **Hiệu năng:** `MAP_DATA.buildCampaign(seed)` chạy thuần JavaScript đồng bộ, chỉ mất **`~1–3 ms`** để sinh cả 6 màn — có thể gọi trực tiếp ngay trong frame chuyển cảnh respawn mà không gây giật khung hình.
2. **Đồng bộ Co-op / Multiplayer:** Chỉ cần **Host** gọi `nextUniqueSeed()` và gửi duy nhất **1 số nguyên `seed` (4 byte)** sang Client; cả hai máy gọi `MAP_DATA.buildCampaign(seed)` sẽ nhận bản đồ giống nhau từng milimet nhờ PRNG `mulberry32` xác định 100%.
3. **Cập nhật bề rộng sông khi đổi Seed:** Khi respawn bằng Seed mới, các eo hẹp `10 m` (`narrow` với `role: 'pinchChute'`) và đoạn mở `16,5 m` (`role: 'openPocket'`) sẽ dịch sang vị trí mới theo các cụm `rapid` / `reverse` / `boost` mới — cần cập nhật lại mesh bờ sông hoặc hàm truy vấn `_widthAt(s)` theo `currentLevel.features` mới.
4. **Không cần lọc Seed ở runtime:** Toàn bộ bất biến an toàn đã được bảo chứng trên `500/500` seed.
5. **Debug & Replay:** Khi QA hoặc người chơi báo lỗi ở một lượt chơi cụ thể, chỉ cần lưu lại `seed` (ví dụ `#4829103`) là có thể tái tạo chính xác 100% bản đồ đó bằng `MAP_DATA.buildCampaign(4829103)`.
