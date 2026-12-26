// Cài đặt phần dẫn tập: dùng chung cho màn hình dẫn tập và mục Cài đặt.

import { state, setSettings } from './store.js';
import { esc } from './util.js';
import { setSound, unlock, beep, say, hasVoice, canKeepAwake } from './sound.js';

const SEGS = [
  ['sound', 'Âm thanh', [['off', 'Tắt'], ['beep', 'Tiếng bíp'], ['voice', 'Giọng đọc']]],
  ['auto', 'Hết giờ nghỉ', [['off', 'Chờ bấm'], ['set', 'Tự sang set'], ['all', 'Tự chạy hết']]],
  ['rest', 'Nghỉ giữa các set planche', [[120, '2:00'], [150, '2:30'], [180, '3:00']]],
  ['prep', 'Giây vào thế trước khi giữ', [[3, '3'], [5, '5'], [8, '8'], [10, '10']]],
];

const HINTS = {
  sound: { off: 'Chỉ nhìn màn hình.', beep: 'Không nghe thấy thì tắt chế độ im lặng của iPhone.', voice: 'Đọc tên bài, mấu chốt, số lần và lúc hết giờ nghỉ.' },
  auto: { off: 'Set nào cũng chờ bạn bấm.', set: 'Hết nghỉ là đếm vào thế cho set sau. Bài mới thì chờ bạn xem hình rồi bấm.', all: 'Cả bài mới cũng tự chạy. Riêng HSPU, hop, flare, press thì bấm khi xong set, vì mỗi lần dài ngắn khác nhau.' },
};

/** Các ô chọn của phần dẫn tập. */
export function prefsHTML() {
  const p = state.settings.trainer;
  const segs = SEGS.map(([key, label, opts]) => {
    const hint = HINTS[key]?.[p[key]] || '';
    const noVoice = key === 'sound' && p.sound === 'voice' && hasVoice() === false;
    return `<div class="pref"><span class="pref-label" id="pref-${key}">${esc(label)}</span>
      <div class="seg" role="radiogroup" aria-labelledby="pref-${key}">${opts
        .map(([v, l]) => `<button type="button" data-pref="${key}" data-v="${v}" class="${p[key] === v ? 'on' : ''}" role="radio" aria-checked="${p[key] === v}">${esc(l)}</button>`)
        .join('')}</div>
      ${hint ? `<p class="hint">${esc(noVoice ? 'Máy chưa có giọng tiếng Việt: Cài đặt iPhone › Trợ năng › Nội dung được đọc › Giọng nói › Tiếng Việt.' : hint)}</p>` : ''}</div>`;
  }).join('');
  return `<div class="card prefs">${segs}
    <label class="row toggle-row pref-row"><span class="row-main"><span class="row-title">Đếm nhịp từng lần</span><span class="row-sub">Hình chạy và đếm theo nhịp hạ 3 giây, đẩy 1 giây</span></span>
      <span class="switch"><input type="checkbox" data-pref="tempo" ${p.tempo ? 'checked' : ''}><span></span></span></label>
    ${canKeepAwake() ? '' : '<p class="hint">Máy này không cho trang web giữ sáng màn hình. Để máy không tự tắt khi tập: Cài đặt iPhone › Màn hình & Độ sáng › Tự động khoá.</p>'}
  </div>`;
}

const save = (patch) => setSettings({ trainer: { ...state.settings.trainer, ...patch } });

/** Xử lý một lần chạm vào ô chọn. Trả về true nếu đúng là của phần này. */
export function handlePrefClick(e) {
  const b = e.target.closest('button[data-pref]');
  if (!b) return false;
  const key = b.dataset.pref;
  const v = ['prep', 'rest'].includes(key) ? Number(b.dataset.v) : b.dataset.v;
  save({ [key]: v });
  if (key === 'sound') {
    setSound(v);
    Promise.resolve(unlock()).then(() => v !== 'off' && beep('low'));
    say('Mình sẽ đọc như thế này khi bạn tập.');
  }
  return true;
}

export function handlePrefChange(e) {
  if (!e.target.matches('input[data-pref="tempo"]')) return false;
  save({ tempo: e.target.checked });
  return true;
}
