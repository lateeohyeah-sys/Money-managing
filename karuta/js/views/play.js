// Tab Chơi: ván karuta là chính, bên dưới là các bài luyện riêng từng góc.
import { CONFUSABLES, SETS, SITUATIONS, isStory } from '../cards.js';
import { READINGS } from '../data/am-doc.js';
import { TRAPS } from '../han.js';
import { picture, sky } from '../face.js';
import { met, renewed } from '../session.js';
import { state } from '../store.js';
import { h, icon } from '../ui.js';
import { MODES, RIVALS, prefs } from './karuta.js';

const DICH_ART = 151; // thẻ mượn hình cho dòng Dịch lời thoại

function render(root, { go }) {
  const st = state();
  const known = met(st);
  const has = (n) => !!st.cards[n] && !renewed(st, n);
  const fan = (known.length >= 3 ? [...known].sort((a, b) => st.cards[b].last - st.cards[a].last || b - a) : [71, 10, 53]).slice(0, 3);

  const start = h('button', { type: 'button', class: 'btn main wide', onclick: () => go('karuta') }, 'Vào sân');
  const rivals = h(
    'div',
    { class: 'rivals', role: 'radiogroup', 'aria-label': 'Đối thủ' },
    RIVALS.map((r, i) =>
      h(
        'button',
        { type: 'button', role: 'radio', class: 'rival', 'aria-checked': String(prefs.rival === i), onclick: (e) => pick(rivals, e, () => (prefs.rival = i)) },
        h('img', { src: `img/${r.img}.webp`, alt: '', width: 240, height: 240 }),
        h('b', { lang: 'ja', class: 'jp' }, r.jp),
        h('small', null, `${String(r.sec).replace('.', ',')} giây`),
      ),
    ),
  );
  const modes = h(
    'div',
    { class: 'modes', role: 'radiogroup', 'aria-label': 'Kiểu chơi' },
    MODES.map((m) => h('button', { type: 'button', role: 'radio', class: 'seg', 'aria-checked': String(prefs.mode === m.id), onclick: (e) => pick(modes, e, () => (prefs.mode = m.id)) }, h('b', null, m.name), h('small', null, m.hint))),
  );
  const pick = (box, e, fn) => {
    fn();
    for (const b of box.children) b.setAttribute('aria-checked', String(b === e.currentTarget));
  };

  const enough = known.length >= 6;
  if (!enough) start.disabled = true;

  const groups = CONFUSABLES.filter((g) => g.ids.every(has)).length;
  const sure = (list) => list.filter((k) => st.reads[k]?.[0] >= 2).length;
  const reads = sure(Object.keys(READINGS));
  const traps = sure(TRAPS.map((x) => `hv:${x.w}`));
  const combos = SETS.filter((x) => x.combo.cards.every(has)).length;
  const scenes = SITUATIONS.filter((x) => x.cards.every(has)).length;
  const lines = known.filter((n) => isStory(n) && !st.cards[n].raw).length;
  const rows = [
    ['dich', 'Dịch lời thoại', lines ? `${lines} câu trong truyện, nhìn tiếng Việt nói tiếng Nhật` : 'Mở khi học thẻ lời thoại đầu tiên', lines > 0, [DICH_ART]],
    ['phan-biet', 'Phân biệt thẻ dễ lẫn', groups ? `${groups} trên ${CONFUSABLES.length} nhóm đã mở` : 'Mở khi học đủ các thẻ trong một nhóm', groups > 0, [1, 2]],
    ['am-doc', 'Bẫy âm đọc', `Đã chắc ${reads} trên ${Object.keys(READINGS).length} chữ, kiểu 月末 đọc sao cho đúng`, true, [10]],
    ['han-viet', 'Bẫy Hán Việt', `Đã chắc ${traps} trên ${TRAPS.length} từ, kiểu 必要 không phải là "tất yếu"`, true, [123]],
    ['ghep-cau', 'Ghép câu', combos ? `${combos} trên ${SETS.length} câu nhiều thẻ đã mở` : 'Mở khi học đủ các thẻ trong một câu', combos > 0, [34, 38]],
    ['tinh-huong', 'Cần nói gì?', scenes ? `${scenes} trên ${SITUATIONS.length} tình huống đã mở` : 'Mở khi học đủ bốn thẻ của một tình huống', scenes > 0, [26]],
    ['nghe', 'Nghe rảnh tay', known.length ? 'Khoá màn hình vẫn nghe được' : 'Mở sau lượt học đầu tiên', known.length > 0, [111]],
  ];

  root.append(
    h(
      'div',
      { class: 'page play' },
      h(
        'section',
        { class: 'mat' },
        h('div', { class: 'fan', 'aria-hidden': 'true' }, fan.map((n) => h('span', { class: 'fuda', style: sky(n) }, picture(n)))),
        h('h1', null, 'Karuta'),
        h('p', null, 'Nghe đọc, chạm vào hình trước đối thủ. Chạm nhầm là お手つき, mất thẻ.'),
      ),
      h('h2', null, 'Đối thủ'),
      rivals,
      h('h2', null, 'Kiểu chơi'),
      modes,
      h('div', { class: 'start' }, start, enough ? null : h('p', { class: 'sub' }, `Cần ít nhất 6 thẻ đã học, bạn đang có ${known.length}.`)),
      h('h2', null, 'Luyện riêng'),
      h(
        'div',
        { class: 'rows' },
        rows.map(([to, title, sub, on, arts]) =>
          h('button', { type: 'button', class: 'row', disabled: !on, onclick: () => go(to) }, h('span', { class: 'thumb', style: sky(arts[0]) }, picture(arts[0], { lazy: true })), h('span', { class: 'row-tx' }, h('b', null, title), h('small', null, sub)), icon('next', 20)),
        ),
      ),
    ),
  );
  return null;
}
export default { render };
