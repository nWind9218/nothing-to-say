/**
 * Đường nối tới phòng. Hai kiểu cùng một giao diện {send, close, delay}:
 * `online` qua WebSocket, tự nối lại; `practice` chạy phòng ngay trong trang.
 */
import { VERSION } from '/src/net/protocol.mjs';

const keep = where => ({ get(k) { try { return JSON.parse(globalThis[where].getItem(k)); } catch { return null; } }, set(k, v) { try { globalThis[where].setItem(k, JSON.stringify(v)); } catch { /* chế độ riêng tư */ } } });

export function online(code, { onMessage, onState, session = false, lag = 0 }) {
  // Giả lập đường truyền xa khi thử: trễ một chiều nửa `lag`, dao động thêm 30%, vẫn giữ thứ tự gói.
  const line = () => { let due = 0; return f => { if (!lag) return f(); const now = performance.now(); due = Math.max(due, now + lag / 2 * (1 + .3 * Math.random() ** 3)); setTimeout(f, due - now); }; };
  const store = keep(session ? 'sessionStorage' : 'localStorage'), seat = c => 'nts:' + (session || '') + c;
  // Cùng một trang vẫn nối lại đúng ghế khi trình duyệt chặn lưu trữ.
  let token = code && store.get(seat(code))?.token;
  let ws = null, closed = false, tries = 0, timer = 0, takeover = false, rtt = 0, heard = 0, wants = !code;
  const say = (state, why) => onState(state, why);

  function connect() {
    if (closed) return;
    say(tries ? 'again' : 'opening');
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    let gone = false;
    ws.onopen = () => {
      heard = performance.now();              // không tính quãng im của kết nối trước
      ws.send(JSON.stringify({ t: 'hello', version: VERSION, ...(wants && !code ? { create: true } : { code }), ...(token && { token }), ...(takeover && { takeover: true }) }));
      takeover = false;
    };
    const down = line(), up = line(), post = ws.send.bind(ws);
    if (lag) ws.send = text => up(() => ws.readyState === 1 && post(text));
    const mine = ws;
    ws.onmessage = e => down(() => {
      if (closed || gone || ws !== mine) return;      // tin của phiên cũ tới muộn
      heard = performance.now();
      const m = JSON.parse(e.data);
      if (m.t === 'pong') { const now = performance.now() - m.at; rtt = rtt ? rtt * .8 + now * .2 : now; return; }
      if (m.t === 'welcome') { tries = 0; code = m.code; token = m.token; store.set(seat(code), { token }); say('open'); }
      if (m.t === 'taken') { say('taken'); return; }
      if (m.t === 'kick') { closed = true; say('kicked', m.why); return; }
      onMessage(m);
    });
    ws.onclose = () => {
      gone = true;
      if (closed) return;
      if (++tries > 40) { say('lost'); return; }
      say('again');
      timer = setTimeout(connect, Math.min(4000, 250 * 1.5 ** tries));
    };
  }
  const beat = setInterval(() => {
    if (ws?.readyState !== 1) return;
    ws.send(JSON.stringify({ t: 'ping', at: performance.now() }));
    if (heard && performance.now() - heard > 7000) { heard = 0; ws.close(); }
  }, 1000);
  connect();
  return {
    delay: 6,
    send(msg) {
      if (ws?.readyState !== 1) return;
      // Chỉ bỏ bớt thao tác liên tục, luôn chuyển lệnh tạm dừng, bỏ phiếu và chọn màn.
      if (Array.isArray(msg) && ws.bufferedAmount >= 2048) return;
      ws.send(JSON.stringify(msg));
    },
    take() { takeover = true; ws.close(); },
    get rtt() { return rtt; }, get code() { return code; }, get quiet() { return performance.now() - heard; },
    close() { closed = true; clearInterval(beat); clearTimeout(timer); ws?.close(); },
  };
}

/** Luyện tập một mình: cùng tệp phòng của máy chủ, Bạn Máy ngồi ghế kia. */
export async function practice(role, { onMessage, onState }) {
  const { createRoom } = await import('/src/server/room.mjs');
  let me = role, room = null;
  room = createRoom({ bot: role === 'P1' ? 'P2' : 'P1', send: (_, msg) => onMessage(Array.isArray(msg) ? msg : structuredClone(msg)) });
  room.swapped = () => { me = me === 'P1' ? 'P2' : 'P1'; onMessage({ t: 'you', role: me }); };
  onState('open');
  onMessage({ t: 'welcome', role: me, code: null });
  room.join(me);
  let then = performance.now();
  const beat = setInterval(() => { const now = performance.now(); room.advance(Math.min(.1, (now - then) / 1000)); then = now; }, 5);
  return { delay: 3, rtt: 0, code: null, quiet: 0, room, send: msg => room.receive(me, msg), take() {}, close() { clearInterval(beat); } };
}
