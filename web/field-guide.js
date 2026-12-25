(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const number = n => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  const local = location.protocol === 'file:';
  $('offline').hidden = !local;
  for (const a of document.querySelectorAll('[data-game]')) {
    a.href = new URL(a.getAttribute('href'), local ? 'http://127.0.0.1:4200' : location.origin).href;
  }
  for (const box of document.querySelectorAll('.switcher')) {
    const buttons = box.querySelectorAll('button'), photos = box.querySelectorAll('figure');
    buttons.forEach((button, i) => button.addEventListener('click', () => {
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      photos.forEach((p, j) => { p.hidden = i !== j; });
    }));
  }
  const { opening, yaw } = window.COOP_OPENING;
  $('yaw').textContent = number(yaw) + '°';
  const methods = { both:'Bot phối hợp', hold:'P1 lái, P2 giữ hết ga', stern:'Chỉ P2 chỉnh ga', bow:'Chỉ P1 quạt', idle:'Cả hai thả tay' };
  const seconds = n => number(n) + ' s';
  function render() {
    const trial = opening[$('seed').selectedIndex];
    const row = trial.both.rows[0];
    const maxTime = Math.max(trial.before, row?.seconds ?? 0);
    $('oldBar').style.width = 100 * trial.before / maxTime + '%';
    $('newBar').style.width = 100 * (row?.seconds ?? 0) / maxTime + '%';
    $('oldTime').textContent = seconds(trial.before);
    $('newTime').textContent = row ? seconds(row.seconds) : 'Chưa qua';
    $('timing').textContent = trial.both.notice === null ? 'Chưa thấy chỉ dẫn.' :
      'Chỉ dẫn hiện ở giây ' + number(trial.both.notice) + (row ? ', trước hàng A ' + seconds(row.seconds - trial.both.notice) + '.' : '.');
    $('trials').replaceChildren();
    for (const [key, name] of Object.entries(methods)) {
      const m = trial[key], tr = $('trials').insertRow();
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = name;
      tr.append(label);
      for (let i = 0; i < 2; i++) {
        const value = m.rows[i], cell = tr.insertCell();
        cell.textContent = !value ? 'Chưa tới' : value.onLine && value.onPace ? 'Đạt' :
          value.onLine ? 'Sai tốc' : value.onPace ? 'Lệch làn' : 'Sai cả hai';
        if (value && (!value.onLine || !value.onPace)) cell.className = 'miss';
      }
      tr.insertCell().textContent = number(m.farthest) + ' m';
    }
  }
  for (const sample of opening) $('seed').add(new Option(sample.seed, sample.seed));
  $('seed').addEventListener('change', render);
  render();

  const form = $('sheet'), key = 'nts.field-guide.20261226';
  for (const [seat, name] of [['P1','Điều hướng'], ['P2','Điều tốc']]) {
    const box = document.createElement('fieldset');
    box.innerHTML = `<legend>${seat} · ${name}</legend>
      <label>Quyết định đầu tiên (s)<input type="number" step="any" min="0" name="${seat}_dau"></label>
      <label>Giữ nguyên lệnh lâu nhất (s)<input type="number" step="any" min="0" name="${seat}_cho"></label>
      <label>Bạn chọn làm gì và xuồng đã thay đổi thế nào?<textarea rows="2" name="${seat}_tacDong"></textarea></label>
      <label>Bạn được nghỉ hay thấy chán ở đoạn nào?<textarea rows="2" name="${seat}_camNhan"></textarea></label>
      <label>Bạn muốn chơi lại ghế này không? Vì sao?<textarea rows="2" name="${seat}_choiLai"></textarea></label>`;
    $('seats').append(box);
  }
  const read = () => Object.fromEntries(new FormData(form));
  let exported;
  try {
    const values = JSON.parse(localStorage.getItem(key) || '{}');
    for (const field of form.elements) if (field.name && typeof values[field.name] === 'string') field.value = values[field.name];
  } catch { $('saved').textContent = 'Trình duyệt không cho đọc bản nháp.'; }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(read()));
      $('saved').textContent = 'Đã lưu nháp trên máy.';
    } catch { $('saved').textContent = 'Không lưu được bản nháp. Hãy tải phiếu trước khi đóng.'; }
  }
  form.addEventListener('input', save);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const values = read();
    const file = new Blob([JSON.stringify({ ban: '2026-12-26', ...values }, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'NTS-' + values.cap.replace(/[^a-zA-Z0-9_-]/g, '_') + '-' + values.luot + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 3000);
    exported = JSON.stringify(values);
    $('saved').textContent = 'Đã tạo phiếu ' + link.download;
  });
  $('new').addEventListener('click', () => {
    const values = read();
    if (JSON.stringify(values) !== exported && !confirm('Lượt này chưa tải phiếu. Xóa câu trả lời để bắt đầu lượt tiếp theo?')) return;
    form.reset();
    for (const k of ['cap', 'doi', 'seed']) form.elements.namedItem(k).value = values[k];
    form.elements.namedItem('luot').value = Number(values.luot) + 1;
    save();
  });
})();
