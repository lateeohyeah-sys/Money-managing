// Các mảnh của một thẻ dùng chung cho lúc học, lúc tra và trong trò chơi.
import * as audio from './audio.js';
import { card, easyOf, extras, imgOf, isPattern, isStory, setOf, skyOf } from './cards.js';
import { PITCH } from './data/cao-do.js';
import { lookLine, marks } from './marks.js';
import { save, state } from './store.js';
import { kana, pitchRuns, plain } from './text.js';
import { chunks, h, icon, jp, lightUp, mixed, toast } from './ui.js';

// ---------- Tiếng ----------

/** Đọc một câu và tô sáng theo từng mảnh. Tắt tiếng thì thôi. more: { onStart, onMute } như audio.play. */
export function speak(id, el = null, text = '', more = {}) {
  const { set } = state();
  if (!set.sound) return Promise.resolve(false);
  return audio.play(id, { rate: set.rate, text: kana(text || ''), onMark: el ? (i) => lightUp(el, i) : null, ...more });
}

/** Bật hay tắt giọng đọc. Màn học nghe sự kiện này để vẽ lại nút loa trên góc. */
export function setSound(on) {
  const st = state();
  st.set.sound = on;
  st.setAt = Date.now();
  if (!on) audio.stop();
  save();
  dispatchEvent(new Event('karuta-sound'));
}

/** Nút loa. Bấm lúc đang tắt tiếng thì nói rõ vì sao im, và cho bật lại ngay tại chỗ. */
export const speaker = (run, name = 'Nghe lại') =>
  h(
    'button',
    {
      type: 'button',
      class: 'say-btn',
      'aria-label': name,
      onclick: (e) => {
        e.stopPropagation();
        if (state().set.sound) run();
        else toast('Giọng đọc đang tắt.', { label: 'Bật và nghe', run: () => (setSound(true), run()) });
      },
    },
    icon('sound', 22),
  );

/** Câu bấm vào là nghe. */
function tappable(el, run) {
  el.classList.add('tap');
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.addEventListener('click', (e) => (e.stopPropagation(), run()));
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      run();
    }
  });
  return el;
}

// ---------- Hình ----------

/** Màu nền của hình là tối hay sáng, để chọn màu nút đè lên. */
export function toneOf(hex) {
  const v = parseInt(hex.slice(1), 16);
  return 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255) < 130 ? 'dark' : 'light';
}

/** Hình và dấu chỉ đè lên trên. asking: đang hỏi, nên dùng bản hình không có chữ của đáp án. */
export const picture = (n, { cls = '', lazy = false, asking = false } = {}) =>
  h('span', { class: `art ${cls}` }, h('img', { src: imgOf(n, asking), alt: '', width: 900, height: 600, decoding: 'async', loading: lazy ? 'lazy' : null, draggable: 'false' }), marks(n));

/** "Trong hình: tay áo dài quá gối…" Tả hình, chưa nói nghĩa. */
export const look = (n) => h('p', { class: 'look' }, h('span', { class: 'memo-by' }, 'Trong hình: '), lookLine(n)[0].toLowerCase(), lookLine(n).slice(1));

/** Các dải màu ở một mép hình (xem data/mau.js) thành một nền chuyển màu sắc nét. */
const bands = (edge) => {
  const p = edge.split(' ');
  const out = [];
  for (let i = 0, at = 0; i < p.length; at = p[i + 1], i += 2) out.push(`${p[i]} ${at}% ${p[i + 1] ?? 100}%`);
  return `linear-gradient(${out})`;
};
/** --sky: màu trên cùng của hình. --side: nền hai bên, nối tiếp đúng mép trái và mép phải của hình. */
export const sky = (n) => {
  const [top, edges] = skyOf(n);
  const [left, right = left] = edges.split('|');
  return { '--sky': top, '--side': `${bands(left)} 0 0 / 50.5% 100% no-repeat, ${bands(right)} 100% 0 / 50.5% 100% no-repeat` };
};

// ---------- Chữ ----------

const sizeClass = (n) => {
  const len = plain(card(n).jp).length;
  return len <= 5 ? 'xl' : len <= 8 ? 'lg' : len <= 11 ? 'md' : 'sm';
};

/** Mặt chữ của thẻ, kèm loa. */
export function headword(n, { sound = true, small = false } = {}) {
  const c = card(n);
  const word = jp(c.jp, `word ${small ? 'sm' : sizeClass(n)}`);
  const run = () => speak(`h${n}`, null, c.jp);
  return { el: h('div', { class: 'head' }, sound ? tappable(word, run) : word, sound ? speaker(run) : null), play: run };
}

/** Đường lên xuống giọng của từ: gạch trên là giọng cao, hết gạch là hạ. Mẫu câu thì không có, vì ruột câu thay đổi. */
export function pitch(n) {
  if (!PITCH[n]) return null;
  const line = pitchRuns(PITCH[n]).map((runs) => h('span', { class: 'pitch-part' }, runs.map((r) => h('span', { class: r.up ? `up${r.drop ? ' drop' : ''}` : null }, r.t))));
  return h('p', { class: 'hint-line' }, 'Lên xuống giọng: ', h('span', { lang: 'ja', class: 'jp pitch' }, line), h('small', null, 'Có gạch trên đầu thì đọc cao, tới chỗ móc thì hạ xuống.'));
}

export const kindName = (n) => (isPattern(n) ? 'Mẫu câu' : isStory(n) ? 'Lời thoại' : 'Từ');
export const setTag = (n) => h('span', { class: 'set-tag', style: { '--set': setOf(n).color } }, setOf(n).title);

/** Câu tiếng Nhật, loa đọc cả câu ngay sau dấu chấm, rồi câu tiếng Việt. */
export function spoken(line, run, vi = null) {
  tappable(line, run);
  return h('div', { class: 'sent' }, line, speaker(run, 'Nghe cả câu'), vi);
}

/** Câu chính: tiếng Nhật (sáng theo giọng) và tiếng Việt cùng màu. */
export function sentence(n, { vi = true } = {}) {
  const c = card(n);
  const p = c.k === 'p';
  const line = p ? chunks(c.sj, 'ja', 'line') : jp(c.ex[0], 'line hl');
  const run = (more) => speak(`s${n}`, line, p ? c.sj.map((x) => x[1]).join('') : c.ex[0], more);
  return { el: spoken(line, () => run(), vi ? viLine(n) : null), line, play: run };
}
export function viLine(n, cls = 'vi') {
  const c = card(n);
  return c.k === 'p' ? h('p', { class: cls }, chunks(c.st, 'vi')) : h('p', { class: `${cls} hl` }, mixed(c.ex[1]));
}

/** Câu thoại nằm ở chap nào, lúc đó đang có chuyện gì. Thẻ công sở thì không có. */
export const from = (n) => {
  const { src } = card(n);
  return src ? h('p', { class: 'from' }, h('span', { class: 'memo-by' }, `Chap ${src[0]}: `), src[1]) : null;
};

/** Mẹo nhớ của PDF, và mẹo tự viết nếu có. */
export function memo(n) {
  const c = card(n);
  const own = state().tips[n];
  return [
    c.mn || c.tip ? h('p', { class: 'memo' }, mixed(c.mn || c.tip)) : null,
    own ? h('p', { class: 'memo own' }, h('span', { class: 'memo-by' }, 'Mẹo của bạn: '), own) : null,
    c.warn ? h('p', { class: 'memo warn' }, h('span', { class: 'memo-by' }, 'Coi chừng: '), mixed(c.warn)) : null,
    c.more ? h('p', { class: 'memo' }, mixed(c.more)) : null,
  ];
}

/** Chú ý cách đọc. */
export const notes = (n) => {
  const list = card(n).notes || [];
  return list.length
    ? h('dl', { class: 'notes' }, list.map(([w, r, why]) => h('div', null, h('dt', { lang: 'ja', class: 'jp' }, w, ' ', h('span', { class: 'rd' }, r)), h('dd', null, mixed(why)))))
    : null;
};

/** Một câu phụ (thay ruột, hay đi với, ngược lại): bấm để nghe. hidden: che tiếng Nhật, chạm mới hiện. */
export function extraRow(x, { hidden = false } = {}) {
  const line = jp(x.jp, 'line sm hl');
  const row = h('div', { class: `extra${hidden ? ' veiled' : ''}` }, h('p', { class: 'vi' }, mixed(x.vi)), h('div', { class: 'extra-ja' }, line, icon('sound', 20)));
  const run = () => {
    row.classList.remove('veiled');
    speak(x.id, line, x.jp);
  };
  tappable(row, run);
  if (hidden) row.setAttribute('aria-label', 'Chạm để xem câu tiếng Nhật');
  return row;
}

/** Cùng ý đó, nói bằng từ dễ hơn. Mặt thẻ vốn đã là câu hằng ngày thì không có. */
export function easier(n) {
  const x = easyOf(n);
  return x ? h('div', { class: 'easier' }, h('p', { class: 'cap' }, 'Nói dễ hơn'), extraRow(x)) : null;
}

/** Thẻ đã đổi câu: trước đây là câu gì. */
export const formerly = (n) => {
  const { was } = card(n);
  return was ? h('p', { class: 'sub' }, 'Trước bản 1.5 thẻ này là ', jp(was[0]), ` (${was[1]}). Câu đó không sai, chỉ là ít ai nói hằng ngày.`) : null;
};

export const extrasTitle = (n) => (isPattern(n) ? 'Thay ruột' : isStory(n) ? 'Dùng ngoài đời' : 'Hay đi với');

/** Câu phụ để thử thêm khi lật thẻ: mỗi lần ôn một câu khác. */
export function oneExtra(n) {
  const list = extras(n);
  const c = state().cards[n];
  const x = list[(c?.reps || 0) % list.length];
  return h('div', { class: 'more-try' }, h('p', { class: 'cap' }, x.ant ? 'Ngược lại' : extrasTitle(n)), extraRow(x, { hidden: true }));
}
