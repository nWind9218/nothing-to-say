import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_TEXT, FAIL_TITLES, failCard, HINTS, winText } from '../../src/game/text.mjs';

const codes = ['F1', 'F2', 'F3', 'F4', 'F5', 'F7', 'F8'];
function incident(code, extra = {}) {
  return {
    code, also: [], tick: 624, s: 39.43, speed: 0.23, hit: 3.87, shock: 3.28,
    grip: 0, anger: 100, radius: code === 'F7' ? 1.36 : 4.78,
    sand: 18 / 21, ducks: 3, cracks: 1, throttle: 0.83,
    sources: { duck: 10, dirty: 40, speed: 22 },
    P1: { brace: true, angle: 18.5 }, P2: { gas: true, throttle: 0.83 },
    ...extra,
  };
}

function win(stars, extra = {}) {
  return { stars, clean: true, punctual: true, anger: 35, ducks: 0, fails: 0, clock: 660, ...extra };
}

test('Map v0.9 · sáu màn có tên và quãng đường cố định, không gán mốc ngẫu nhiên', () => {
  assert.deepEqual(LEVEL_TEXT.map(m => m.id), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(LEVEL_TEXT.map(m => m.name), [
    'Hạ lưu cửa sông', 'Khúc quanh cù lao', 'Vàm nước xiết',
    'Rạch bãi bồi', 'Ngã ba gió chướng', 'Thượng nguồn xoáy sâu',
  ]);
  const lengths = ['1,5', '1,7', '1,9', '2,1', '2,3', '2,5'];
  LEVEL_TEXT.forEach(({ goal, tip }, i) => {
    assert.ok(goal.includes(lengths[i] + ' km'));
    assert.ok(tip.trim());
    if (i < 2) assert.doesNotMatch(goal + tip, /giờ hẹn/);
  });
  assert.match(LEVEL_TEXT[2].tip, /[Bb]ốn|4/);
  assert.match(LEVEL_TEXT[2].tip, /Giữ chuột phải/);
  assert.doesNotMatch(LEVEL_TEXT[2].tip, /thả chuột|nhả chuột/);
});

test('Tab 6 · T01–T40 đúng thứ tự, giữ biến, vai và các cặp chuỗi', () => {
  assert.deepEqual(HINTS.map(h => h.when), Array.from({ length: 40 }, (_, i) => 'T' + String(i + 1).padStart(2, '0')));
  const slots = {
    T11: ['{x}'], T13: ['{vai}'], T14: ['{s}'], T16: ['{n}'], T20: ['{n}'], T22: ['{p}'],
    T27: ['{vai}', '{vai}'], T39: ['{n}', '{s}'], T40: ['{n}'],
  };
  for (const { when, role, text } of HINTS) {
    assert.ok(['P1', 'P2', 'both'].includes(role));
    assert.ok(text.trim());
    assert.deepEqual(text.match(/\{[^}]+\}/g) ?? [], slots[when] ?? []);
  }
  assert.equal(HINTS[14].role, 'both');
  assert.equal(HINTS[15].role, 'P2');
  assert.equal(HINTS[16].role, 'P1');
  assert.equal(HINTS[21].role, 'both');
  assert.equal(HINTS[26].text, '{vai}: Chú ý! / {vai}: Chậm lại!');
  assert.equal(HINTS[35].text, 'Sau khi nổ lại, ga tối đa 50%. Từ xoáy cấp II, tạm bỏ trần trong vùng hút.');
});

test('Mỗi mã có ít nhất bốn tiêu đề khác nhau, hai máy nhận cùng thẻ theo tick', () => {
  assert.deepEqual(Object.keys(FAIL_TITLES).sort(), codes);
  for (const code of codes) {
    const list = FAIL_TITLES[code];
    assert.ok(new Set(list).size >= 4);
    const seen = new Set();
    for (let tick = 0; tick < list.length; tick++) {
      const r = incident(code, { tick });
      const old = structuredClone(r);
      const card = failCard(r);
      assert.deepEqual(card, failCard(JSON.parse(JSON.stringify(r))));
      assert.deepEqual(r, old);
      assert.ok(list.includes(card.title));
      seen.add(card.title);
    }
    assert.equal(seen.size, list.length);
  }
});

test('Tab 1 §8 · nguyên nhân, Điều hướng, Điều tốc, phối hợp. Không quy lỗi', () => {
  for (const code of codes) {
    for (const streak of [0, 2, 3, 6]) {
      const card = failCard(incident(code, { streak }));
      assert.deepEqual(Object.keys(card), ['code', 'title', 'what', 'P1', 'P2', 'both']);
      assert.equal(card.code, code);
      assert.match(card.what, /^(Thuyền|Khách) /);
      assert.match(card.what, /\d/);
      assert.match(card.P1, /^Điều hướng /);
      assert.match(card.P2, /^Điều tốc /);
      assert.match(card.both, /^Cả hai: .+/);
      for (const value of Object.values(card)) {
        assert.doesNotMatch(value, /bạn|lỗi của|%\s*lỗi|đúng|sai|undefined|NaN|Infinity|;/iu);
        assert.equal(value.normalize('NFC'), value);
      }
    }
  }
});

test('Thua cùng mã ba lần mới có mẹo bổ sung. Tổng số lượt thua không thay thế chuỗi', () => {
  for (const code of codes) {
    const tip = failCard(incident(code)).both;
    assert.equal(failCard(incident(code, { fails: 5, streak: 2 })).both, tip);
    const extended = failCard(incident(code, { streak: 3 })).both;
    assert.ok(extended.startsWith(tip) && extended.length > tip.length);
    assert.equal(failCard(incident(code, { streak: 4 })).both, extended);
  }
});

test('Dữ liệu thẻ là số đo của sự cố. Ưu tiên mã chính và phân biệt các nhánh F1, F2', () => {
  assert.match(failCard(incident('F1')).what, /3,28 m\/s/);
  assert.match(failCard(incident('F1', { shock: 1.1 })).what, /sức bám về 0/);
  assert.match(failCard(incident('F2', { also: ['F1'] })).what, /3,87 m\/s/);
  assert.match(failCard(incident('F2', { hit: 1.6, cracks: 3 })).what, /3 vết nứt/);
  assert.match(failCard(incident('F3')).what, /8 giây.*4,78 m/);
  assert.match(failCard(incident('F4')).what, /3 con vịt.*39,43 m.*0,23 m\/s/);
  assert.match(failCard(incident('F5')).what, /86% đáy.*18\/21.*0,23 m\/s/);
  assert.match(failCard(incident('F7')).what, /1,36 m/);
  assert.match(failCard(incident('F8')).what, /100.*Nước xả.*40 điểm/);
});

test('F8 nêu tối đa ba nguồn Giận lớn nhất. Thứ tự khóa trên đường truyền không ảnh hưởng', () => {
  const names = { crack: /Nứt thuyền/, duck: /vịt/, leave: /còn bám/, dirty: /Nước xả/, speed: /Chạy nhanh/, overdue: /Trễ hẹn/ };
  for (const [key, label] of Object.entries(names)) {
    const card = failCard(incident('F8', { sources: { [key]: 35.9 } }));
    assert.match(card.what, label);
    assert.match(card.what, /35,9/);
  }
  assert.equal(failCard(incident('F8', { sources: { duck: 20, speed: 20 } })).what,
    failCard(incident('F8', { sources: { speed: 20, duck: 20 } })).what);
  const top = failCard(incident('F8', { sources: { overdue: 0, speed: 5, crack: 30, dirty: 20, duck: 42 } })).what;
  assert.match(top, /vịt.*42.*Nứt thuyền.*30.*Nước xả.*20/);
  assert.doesNotMatch(top, /Chạy nhanh|Trễ hẹn/);
});

test('Một thẻ chứa sự cố chính và phần kèm theo, chỉ dẫn của hai vai theo mã chính', () => {
  const one = failCard(incident('F7'));
  const more = failCard(incident('F7', { also: ['F2', 'F1', 'F1', 'F7'] }));
  assert.equal(more.what, one.what + '\nKèm theo khách rơi xuống sông, vỡ thuyền.');
  assert.deepEqual({ ...more, what: one.what }, one);
});

test('Ảnh chụp hai vai kể lại góc, thế chống và ga, gồm giữ nút khi máy tắt', () => {
  const a = failCard(incident('F1'));
  assert.match(a.P1, /đang chống chèo.*18,5°.*trái/);
  assert.match(a.P2, /giữ nút ga.*83%/);
  const b = failCard(incident('F5', { P1: { brace: false, angle: -32 }, P2: { gas: false, throttle: 0.15 } }));
  assert.match(b.P1, /không ở thế chống.*32°.*phải/);
  assert.match(b.P2, /nhả nút ga.*15%/);
  const c = failCard(incident('F5', { P1: { brace: false, angle: 0 }, P2: { gas: true, throttle: 0 } }));
  assert.match(c.P1, /hướng thẳng/);
  assert.match(c.P2, /giữ nút ga.*0/);
});

test('Màn 1 tặng sao hai, màn 2 xét cửa chính, màn 3 thêm thời gian và phạt', () => {
  const first = winText(win(2, { level: 1, clean: false, punctual: false, anger: 41 }));
  assert.match(first.title, /Hai sao/);
  assert.doesNotMatch(first.lines.join(' '), /cửa chính|giờ hẹn|tính sao/);
  const second = winText(win(1, { level: 2, clean: false, punctual: false }));
  assert.match(second.title, /Một sao/);
  assert.match(second.lines.join(' '), /cửa chính/);
  assert.doesNotMatch(second.lines.join(' '), /giờ hẹn|tính sao/);
  const third = winText(win(1, { level: 3, deadline: 858, clock: 840, fails: 2, punctual: false }));
  assert.match(third.lines.join(' '), /14 phút 20 giây.*14 phút 18 giây.*20 giây.*giờ hẹn/);
});

test('Tổng kết làm tròn trước khi tách phút và giây, kể cả giờ hẹn và phần cộng thêm', () => {
  for (const [clock, expected] of [[0, '0 giây'], [59.49, '59 giây'], [59.5, '1 phút'],
    [119.99, '2 phút'], [451.9, '7 phút 32 giây']]) {
    assert.equal(winText(win(3, { clock, level: 1 })).lines[0], 'Khách đã lên bờ an toàn sau ' + expected + '.');
  }
  const result = Object.freeze(win(2, { level: 4, clock: 451.9, trip: 521.9, deadline: 900, fails: 7 }));
  assert.equal(winText(result).lines[1], 'Thời gian tính sao là 8 phút 42 giây trên 15 phút, gồm 1 phút 10 giây cộng thêm.');
  assert.equal(winText(win(2, { level: 3, trip: 420, deadline: 540 })).lines[1],
    'Thời gian tính sao là 7 phút trên 9 phút.');
});

test('Ba sao và gợi ý ngắn cho các điều kiện còn thiếu, hỗ trợ cả win và room.info().result', () => {
  const perfect = winText(win(3, { level: 6, anger: 40, deadline: 1137 }));
  assert.match(perfect.title, /Ba sao/);
  assert.ok(perfect.lines.every(line => typeof line === 'string' && line.trim()));
  assert.doesNotMatch(perfect.lines.join(' '), /Muốn thêm/);
  const raw = win(2, { level: 4, clock: 892, deadline: 956, fails: 2, anger: 51, ducks: 1 });
  const { ducks, ...rest } = raw;
  const room = { ...rest, trip: 912, ducksKilled: ducks, tally: { ducks: 6 } };
  assert.deepEqual(winText(room), winText(raw));
  assert.match(winText(room).lines.join(' '), /15 phút 12 giây.*không thua.*40.*vịt/);
});

test('Thiếu dữ liệu không tạo số đo giả, dùng mức ga ngoài nếu P2 chỉ có nút', () => {
  for (const stars of [1, 2, 3]) {
    const result = winText({ stars });
    assert.ok(result.title);
    assert.doesNotMatch(result.lines.join(' '), /undefined|NaN|giây/);
  }
  for (const code of codes) {
    const card = failCard({ code });
    assert.ok(card.title);
    assert.doesNotMatch(Object.values(card).join(' '), /undefined|NaN|m\/s|°|0 điểm/);
  }
  const card = failCard(incident('F2', { streak: 3, P2: { gas: true }, throttle: 1 }));
  assert.match(card.P2, /giữ nút ga.*100%/);
  assert.match(card.both, /nửa giây/);
});
