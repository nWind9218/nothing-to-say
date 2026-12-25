// Map v0.9. Keep the brief independent of the seed and the order of hazards.
export const LEVEL_TEXT = [
  {
    id: 1, name: 'Hạ lưu cửa sông',
    goal: 'Đưa Khoa đi 1,5 km rồi giữ tốc độ tối đa 1 m/s trong 2 giây ở bến đến.',
    tip: 'Ba sao cần trọn một cặp phao. Qua A chậm, đổi làn rồi tăng ga qua B.',
  },
  {
    id: 2, name: 'Khúc quanh cù lao',
    goal: 'Qua hai xoáy trên quãng đường 1,7 km, đưa Khoa về bến.',
    tip: 'Nhìn cả đuôi xuồng khi ôm cua. Dòng ngang có thể đẩy xuồng lên cát.',
  },
  {
    id: 3, name: 'Vàm nước xiết',
    goal: 'Đưa Khoa đi 1,9 km. Từ đây, nhớ để mắt đến giờ hẹn.',
    tip: 'Máy đang tắt. Giữ chuột phải, kéo tới vạch xanh bốn nhịp. Dừng cho dây thu về sau mỗi nhịp.',
  },
  {
    id: 4, name: 'Rạch bãi bồi',
    goal: 'Vượt 2,1 km sông, giữ xuồng khỏi mắc cạn.',
    tip: 'Gặp ống xả đối diện bãi cạn, ngắm lối nước sâu ở giữa.',
  },
  {
    id: 5, name: 'Ngã ba gió chướng',
    goal: 'Đưa Khoa qua bốn xoáy trên tuyến sông dài 2,3 km.',
    tip: 'Khi gió đẩy ngang, lái bù nhẹ và chừa chỗ cho đuôi xuồng.',
  },
  {
    id: 6, name: 'Thượng nguồn xoáy sâu',
    goal: 'Qua 13 khúc cua gắt, về bến cuối sau 2,5 km.',
    tip: 'Vừa thoát xoáy, nhìn ngay phía trước. Cua kế có thể quặt ngược.',
  },
];

export const FAIL_TITLES = {
  F1: ['Ủa, thiếu một người!', 'Tour có kèm tập bơi?', 'Ùm! Khoa đâu rồi?', 'Đi xuồng, về bơi!'],
  F2: ['Xuồng xin nghỉ phép', 'Rắc! Hết một chuyến', 'Xuồng cần thợ mộc', 'Nước đòi lên xuồng!'],
  F3: ['Chỗ này quen quen!', 'Tham quan một chỗ', 'Xuồng hóa chong chóng', 'Vòng nữa tính tiền nha!'],
  F4: ['Đàn vịt thổi còi!', 'Vịt gọi trọng tài', 'Cạp cạp! Xin nhường đường', 'Đàn vịt giơ thẻ đỏ'],
  F5: ['Xuồng đòi lên bờ!', 'Bãi cát giữ khách', 'Xuồng tập đi bộ', 'Đậu nhầm bến rồi!'],
  F7: ['Cái phễu khổng lồ', 'Xoáy nuốt cả xuồng!', 'Xuồng bé, phễu to!', 'Lọt ngay giữa xoáy'],
  F8: ['Khoa trả vé!', 'Chuyến sau đi bộ', 'Khách xin xuống sớm', 'Khoa xin kết thúc tour'],
};

// Tab 1 §8. Keep wording and the order of the two seats identical on both clients.
const advice = {
  F1: ['Giữ thẳng và nhả ga khi khách bám. Ghé trạm để khách leo lên.',
    'Giữ tốc độ không quá 1 m/s trong 3 giây tại trạm.'],
  F2: ['Chống chèo về phía vật cản và nhả ga trước khi va.',
    'Giơ chèo sớm chừng nửa giây trước cú va.'],
  F3: ['Chèo chếch ra ngoài và tăng ga theo hướng rời tâm xoáy.',
    'Ở ngoài vòng 5 m đủ một giây để xóa thời gian kẹt.'],
  F4: ['Nhả ga, nhấc chân vịt rồi lách sang phía trống của đàn vịt.',
    'Sau luồng xuôi, hãm sớm khi thấy đàn vịt ở phía trước.'],
  F5: ['Dùng chèo đẩy ra nước sâu và nhấc chân vịt khỏi cát.',
    'Giữ chuột phải rồi bấm trái để đẩy khi chèo chạm cát.'],
  F7: ['Chèo về phía bờ ngoài và giữ ga để tránh lõi xoáy.',
    'Nhắm lối rộng 6 m ngoài vòng kẹt.'],
  F8: ['Nhả ga, nhấc chân vịt và ghé trạm cho khách nghỉ.',
    'Giữ tốc độ không quá 1 m/s trong 2 giây ở trạm chưa nghỉ.'],
};

const angerSources = {
  crack: 'Nứt thuyền',
  duck: 'Va vào vịt',
  leave: 'Rời trạm khi khách còn bám',
  dirty: 'Nước xả',
  speed: 'Chạy nhanh',
  overdue: 'Trễ hẹn',
  rhythm: 'Trượt nhịp phao',
};

function number(value) {
  return String(Number(value.toFixed(2))).replace('.', ',');
}

function angerReason(sources = {}) {
  // Stable sorting breaks ties in the same order regardless of packet key order.
  const top = Object.keys(angerSources)
    .filter(k => Number.isFinite(sources?.[k]) && sources[k] > 0)
    .sort((a, b) => sources[b] - sources[a]).slice(0, 3);
  return top.map(k => ' ' + angerSources[k] + ' +' + number(sources[k]) + ' điểm.').join('');
}

const accompanying = {
  F1: 'khách rơi xuống sông', F2: 'vỡ thuyền', F3: 'kẹt trong xoáy',
  F4: 'va vào đàn vịt', F5: 'mắc cạn', F7: 'xoáy hất thuyền', F8: 'khách bỏ chuyến',
};
function alsoText({ code, also }) {
  if (!Array.isArray(also)) return '';
  const list = Object.keys(accompanying).filter(k => k !== code && also.includes(k));
  return list.length ? '\nKèm theo ' + list.map(k => accompanying[k]).join(', ') + '.' : '';
}

function incident(r) {
  const at = Number.isFinite(r.s) ? ' ở mốc ' + number(r.s) + ' m' : '';
  const radius = Number.isFinite(r.radius) ? ', cách tâm ' + number(r.radius) + ' m' : '';
  switch (r.code) {
    case 'F1': {
      const shock = Number.isFinite(r.shock) && r.shock > 0 ? ' sau cú giật ' + number(r.shock) + ' m/s' : '';
      const grip = r.grip === 0 ? ', sức bám về 0' : Number.isFinite(r.grip) ? ', sức bám còn ' + number(r.grip * 100) + '%' : '';
      return 'Khách rơi khỏi thuyền' + (shock || at) + grip + '.';
    }
    case 'F2': {
      const cracks = Number.isFinite(r.cracks) ? ' với ' + r.cracks + ' vết nứt' : '';
      const hit = Number.isFinite(r.hit) && r.hit > 0 ? ' sau cú va ở tốc độ ' + number(r.hit) + ' m/s' : at;
      return 'Thuyền vỡ' + cracks + hit + '.';
    }
    case 'F3':
      return 'Thuyền kẹt trong xoáy suốt ' + number(r.vortex?.limit ?? 8) + ' giây' + radius + '.';
    case 'F4':
      if (!Number.isFinite(r.ducks)) return 'Thuyền va vào đàn vịt' + at + '.';
      return 'Thuyền đã đâm trúng ' + r.ducks + ' con vịt.' +
        (at || Number.isFinite(r.speed) ? ' Cú va cuối' + at +
          (Number.isFinite(r.speed) ? ' lúc thuyền chạy ' + number(r.speed) + ' m/s' : '') + '.' : '');
    case 'F5': {
      const details = [];
      if (Number.isFinite(r.sand)) details.push(Math.round(r.sand * 100) + '% đáy chạm cát (' + Math.round(r.sand * 21) + '/21 điểm)');
      if (Number.isFinite(r.speed)) details.push('tốc độ còn ' + number(r.speed) + ' m/s');
      return 'Thuyền mắc cạn' + (details.length ? ', ' + details.join(', ') : at) + '.';
    }
    case 'F7':
      return (r.vortex?.grace ? 'Ở trong lõi xoáy quá ' + number(r.vortex.grace) + ' giây' : 'Thuyền bị hất tung khi lọt vào lõi xoáy') + radius + '.';
    case 'F8':
      return 'Khách bỏ chuyến' + (Number.isFinite(r.anger) ? ' khi mức Giận chạm ' + number(r.anger) : at) +
        '.' + angerReason(r.sources);
  }
}

function paddleText({ brace, angle } = {}) {
  const facts = [];
  if (typeof brace === 'boolean') facts.push(brace ? 'đang chống chèo' : 'không ở thế chống');
  if (Number.isFinite(angle)) facts.push(angle === 0 ? 'chèo hướng thẳng' :
    'chèo lệch ' + number(Math.abs(angle)) + '° sang ' + (angle > 0 ? 'trái' : 'phải'));
  return 'Điều hướng ' + (facts.join(', ') || 'chưa có dữ liệu chèo') + '.';
}

function throttleText(gas, throttle) {
  const facts = [];
  if (typeof gas === 'boolean') facts.push(gas ? 'đang giữ nút ga' : 'đang nhả nút ga');
  if (Number.isFinite(throttle)) facts.push('mức ga ' + number(100 * throttle) + '%');
  return 'Điều tốc ' + (facts.join(', ') || 'chưa có dữ liệu ga') + '.';
}

// Optional streak counts consecutive losses with this code, unlike cumulative fails.
export function failCard(record) {
  const { code, tick = 0, P1, P2, streak = 0 } = record;
  const titles = FAIL_TITLES[code];
  const [tip, detail] = advice[code];
  return {
    code, title: titles[tick % titles.length], what: incident(record) + alsoText(record),
    P1: paddleText(P1 ?? {}), P2: throttleText(P2?.gas, P2?.throttle ?? record.throttle),
    both: 'Cả hai: ' + tip + (streak >= 3 ? ' ' + detail : ''),
  };
}

const winTitles = ['Một sao · Tới bến rồi!', 'Hai sao · Ăn ý ghê!', 'Ba sao · Khoa đặt chuyến nữa!'];

function duration(seconds) {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60), rest = total % 60;
  if (!minutes) return total + ' giây';
  return minutes + ' phút' + (rest ? ' ' + rest + ' giây' : '');
}

export function winText(result) {
  const { stars, level, clean, punctual, anger, fails, clock, deadline } = result;
  const ducks = result.ducksKilled ?? result.ducks;
  const trip = result.trip ?? (Number.isFinite(clock) && Number.isFinite(fails) ? clock + 10 * fails : null);
  const timed = level == null ? (Number.isFinite(deadline) || punctual === false) : level >= 3;
  const lines = ['Khách đã lên bờ an toàn' + (Number.isFinite(clock) ? ' sau ' + duration(clock) + '.' : '.')];
  if (level === 1 && result.rhythm) lines.push('Phao nhịp đạt ' + result.rhythm.hits + '/4 hàng. ' +
    (result.synced ? 'Đã qua trọn cặp.' : 'Để lấy ba sao, qua cả A và B trong cùng một cặp.'));
  if (timed && Number.isFinite(trip)) {
    const limit = Number.isFinite(deadline) ? ' trên ' + duration(deadline) : '';
    lines.push('Thời gian tính sao là ' + duration(trip) + limit +
      (fails > 0 ? ', gồm ' + duration(10 * fails) + ' cộng thêm.' : '.'));
  }
  if (stars === 1) {
    if (level !== 1 && clean === false) lines.push('Qua cả hai hàng cửa chính mà không chạm đá để lấy sao thứ hai.');
    if (timed && punctual === false) lines.push('Về trước giờ hẹn để lấy sao thứ hai.');
  }
  if (stars === 2) {
    const goals = [];
    if (fails > 0) goals.push('đi trọn màn không thua');
    if (anger > 40) goals.push('giữ Giận ở 40 trở xuống');
    if (ducks > 0) goals.push('giữ đàn vịt nguyên vẹn');
    if (goals.length) lines.push('Muốn thêm một sao, hãy ' + goals.join(', ') + '.');
  }
  if (stars === 3) lines.push('Không thua lần nào, đàn vịt còn nguyên. Khoa vui ra mặt!');
  return { title: winTitles[stars - 1], lines };
}

// Tab 6. The UI owns triggering, variant selection and placeholder expansion.
export const HINTS = [
  { when: 'T01', role: 'both', text: 'Bắt đầu' },
  { when: 'T02', role: 'both', text: 'Bấm để bật âm thanh và bắt đầu' },
  { when: 'T03', role: 'both', text: 'Game cần chuột có hai nút. Hãy mở trên máy tính' },
  { when: 'T04', role: 'both', text: 'Edge có cử chỉ chuột dễ làm gián đoạn. Phím Space đã được bật thay cho chuột phải' },
  { when: 'T05', role: 'both', text: 'Đang chờ bạn của bạn vào phòng' },
  { when: 'T06', role: 'both', text: 'Tạo phòng' },
  { when: 'T07', role: 'both', text: 'Sao chép link mời' },
  { when: 'T08', role: 'P1', text: 'Điều hướng: ngồi mũi, cầm chèo' },
  { when: 'T09', role: 'P2', text: 'Điều tốc: ngồi đuôi, cầm máy' },
  { when: 'T10', role: 'P2', text: 'Giữ chuột phải, kéo một hướng tới vạch xanh. Đợi thu dây rồi kéo tiếp cho đủ bốn nấc' },
  { when: 'T11', role: 'P2', text: 'Đã đo xong. Cú yếu nhất của bạn đạt {x}% ngưỡng' },
  { when: 'T12', role: 'both', text: 'Nhấp chuột để khóa con trỏ và tiếp tục' },
  { when: 'T13', role: 'both', text: 'Đang chờ {vai} quay lại' },
  { when: 'T14', role: 'both', text: 'Mất kết nối. Đang chờ, còn {s} giây' },
  { when: 'T15', role: 'both', text: 'MÁY SẮP CHẾT!' },
  { when: 'T16', role: 'P2', text: 'Giữ chuột phải, giật mạnh tới vạch xanh ({n}/4)' },
  { when: 'T17', role: 'P1', text: 'Chèo gãy! Giữ trái để quạt bằng tay, tới trạm lấy chèo mới' },
  { when: 'T18', role: 'both', text: 'Trạm nghỉ: dừng lại 2 giây' },
  { when: 'T19', role: 'both', text: 'Khách đang bám! Chậm lại, đưa vào trạm' },
  { when: 'T20', role: 'both', text: 'Khách đang leo ({n}/3). Giữ thuyền chậm' },
  { when: 'T21', role: 'both', text: 'Trễ giờ hẹn!' },
  { when: 'T22', role: 'both', text: 'Đáy thuyền lên cát: {p}%. Dùng chèo đẩy' },
  { when: 'T23', role: 'both', text: 'Tới bến! Khách xuống thuyền an toàn' },
  { when: 'T24', role: 'both', text: 'Ba sao: qua cửa chính, đúng giờ, không thua, khách vui, vịt còn nguyên' },
  { when: 'T25', role: 'both', text: 'Chơi lại từ trạm' },
  { when: 'T26', role: 'both', text: 'Giận của khách được hạ về 70 để bắt đầu lại' },
  { when: 'T27', role: 'both', text: '{vai}: Chú ý! / {vai}: Chậm lại!' },
  { when: 'T28', role: 'both', text: 'Không vào được phòng. Link hết hạn hoặc phòng đã đủ người' },
  { when: 'T29', role: 'both', text: 'Chơi lại cả màn' },
  { when: 'T30', role: 'both', text: 'Vào phòng' },
  { when: 'T31', role: 'both', text: 'Máy chủ vừa khởi động lại, chơi lại màn từ đầu' },
  { when: 'T32', role: 'both', text: 'Chết máy: giữ chuột phải và giật mạnh. Bám: đi chậm, vào trạm. Nóng: thả ga. Lọc xọc: máy sắp chết, giảm ga ngay' },
  { when: 'T33', role: 'both', text: 'Chuyển sang cửa sổ này?' },
  { when: 'T34', role: 'P2', text: 'THẢ GA' },
  { when: 'T35', role: 'P2', text: 'Máy yếu: đừng để nóng' },
  { when: 'T36', role: 'P2', text: 'Sau khi nổ lại, ga tối đa 50%. Từ xoáy cấp II, tạm bỏ trần trong vùng hút.' },
  { when: 'T37', role: 'both', text: 'Đường vòng: mất sao 2' },
  { when: 'T38', role: 'both', text: 'Kẹt rồi? Tạm dừng và chọn Chơi lại từ trạm' },
  { when: 'T39', role: 'both', text: 'Còn {n} lượt. Dừng quá {s} s sẽ trừ 1 lượt' },
  { when: 'T40', role: 'both', text: 'Đã khôi phục sau mất mạng: trừ 1 lượt, còn {n}' },
];
