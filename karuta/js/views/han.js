// Hán Việt trên màn hình: gỡ mặt thẻ ra từng mảnh, giải nghĩa từ trong câu, trang của từng chữ, bảng đoán âm On.
import { HEADS, KANJI, TAILS, WORD, amLine, cardsWith, kanjiIn, known, piecesOf, tailOf, wordsIn, wordsWith } from '../han.js';
import { plain } from '../text.js';
import { h, icon, jp, mixed, sheet } from '../ui.js';
import { miniCard } from './report.js';

const ja = (t, cls = '') => h('span', { lang: 'ja', class: `jp ${cls}` }, t);
const amTag = (am) => (am ? h('b', { class: 'am' }, am) : null);

/** Từng chữ của một từ: "融 dung: tan ra, như dung hoà". Âm không có từ quen đi kèm thì chỉ nói nghĩa. skip: chữ khỏi giải. */
const roots = (han, skip = '') =>
  kanjiIn(han)
    .filter((c) => c !== skip)
    .map((c) => KANJI.get(c))
    .map((k) => h('span', { class: 'root' }, ja(k.c), k.vd ? ` ${k.am}: ` : ': ', k.ng, k.vd ? [', như ', h('b', null, k.vd)] : null));

/** Một dòng: chữ Nhật bên trái, âm Hán Việt và nghĩa bên phải. Có chữ Hán thì bấm vào xem trang của chữ. */
function row(face, han, right) {
  const kids = [h('span', { class: 'bit-jp' }, face), h('span', { class: 'bit-tx' }, right)];
  return kanjiIn(han).length ? h('button', { type: 'button', class: 'bit', onclick: (e) => (e.stopPropagation(), openKanji(han)) }, kids, icon('next', 16)) : h('div', { class: 'bit' }, kids);
}

/** Vế phải của một mảnh: âm Hán Việt, nghĩa, rồi chỗ bám vào tiếng Việt. */
function pieceText(p) {
  const w = p.am && WORD.get(p.han);
  if (w?.rel) return [...tied(w, p.ng)];
  const deep = !p.plain && kanjiIn(p.han).length > 1;
  return [amTag(p.am), p.ng === p.am ? null : h('span', { class: 'mean' }, p.ng, p.like ? [', như ', h('b', null, p.like)] : null), deep ? roots(p.han) : null];
}

/** Gỡ mặt thẻ ra từng mảnh, rồi ghép lại thành nghĩa đen. shut: gấp thành một dòng, bấm mới mở. */
export function pieces(n, { shut = false } = {}) {
  const { list, whole, aside } = piecesOf(n);
  const line = amLine(n);
  const width = Math.min(130, Math.max(...list.map((p) => plain(p.jp).length)) * 21 + 2);
  const kids = [
    list.map((p) => row(jp(p.jp), p.han, pieceText(p))),
    whole || aside ? h('p', { class: 'whole' }, list.length > 1 ? h('span', { class: 'memo-by' }, 'Ghép lại: ') : null, mixed(whole), aside ? h('span', { class: 'root' }, mixed(aside)) : null) : null,
  ];
  const style = { '--w': `${width}px` };
  return shut ? h('details', { class: 'bits', style }, h('summary', null, h('span', null, 'Gỡ từng chữ ', line ? h('b', { class: 'am' }, line) : null), icon('next', 18)), kids) : h('div', { class: 'bits', style }, kids);
}

const RELS = { '=': ['same', 'giống tiếng Việt'], '!': ['off', 'coi chừng, lệch nghĩa'] };
/** Từ mà tiếng Việt cũng có: nói rõ giống, gần hay lệch. */
const tied = (x, ng = x.ng) => [
  amTag(x.am),
  ng === x.am ? null : h('span', { class: 'mean' }, ng),
  RELS[x.rel] ? h('span', { class: `rel ${RELS[x.rel][0]}` }, RELS[x.rel][1]) : null,
  x.rel === '!' ? h('span', { class: 'root' }, mixed(x.note)) : x.rel === '~' && x.note !== x.am ? h('span', { class: 'root' }, 'gần với ', h('b', null, x.note)) : null,
];
/** Một từ, kèm so sánh với tiếng Việt. skip: chữ đang xem trang, khỏi giải nghĩa lại. */
const wordRow = (x, skip = '') => row(ja(h('ruby', null, x.w, h('rt', null, x.rd))), x.w, x.rel ? tied(x) : [kanjiIn(x.w).every(known) ? amTag(x.am) : null, h('span', { class: 'mean' }, x.ng), roots(x.w, skip)]);

/** Từ Hán trong câu chính, xếp gọn thành một dòng, bấm mới mở. */
export function sentenceWords(n, open = false) {
  const { words, single } = wordsIn(n);
  if (!words.length && !single.length) return null;
  const off = words.filter((x) => x.rel === '!').length;
  return h(
    'details',
    { class: 'bits quiet', open },
    h('summary', null, h('span', null, 'Chữ Hán trong câu', off ? h('span', { class: 'rel off' }, `${off} từ lệch nghĩa`) : null), icon('next', 18)),
    words.map((x) => wordRow(x)),
    single.length ? h('div', { class: 'singles' }, single.map((c) => h('button', { type: 'button', class: 'single', onclick: () => openKanji(c) }, ja(c), ' ', known(c) ? amTag(KANJI.get(c).am) : null, ' ', KANJI.get(c).ng.split(/[,;(]/)[0].trim()))) : null,
  );
}

// ---------- Trang của chữ ----------

/** han: một chữ, hoặc cả từ (mỗi chữ một mục). */
export function openKanji(han) {
  const list = kanjiIn(han);
  sheet(list.length > 1 ? `Các chữ ${list.join(' ')}` : `Chữ ${list[0]}`, () => list.map((c) => kanji(c, list.length > 1 ? han : '')), { full: true });
}

function rule(k) {
  const t = tailOf(k.am);
  if (!t || !k.on.length) return null;
  const hit = k.on.find((o) => t.fits(o));
  const ex = [h('b', null, k.am), ' → ', ja(hit || k.on[0]), '.'];
  return h('p', { class: 'sub' }, hit ? [`Cuối là ${t.vi} thì thường đọc ra ${t.ja}: `, ex] : ['Chữ này đọc khác quy tắc thường gặp: ', ex], ' ', h('button', { type: 'button', class: 'link in', onclick: openRules }, 'Xem cách đoán'));
}

/** from: từ vừa bấm vào, khi trang gồm nhiều chữ. Khi đó mỗi chữ chỉ kể vài từ và thẻ khác. */
function kanji(c, from) {
  const k = KANJI.get(c);
  const faces = cardsWith(c);
  const words = wordsWith(c).filter((x) => x.w !== from);
  return h(
    'section',
    { class: 'kanji' },
    h('div', { class: 'kanji-top' }, ja(c, 'kanji-big'), h('div', null, k.am ? h('b', { class: 'am' }, k.am) : h('span', { class: 'sub' }, c === '込' ? 'Chữ người Nhật tự tạo: bộ sước (đi) ghép với chữ nhập (vào). Không có âm Hán Việt.' : 'Chữ hiếm, không có âm Hán Việt quen dùng.'), h('p', { class: 'gloss' }, k.ng), k.vd ? h('p', null, 'Như trong ', h('b', null, k.vd), '.') : null)),
    k.on.length ? h('p', null, 'Âm On: ', ja(k.on.join('、'))) : null,
    rule(k),
    words.length ? [h('h3', null, 'Có trong các từ'), h('div', { class: 'word-list' }, words.slice(0, from ? 3 : 12).map((x) => wordRow(x, c)))] : null,
    faces.length ? [h('h3', null, 'Có trên mặt thẻ'), h('div', { class: 'mini-list' }, faces.slice(0, from ? 3 : 20).map((n) => miniCard(n)))] : null,
  );
}

// ---------- Đoán cách đọc ----------

export function openRules() {
  const line = (r, part) =>
    h(
      'div',
      { class: 'rule' },
      h('p', null, h('b', null, `${part} ${r.vi}`), ' → ', /[ぁ-ん]/.test(r.ja) ? mixed(`*${r.ja}*`) : h('b', null, r.ja)),
      h('p', { class: 'sub' }, r.ex.map((c, i) => [i ? ' · ' : '', h('span', null, ja(c), ` ${KANJI.get(c).am} `, ja(KANJI.get(c).on[0]))])),
      h('span', { class: 'rule-pct' }, `${r.pct}%`),
    );
  sheet(
    'Đoán cách đọc từ âm Hán Việt',
    () =>
      h(
        'div',
        { class: 'rules' },
        h('p', null, 'Âm Hán Việt và âm On cùng mượn từ tiếng Hán. Nên biết ', ja('通'), ' là ', h('b', null, 'thông'), ' thì đoán được âm On là ', ja('つう'), '.'),
        h('p', { class: 'sub' }, 'Số bên phải: bao nhiêu phần trăm chữ đúng như vậy, đếm trên hơn 2.100 chữ thường dùng.'),
        h('h3', null, 'Nhìn phần cuối trước'),
        TAILS.map((r) => line(r, 'Cuối là')),
        h('p', { class: 'sub' }, 'Cuối là nguyên âm (hoá, ý, lý) thì âm On hầu như không có ん, く, つ. Đọc ngắn hay kéo dài thì phải nhớ riêng.'),
        h('h3', null, 'Rồi nhìn phần đầu'),
        HEADS.map((r) => line(r, 'Đầu là')),
        h('p', null, 'Cách này chỉ dùng cho âm On, hay gặp trong từ ghép. Cách đọc thuần Nhật như ', ja('利く'), ' (', ja('きく'), ') thì học theo từng từ.'),
      ),
    { full: true },
  );
}

/** Lời giải của bài "Bẫy Hán Việt". */
export const explain = (x) => (x.rel === '=' ? h('p', { class: 'memo' }, 'Cứ hiểu như tiếng Việt: ', ja(x.w), ' là ', h('b', null, x.ng), '.') : h('p', { class: 'memo' }, ja(x.w), ' ở đây là ', h('b', null, x.ng), '. ', mixed(x.note)));
