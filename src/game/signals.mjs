/** Các lời nhắc đọc từ cùng trạng thái phòng trên cả hai máy. */
import { TIERS, rhythmRows, openingRows, judgeRow } from './encounters.mjs';

const decimal = v => String(v).replace('.', ',');
export const countdown = v => decimal(Math.ceil(Math.max(0, v * 100 - 1e-8)) / 100);
const seconds = v => countdown(v) + ' s';
const number = ['', 'I', 'II', 'III', 'IV'];
const phase = { surf: 'Lướt sóng', boost: 'Tăng tốc', pull: 'Đang hút', trap: 'Đang kẹt', core: 'Trong lõi', escape: 'Sắp thoát' };
const side = n => n > 0 ? 'trái' : 'phải';

function whirlCue(v, rower) {
  const w = v.vortex, chill = w.tier === 1, outside = side(-w.spin);
  const dipped = v.trio.P2.depth >= .5;
  let action;
  if (chill) {
    action = rower ? 'Ngắm xuyên vệt bọt' : dipped ? 'Giữ ga nhẹ' : 'Hạ chân vịt, giữ ga nhẹ';
    if (w.phase === 'boost') action = rower ? 'Đón cua tiếp theo' : 'Canh tốc độ ra cua';
  } else if (w.phase === 'core' || w.phase === 'trap') {
    action = rower ? 'Quạt ra khỏi tâm' : dipped ? 'Tăng ga khi mũi hướng ra' : 'Hạ chân vịt, chờ mũi ra';
  } else if (w.phase === 'escape') {
    action = 'Ở ngoài vòng kẹt đủ 1 giây';
  } else {
    action = rower ? 'Đi lối ngoài bên ' + outside : dipped ? 'Giữ đà, chờ mũi ra ngoài' : 'Hạ chân vịt, giữ đà';
  }
  const danger = w.tier === 4 ? 'Chạm lõi là thua' : w.tier === 3 ? 'Lõi ' + seconds(w.grace) :
    w.tier === 2 ? 'Kẹt ' + seconds(w.limit) : 'Đi xuyên được';
  const remaining = w.phase === 'core' ? seconds(w.grace - w.core) : w.trap ? seconds(w.limit - w.trap) : '';
  return {
    tone: w.tier, badge: number[w.tier], title: 'Xoáy ' + TIERS[w.tier],
    status: w.phase === 'warning' ? Math.max(1, Math.ceil(w.s - v.s)) + ' m' : phase[w.phase],
    detail: remaining ? 'Còn ' + remaining + (w.tier > 2 && w.phase !== 'core' ? ' · ' + danger : '') : danger, action,
  };
}

export function createSignals(level, role) {
  const rower = role === 'P1', markers = [...openingRows(level), ...rhythmRows(level)];
  const objects = level.features.filter(f => ['log', 'rock', 'pipe', 'ducks', 'rapid', 'gate', 'buffalo', 'boost'].includes(f.type))
    .sort((a, b) => a.s - b.s);
  return v => {
    const e = v.trio.P2;
    const busy = !rower && !['running', 'hot'].includes(e.state);
    if (v.vortex.tier) {
      const cue = whirlCue(v, rower);
      if (busy) cue.action = 'Ưu tiên cứu máy';
      return cue;
    }
    if (busy || v.sand?.tail || v.sand?.points) return null;
    const m = markers.find(o => o.warmup ? v.s >= 24 && v.s < o.s :
      o.s >= v.s && o.s - v.s <= 45 && !(v.rhythm.passed & (1 << o.index)));
    if (m) {
      const { onLine, onPace } = judgeRow(m, v);
      const good = rower ? onLine : onPace;
      const lane = 'Làn ' + side(m.y), pace = decimal(m.low) + '–' + decimal(m.high) + ' m/s';
      return { tone: good ? 1 : 2, badge: m.index % 2 ? 'B' : 'A', title: m.warmup ? 'Phao khởi động' : 'Phao nhịp ' + (1 + (m.index >> 1)),
        status: Math.ceil(m.s - v.s) + ' m', detail: rower ? pace : lane,
        action: rower ? lane + (good ? ' · Đúng làn' : ' · Nhắm dải sáng') :
          pace + (good ? ' · Đúng tốc' : v.speed < m.low ? e.depth < .5 ? ' · Hạ chân vịt' : ' · Lên ga' : ' · Nhả ga') };
    }
    if (v.zone || !level.id) return null;
    const active = objects.find(o => (o.type === 'gate' || o.type === 'rapid') && o.s <= v.s && v.s <= o.end);
    const f = active ?? objects.find(o => o.s >= v.s && o.s - v.s <= (o.type === 'gate' ? 45 : o.type === 'rapid' ? 38 : 22));
    if (!f) return null;
    const [title, p1, p2] = {
      gate: ['Cửa đá', 'Khe ' + (f.mirror === 'left-right' ? 'trái → phải' : 'phải → trái'), 'Giữ ga đều qua hai khe'],
      log: ['Gỗ trôi', 'Nhìn đầu khúc gỗ', 'Nhả ga để chờ khe'],
      rock: ['Đá ngầm', 'Chừa chỗ cho đuôi xuồng', 'Giảm ga trước đá'],
      pipe: ['Ống xả', 'Tránh tia nước đẩy ngang', 'Giữ trớn qua dòng tạt'],
      ducks: ['Đàn vịt', 'Chọn khoảng nước trống', 'Nhả ga sớm'],
      rapid: ['Ghềnh ngược', 'Giữ mũi thẳng', f.s - v.s > 10 ? 'Hạ nhiệt, chuẩn bị lấy đà' : v.trio.P2.depth >= .5 ? 'Tăng ga' : 'Hạ chân vịt, tăng ga'],
      buffalo: ['Trâu lặn', 'Để ý bọt khí', 'Nhả ga khi thấy bọt'],
      boost: ['Luồng xuôi', 'Nhìn xa qua lối ra', 'Canh tốc độ, chừa đà hãm'],
    }[f.type];
    const status = active ? (f.type === 'gate' ? 'Hàng hai' : 'Đang vượt') : Math.ceil(f.s - v.s) + ' m';
    return { tone: 0, badge: '!', title, status, action: rower ? p1 : p2, detail: '' };
  };
}

export function practiceCue(v, role, rested = false) {
  const rower = role === 'P1', s = v.s;
  if (v.zone === 'finish') return rower ? 'Giữ hướng, gọi bạn hãm.' : 'Nhả ga, chờ xuống 1 m/s.';
  if (s >= 282 || (s >= 154 && s < 170)) {
    if (rower) return 'Cờ phía trước! <b>Giữ thẳng</b>, gọi bạn hãm khi vào vùng cờ.';
    if (v.trio.P2.depth < .5) return '<b>Hạ chân vịt</b>, lên ga nhẹ để vào vùng cờ.';
    if (v.speed < 1) return '<b>Lên ga nhẹ</b> để vào vùng cờ.';
    return '<b>Giữ đà</b> tới cờ. Khi vào vùng cờ mới nhả ga và nhấc chân vịt.';
  }
  if (v.zone === 'rest') {
    if (rested) return rower ? 'Giữ thẳng khi bạn lên ga. Sắp tới cua trái.' : 'Hạ chân vịt nếu đang nhấc, lên ga nhẹ để rời trạm.';
    return rower ? 'Đã lưu. Giữ hướng, chờ bạn hãm dưới 1 m/s trong 2 giây.' : 'Đã lưu. Nhả ga, giữ tối đa 1 m/s trong 2 giây để vá xuồng.';
  }
  if (s >= 243) return rower ? 'Luồn giữa hai phao, chờ đuôi qua rồi đổi hướng. Cửa đá ở màn 1 còn có lối vòng.' : 'Giữ ga đều, chờ đuôi qua hai phao rồi tăng ga.';
  if (s >= 200) return rower
    ? '<b>Chèo chếch trái</b> vào cua, trả dần về thẳng. Chừa chỗ cho đuôi tránh đá.'
    : '<b>Nhả bớt ga</b> vào cua. Chờ bạn trả lái rồi lên ga.';
  if (s >= 130) return rower
    ? 'Thử đẩy khỏi cát. <b>Trỏ sang mép cát bên phải, giữ phải rồi bấm trái</b> khi mũi ở sát bãi.'
    : 'Bãi cát bên phải. <b>Nhả ga</b>, chờ bạn tập đẩy. Chạm cát thì nhấc chân vịt.';
  if (s >= 96) return rower ? 'Nhắm khoảng nước trống để tránh đàn vịt.' : 'Đàn vịt phía trước. Nhả bớt ga để bạn tránh.';
  if (s >= 67) return rower ? 'Đá bên trái. Chèo lệch phải để né, <b>giữ phải</b> trước khi va.' : 'Đá bên trái. Giảm ga, chờ mũi qua đá.';
  return '';
}
