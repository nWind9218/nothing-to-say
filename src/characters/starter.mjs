// Pull distance is the length of a successful stroke, expressed in screen heights.
// The final fifth of the gauge shows extra travel, not a second stroke.
export const PULL_TARGET = .8;
export const RECOIL = .30;
const WINDOW = 200, QUIET = 115, MIN_TRAVEL_MS = 42;

/** One tension / release cycle. All timestamps are in ms on the performance clock. */
export function createCord(q) {
  let start, last, lock, dx, dy, travel, peak;
  function clear() {
    start = null;
    dx = dy = travel = peak = 0;
    q.pullPower = 0;
  }
  function reset() {
    last = -Infinity;
    lock = 0;
    q.pullPeak = 0;
    q.pullPhase = 'ready';
    clear();
  }
  function finish(now, pass) {
    if (pass) q.pulls++;
    else if (peak >= .12) q.weakPulls++;
    else { clear(); q.pullPhase = 'ready'; return; }
    q.pullPeak = peak;
    q.pullPower = peak;
    q.pullPhase = pass ? 'recoil' : 'short';
    lock = now + RECOIL * 1000;
    start = null;
  }
  function tick(now) {
    if (lock) {
      // A continuous sweep or a back-and-forth shake cannot rearm the pawl.
      if (now >= lock && now - last >= QUIET) {
        lock = 0;
        clear();
        q.pullPhase = 'ready';
      } else if (now >= lock) {
        q.pullPower = 0;
        q.pullPhase = 'wait';
      }
    } else if (start !== null && (!q.right || now - start > WINDOW || now - last >= QUIET)) {
      finish(now, false);
    }
  }
  function move(x, y, now, pixels) {
    tick(now);
    if (!q.right || (!x && !y)) return;
    last = now;
    if (lock) return;
    if (start === null) start = now;
    dx += x; dy += y;
    travel += Math.hypot(x, y);
    const net = Math.hypot(dx, dy);
    // Discount reversals. A single jump, even across the entire window, is not a stroke.
    const straight = net / travel;
    const force = PULL_TARGET * net * straight / Math.max(1, pixels);
    const ramp = (now - start + 8) / (MIN_TRAVEL_MS + 8);
    const eligible = now - start >= MIN_TRAVEL_MS && straight >= .8;
    q.pullPower = Math.min(eligible ? 1 : PULL_TARGET - .01, force, ramp);
    q.pullPhase = 'draw';
    if (Math.abs(q.pullPower - PULL_TARGET) < 1e-9) q.pullPower = PULL_TARGET;
    peak = Math.max(peak, q.pullPower);
    if (q.pullPower >= PULL_TARGET) finish(now, true);
    else if (straight < .68 && peak > .16) finish(now, false);
  }
  reset();
  return { move, tick, reset };
}
