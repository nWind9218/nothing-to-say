/**
 * Đưa ảnh chụp trạng thái của createTrio() lên GLB đã nạp bằng Babylon.js.
 *
 *   const { meshes, animationGroups } = await BABYLON.SceneLoader.ImportMeshAsync(...);
 *   const actor = createActor(animationGroups);
 *   actor.apply(state.NPC, dt);          // mỗi khung hình, sau trio.step()
 *
 * Bộ phát đọc thời gian từ state machine, không tự chạy đồng hồ của clip.
 * Vị trí và góc xoay hòa trộn theo `blend`. Scale là công tắc mặt, tay, đạo cụ
 * nên đổi ngay, vì hòa trộn sẽ làm khuôn mặt nhỏ dần rồi lớn lại.
 *
 * Chỗ ngồi, điểm bám trên mạn và tay nắm cần lái thuộc về cảnh. Trò chơi đặt
 * node gốc của nhân vật và tự nối bàn tay với xuồng.
 */
const FPS = 60;
const MASK = {
  legs: /^(Thigh|Shin|Foot)\./,
  // Tay giật máy kéo theo bàn tay và dây, nên lấy cả công tắc của chúng.
  arms: /^(Arm|Forearm|Hand)\.|^(Nắm|Xòe)\.|^(Giật máy|Tay ga) mẫu/,
};

export function createActor(groups) {
  const clips = new Map();
  for (const group of groups) {
    group.stop();
    const tracks = group.targetedAnimations.map(({ animation, target }) => {
      const keys = animation.getKeys();
      return { animation, target, path: animation.targetProperty,
        first: keys[0].frame, last: keys.at(-1).frame };
    });
    const seconds = Math.max(...tracks.map(t => t.last)) / FPS;
    clips.set(group.name, { tracks, seconds });
  }
  let current = null, start = 0, elapsed = Infinity, from = new Map();

  function pose(name, time, loop, mask, k) {
    const clip = clips.get(name);
    if (!clip) throw new RangeError('GLB thiếu clip ' + name);
    const t = loop ? time % clip.seconds : Math.min(time, clip.seconds);
    for (const { animation, target, path, first, last } of clip.tracks) {
      if (mask && !mask.test(target.name)) continue;
      const value = animation.evaluate(Math.min(last, Math.max(first, t * FPS)));
      const old = k < 1 && path !== 'scaling' ? from.get(target)?.[path] : null;
      if (!old) target[path].copyFrom(value);
      else if (path === 'position') old.constructor.LerpToRef(old, value, k, target[path]);
      else old.constructor.SlerpToRef(old, value, k, target[path]);
    }
  }

  return {
    clips: [...clips.keys()],
    seconds: name => clips.get(name).seconds,
    /** track: một vai trong snapshot. dt: giây từ khung hình trước. */
    apply(track, dt) {
      const { clip, time, blend = 0, overlays = [] } = track;
      const key = [clip, ...overlays.map(o => o.clip)].join('+');
      elapsed += dt;
      // Cùng clip mà thời gian lùi lại nghĩa là state machine đã phát lại.
      if (key !== current || time + 1e-6 < start) {
        from = new Map();
        if (current) {
          for (const { target } of clips.get(clip).tracks) {
            if (!from.has(target)) from.set(target, {
              position: target.position.clone(),
              rotationQuaternion: target.rotationQuaternion.clone() });
          }
        }
        elapsed = current ? dt : Infinity;
        current = key;
      }
      start = time;
      const k = blend > 0 ? Math.min(1, elapsed / blend) : 1;
      pose(clip, time, LOOP.has(clip), null, k);
      for (const layer of overlays) pose(layer.clip, layer.time, false, MASK[layer.mask], k);
    },
  };
}

/** Clip lặp. Khớp với extras.loop trong GLB, test-export.mjs kiểm điều này. */
export const LOOP = new Set(['P1.idle', 'P1.brace', 'P1.broken',
  'NPC.sit', 'NPC.sway', 'NPC.grip1', 'NPC.grip2', 'NPC.grip3', 'NPC.grip4', 'NPC.grip5',
  'NPC.mood1', 'NPC.mood2', 'NPC.mood3', 'NPC.mood4', 'NPC.mood5',
  'P2.idle', 'P2.drive', 'P2.hot', 'P2.dead', 'P2.ready']);
