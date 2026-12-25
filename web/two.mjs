/** Thử hai ghế trong một trang: hai khung, hai kết nối mạng thật, hai thẻ ghế riêng. */
const wait = async (f, ms = 40000) => { const end = performance.now() + ms; for (;;) { const v = f(); if (v) return v; if (performance.now() > end) throw new Error('Chờ quá lâu'); await new Promise(r => setTimeout(r, 100)); } };
const seat = async (name, hash) => {
  const f = document.createElement('iframe'); f.src = `/r?test=${name}&lag=${new URLSearchParams(location.search).get('lag') ?? 0}${hash}`; f.allow = 'pointer-lock; autoplay'; document.body.append(f);
  await wait(() => f.contentWindow.game?.world); return f.contentWindow;
};
const tag = Math.random().toString(36).slice(2, 7);
const A = await seat('a' + tag, ''); A.document.getElementById('create').click();
await wait(() => A.game.info);
const B = await seat('b' + tag, '#' + A.game.link.code); B.document.getElementById('enter').click();
await wait(() => B.game.info);
// Một con chuột dùng chung cho cả hai khung thử. Ưu tiên khung giữ khóa
// vì trong lúc khóa, trình duyệt có thể không cập nhật :hover.
const seats = [A, B];
function syncCursor() {
  const owner = seats.find(w => w.document.pointerLockElement) ?? seats.find(w => w.frameElement.matches(':hover'));
  for (const w of seats) w.document.getElementById('cursor').hidden = w !== owner;
}
for (const w of seats) {
  w.frameElement.addEventListener('pointerenter', syncCursor);
  w.frameElement.addEventListener('pointerleave', syncCursor);
  w.document.addEventListener('pointerlockchange', syncCursor);
}
syncCursor();
globalThis.two = { A, B, ready: async (level, options) => {
  A.game.link.send({ t: 'level', id: level }); await wait(() => B.game.info.level === level);
  if (options) { await A.game.pilot(options); await B.game.pilot(options); }
  for (const w of seats) w.document.getElementById('ready').click();
} };
