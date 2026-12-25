/**
 * Chuột của người chơi: khoá con trỏ, con trỏ ảo, đếm cú bấm và nhận cú giật dây.
 *
 *   const hand = createInput(canvas, { onPause, onCall });
 *   hand.lock();  hand.state; // {left, right, presses, pulls, weakPulls, x, y}
 *
 * Trình duyệt không cho khoá con trỏ thì vẫn chơi được bằng vị trí chuột thường.
 */
import { createCord } from '../src/characters/starter.mjs';
const { min, max } = Math;
const clamp = (v, lo, hi) => min(hi, max(lo, v));

export function createInput(target, { onPause = () => {}, onCall = () => {} } = {}) {
  const q = { x: innerWidth * .4, y: innerHeight * .5, left: false, right: false, presses: 0, pulls: 0, weakPulls: 0 };
  const cord = createCord(q);
  let aimed = false, calmAt = 0, active = false, locked = false, free = false, pulling = false, space = false, mouse = 0, callAt = 0, calling = null;
  const settings = { sensitivity: 1, pull: .12, toggle: false };

  function neutral() { q.left = q.right = false; space = false; mouse = 0; cord.reset(); if (calling) calling = null; }
  function buttons(mask) {
    if (!active) return;
    if (mask & 1 && !(mouse & 1)) q.presses++;
    if (settings.toggle && mask & 2 && !(mouse & 2)) space = !space;
    if (mask & 4 && !(mouse & 4)) beginCall();
    if (!(mask & 4) && mouse & 4) endCall();
    mouse = mask;
    q.left = !!(mask & 1); q.right = settings.toggle ? space : !!(mask & 2) || space;
    if (pulling && !q.right) cord.tick(performance.now());
  }
  function beginCall() { if (calling || performance.now() - callAt < 1000) return; calling = { at: performance.now(), sent: false }; }
  function endCall() { if (calling && !calling.sent) { callAt = performance.now(); onCall(1); } calling = null; }

  function point(x, y) {
    aimed = true;
    q.x = clamp(x, 0, innerWidth); q.y = clamp(y, 0, innerHeight);
  }
  // Khi chưa rê chuột, điểm ngắm đi theo mũi xuồng. Đổi góc máy hoặc cỡ
  // cửa sổ không được biến vị trí con trỏ cũ thành lệnh lái.
  function readAim(world, role, view) {
    if (aimed) return world.aim(q.x, q.y, role, view);
    const point = { x: view.x + 10 * Math.cos(view.yaw), y: view.y + 10 * Math.sin(view.yaw) };
    const screen = world.spot(point.x, point.y);
    q.x = clamp(screen.x, 0, innerWidth); q.y = clamp(screen.y, 0, innerHeight);
    return { point, angle: 0 };
  }
  function move(e) {
    if (!active) return;
    buttons(e.buttons);
    const dx = e.movementX || 0, dy = e.movementY || 0;
    // Khoá hoặc nhả chuột có thể kèm một cú nhảy lớn. Bỏ qua cho tới khi con trỏ yên.
    if (performance.now() < calmAt) return;
    if (pulling) {
      const samples = e.getCoalescedEvents?.();
      for (const p of samples?.length ? samples : [e]) {
        cord.move(p.movementX || 0, p.movementY || 0, p.timeStamp || performance.now(), innerHeight * settings.pull);
      }
      return;
    }
    if (!dx && !dy) return;
    if (locked) point(q.x + dx * settings.sensitivity, q.y + dy * settings.sensitivity);
    else point(e.clientX, e.clientY);
  }

  const swallow = e => { if (active) e.preventDefault(); };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerdown', e => {
    if (!active) return;
    e.preventDefault(); buttons(e.buttons);
    if (!locked && !pulling) point(e.clientX, e.clientY);
    // Lần trước không khoá được (thiếu cú bấm): thử lại ngay trong cú bấm này.
    if (!locked && target.requestPointerLock) Promise.resolve(target.requestPointerLock()).catch(() => {});
  });
  document.addEventListener('pointerup', e => { if (active) { e.preventDefault(); buttons(e.buttons); } });
  document.addEventListener('contextmenu', e => { if (active || e.target === target) e.preventDefault(); });
  document.addEventListener('auxclick', swallow); document.addEventListener('dragstart', swallow);
  document.addEventListener('mousedown', e => { if (active && e.button > 2) e.preventDefault(); });
  document.addEventListener('mouseup', e => { if (e.button > 2) e.preventDefault(); });
  addEventListener('keydown', e => {
    if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space') { e.preventDefault(); if (e.repeat) return; space = settings.toggle ? !space : true; q.right = settings.toggle ? space : true; }
    if (e.code === 'KeyQ' && !e.repeat) beginCall();
    // Có trình duyệt vẫn gửi keydown khi đang giữ chuột. stop() chỉ nhả một lần.
    if (e.code === 'Escape' && !e.repeat) { e.preventDefault(); stop('esc'); }
  });
  addEventListener('keyup', e => {
    if (e.code === 'Space' && active && !settings.toggle) { e.preventDefault(); space = false; q.right = !!(mouse & 2); if (pulling) cord.tick(performance.now()); }
    if (e.code === 'KeyQ') endCall();
  });
  function stop(reason) { if (!active) return; active = false; neutral(); if (document.pointerLockElement) document.exitPointerLock(); onPause(reason); }
  document.addEventListener('pointerlockchange', () => {
    const now = document.pointerLockElement === target;
    if (locked && !now) { locked = false; if (active) stop(document.hidden ? 'hidden' : document.hasFocus() ? 'esc' : 'focus'); }
    locked = now;
  });
  addEventListener('blur', () => stop('focus'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop('hidden'); });

  /** Gọi trong một cú bấm của người chơi. Luôn thành công, có hoặc không có khoá. */
  async function lock() {
    active = true; free = false; neutral();
    q.x = innerWidth * .4; q.y = innerHeight * .42; aimed = false; calmAt = Infinity;
    try { return await grab(); } finally { calmAt = performance.now() + 250; }
  }
  async function grab() {
    if (!target.requestPointerLock) { free = true; return false; }
    for (const options of [{ unadjustedMovement: true }, undefined]) {
      try { await target.requestPointerLock(options); if (document.pointerLockElement === target) { locked = true; return true; } } catch { /* thử cách sau */ }
    }
    free = true;
    return false;
  }
  return { state: q, settings, lock, neutral,
    /** Nhả chuột mà không tính là tạm dừng (hết màn, về sảnh). */
    release() { active = false; neutral(); if (document.pointerLockElement) document.exitPointerLock(); },
    set pulling(on) { if (on !== pulling) { pulling = on; cord.reset(); } }, get pulling() { return pulling; },
    get active() { return active; }, get aimed() { return aimed; }, point, readAim, get free() { return free; },
    tick() {
      if (pulling) cord.tick(performance.now());
      if (calling && !calling.sent && performance.now() - calling.at >= 400) { calling.sent = true; callAt = performance.now(); onCall(2); }
    } };
}
