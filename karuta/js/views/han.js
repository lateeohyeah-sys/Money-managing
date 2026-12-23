// Hán Việt trên màn hình: gỡ mặt thẻ ra từng mảnh, giải nghĩa từ trong câu, trang của từng chữ, bảng đoán âm On.
import { HEADS, KANJI, TAILS, amLine, cardsWith, kanjiIn, piecesOf, tailOf, wordsIn, wordsWith } from '../han.js';
import { plain } from '../text.js';
import { h, icon, jp, mixed, sheet } from '../ui.js';
import { miniCard } from './report.js';

const ja = (t, cls = '') => h('span', { lang: 'ja', class: `jp ${cls}` }, t);
const amTag = (am) => (am ? h('b', { class: 'am' }, am) : null);
const like = (k, start = 'như ') => (k.vd ? [start, h('b', null, k.vd)] : null);

/** "融 dung: tan ra, như dung hoà". gloss: nghĩa đã ghi ngay phía trên, trùng thì không lặp lại. skip: chữ khỏi giải nghĩa. */
function roots(han, { gloss = '', skip = '' } = {}) {
  const list = kanjiIn(han)
    .filter((c) => c !== skip)
    .map((c) => KANJI.get(c));
  const same = (k) => list.length === 1 && gloss && (k.ng.includes(gloss) || gloss.includes(k.ng.split(/[,;(]/)[0].trim()));
  return list
    .map((k) => {
      if (same(k)) return k.vd ? h('span', { class: 'root' }, ja(k.c), ' ', like(k)) : null;
      return h('span', { class: 'root' }, ja(k.c), k.am ? ` ${k.am}: ` : ': ', k.ng, k.vd ? ', ' : '', like(k));
    })
    .filter(Boolean);
}

/** Một dòng: chữ Nhật bên trái, âm Hán Việt và nghĩa bên phải. Có chữ Hán thì bấm vào xem trang của chữ. */
function row(face, han, right) {
  const kids = [h('span', { class: 'bit-jp' }, face), h('span', { class: 'bit-tx' }, right)];
  return kanjiIn(han).length ? h('button', { type: 'button', class: 'bit', onclick: (e) => (e.stopPropagation(), openKanji(han)) }, kids, icon('next', 16)) : h('div', { class: 'bit' }, kids);
}

/** Gỡ từng chữ của mặt thẻ, rồi ghép lại. open: mở sẵn; đóng thì chỉ còn một dòng âm Hán Việt. */
export function pieces(n, open = true) {
  const { list, whole } = piecesOf(n);
  const line = amLine(n);
  const width = Math.min(118, Math.max(...list.map((p) => plain(p.jp).length)) * 21 + 2);
  return h(
    'details',
    { class: 'bits', open, style: { '--w': `${width}px` } },
    h('summary', null, h('span', { class: 'when-shut' }, line ? h('b', { class: 'am' }, line) : 'Gỡ từng chữ'), h('span', { class: 'when-open' }, 'Gỡ từng chữ'), icon('next', 18)),
    list.map((p) => row(jp(p.jp), p.han, [amTag(p.am), h('span', { class: 'mean' }, p.ng), roots(p.han, { gloss: p.ng })])),
    h('p', { class: 'whole' }, h('span', { class: 'memo-by' }, 'Ghép lại: '), mixed(whole)),
  );
}

const RELS = { '=': ['same', 'giống tiếng Việt'], '!': ['off', 'coi chừng, lệch nghĩa'] };
/** Một từ, kèm so sánh với tiếng Việt. skip: chữ đang xem trang, khỏi giải nghĩa lại. */
function wordRow(x, skip = '') {
  const rel = RELS[x.rel];
  return row(ja(h('ruby', null, x.w, h('rt', null, x.rd))), x.w, [
    amTag(x.am),
    h('span', { class: 'mean' }, x.ng),
    rel ? h('span', { class: `rel ${rel[0]}` }, rel[1]) : null,
    x.rel === '!' ? h('span', { class: 'root' }, mixed(x.note)) : x.rel === '~' ? h('span', { class: 'root' }, 'gần với ', h('b', null, x.note)) : x.rel === '=' ? null : roots(x.w, { skip }),
  ]);
}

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
    single.length ? h('div', { class: 'singles' }, single.map((c) => h('button', { type: 'button', class: 'single', onclick: () => openKanji(c) }, ja(c), ' ', KANJI.get(c).am || KANJI.get(c).ng))) : null,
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
  return h('p', { class: 'sub' }, hit ? [`Đuôi ${t.vi} thường thành ${t.ja}: `, ex] : ['Chữ này đọc khác quy tắc thường gặp: ', ex], ' ', h('button', { type: 'button', class: 'link in', onclick: openRules }, 'Xem quy tắc'));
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

// ---------- Đoán âm On ----------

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
    'Đoán âm On từ âm Hán Việt',
    () =>
      h(
        'div',
        { class: 'rules' },
        h('p', null, 'Tiếng Việt và tiếng Nhật cùng mượn âm từ tiếng Hán, nên biết âm Hán Việt là đoán được gần hết âm On. Phần trăm là số chữ đúng quy tắc, đo trên hơn 2.100 chữ thường dùng (Jōyō).'),
        h('h3', null, 'Nhìn đuôi trước'),
        TAILS.map((r) => line(r, 'Đuôi')),
        h('p', { class: 'sub' }, 'Không có đuôi (hoá, ý, lý) thì âm On hầu như cũng không có ん, く, つ. Còn đọc ngắn hay kéo dài thì phải nhớ riêng.'),
        h('h3', null, 'Rồi nhìn âm đầu'),
        HEADS.map((r) => line(r, 'Âm đầu')),
        h('p', null, 'Quy tắc chỉ dùng cho âm On. Âm Nhật như ', ja('きく'), ' (', ja('利く'), '), ', ja('とおる'), ' (', ja('通る'), ') thì học theo từng từ.'),
      ),
    { full: true },
  );
}

/** Lời giải của bài "Bẫy Hán Việt". */
export const explain = (x) => (x.rel === '=' ? h('p', { class: 'memo' }, 'Hiểu thẳng được: ', ja(x.w), ' là ', h('b', null, x.ng), '.') : h('p', { class: 'memo' }, ja(x.w), ' ở đây là ', h('b', null, x.ng), '. ', mixed(x.note)));
