// Tra Hán Việt: âm và nghĩa của từng chữ, từng mảnh của thẻ, từng từ trong câu; và quy tắc đoán âm On.
import { CARDS, card, easyOf, extras, isPattern, mainJp } from './cards.js';
import { CHU } from './data/chu-han.js';
import { OWN, PARTS, WORDS } from './data/han-viet.js';
import { fold, plain, rubyRuns, toHira } from './text.js';

/** chữ → { c, am: âm Hán Việt, on: [âm On viết bằng hiragana], ng: nghĩa, vd: từ Việt quen } */
export const KANJI = new Map(
  CHU.trim()
    .split('\n')
    .map((l) => {
      const [c, am, on, ng, vd] = l.split('|');
      return [c, { c, am, on: on ? on.split('・').map(toHira) : [], ng, vd }];
    }),
);

/** Các chữ Hán trong một đoạn, mỗi chữ một lần. */
export const kanjiIn = (t) => [...new Set(t)].filter((c) => KANJI.has(c));

/** Âm Hán Việt của cả từ: 融通 → "dung thông". 々 đọc lại chữ đứng trước. */
export const amOf = (t) => OWN[t] || [...t].map((c, i, all) => KANJI.get(c === '々' ? all[i - 1] : c)?.am).filter(Boolean).join(' ');

/** Chữ có từ Việt quen đi kèm thì âm Hán Việt mới là chỗ bám. "Khào", "niết" thì chỉ thêm việc phải nhớ, nên không hiện. */
export const known = (c) => !!KANJI.get(c).vd;

/**
 * Gỡ thẻ: các mảnh { jp, ng, han, am, like } và câu ghép lại.
 * han: những chữ Hán của mảnh, kể cả chữ gốc khi thẻ viết bằng kana. am: âm Hán Việt, trống khi không giúp gì.
 * like: từ Việt quen có cùng chữ. plain: nghĩa đã đủ rõ, khỏi giải thêm từng chữ.
 */
export function piecesOf(n) {
  const [list, whole = '', aside = ''] = PARTS[n];
  return {
    whole,
    aside,
    list: list.map(([jp, ng, root = '', like]) => {
      const han = root || plain(jp).replace(/[\u3040-\u30ff\u3000\s]/g, '');
      const all = kanjiIn(han);
      const am = like !== '' && all.length && all.every(known) ? amOf(root || plain(jp)) : '';
      const said = ` ${ng.toLowerCase()} `.includes(` ${am} `); // nghĩa đã là chính âm đó: 頭 "đầu", 茶 "trà"
      const own = like === undefined && am && !said && all.length === 1 ? KANJI.get(all[0]).vd : '';
      return { jp, ng, han, am, like: like === '=' ? '' : like || own, plain: said || like !== undefined };
    }),
  };
}
/** Mặt thẻ cắt theo ranh giới các mảnh nghĩa, để chữ dài xuống dòng không gãy giữa từ: そんなつもり / じゃない. */
export function faceParts(n) {
  const face = card(n).jp;
  const text = plain(face);
  if (text.length < 7) return [face]; // ngắn thì dòng nào cũng vừa
  const cuts = new Set();
  let at = 0;
  for (const [m] of [...PARTS[n][0], ['']]) {
    const i = m ? text.indexOf(plain(m), at) : text.length; // mảnh rỗng ở cuối là phần đuôi, như んですけど
    if (i < 0) continue;
    const cut = at + text.slice(at, i).lastIndexOf('、') + 1; // dấu 、 ở lại dòng trên, dấu 〜 đi theo chữ sau nó
    const rest = (plain(m) || text.slice(at)).replace(/[〜、]/g, '');
    if (/[^〜]/.test(text.slice(0, cut)) && !/^[ぁ-ん]?$/.test(rest)) cuts.add(cut); // một chữ kana lẻ (で, か, も) thì dính với chữ trước
    at = i + plain(m).length;
  }
  const out = [''];
  let pos = 0;
  const add = (t, m) => {
    if (cuts.has(pos)) out.push('');
    out[out.length - 1] += m;
    pos += t.length;
  };
  for (const { t, r } of rubyRuns(face)) r ? add(t, `{${t}|${r}}`) : [...t].forEach((c) => add(c, c));
  return out;
}

/**
 * Âm Hán Việt của mặt thẻ, chỗ bám để đoán nghĩa hoặc nhớ lại: "dung thông · lợi".
 * Chỉ có khi âm đủ gợi ra cả thẻ: không phải mẫu câu, chữ nào cũng quen tai, và không chỉ có một chữ lọt giữa đám kana.
 */
export function amLine(n) {
  if (isPattern(n)) return '';
  const { list } = piecesOf(n);
  const han = list.filter((p) => kanjiIn(plain(p.jp)).length);
  const alone = han.length === 1 && list.length > 1 && kanjiIn(han[0].jp).length === 1;
  return !alone && han.every((p) => p.am) ? han.map((p) => p.am).join(' · ') : '';
}
/** Đủ âm của mặt thẻ, kể cả âm lạ tai: chỉ để tìm kiếm. */
export const amAll = (n) => amOf(plain(card(n).jp));

// ---------- Từ trong câu ----------

const readings = new Map();
for (const c of CARDS) for (const t of [c.jp, mainJp(c.n), ...extras(c.n).map((x) => x.jp), easyOf(c.n)?.jp || '']) for (const r of rubyRuns(t.replace(/\*/g, ''))) if (r.r && !readings.has(r.t)) readings.set(r.t, r.r);

/** từ → { w, rd: cách đọc, am, rel: '=' cùng nghĩa, '~' gần nghĩa, '!' lệch nghĩa, '' không có trong tiếng Việt, ng, note } */
export const WORD = new Map(
  WORDS.trim()
    .split('\n')
    .map((l) => {
      const [w, rel, ng, note] = l.split('|');
      return [w, { w, rd: readings.get(w), am: amOf(w), rel, ng, note }];
    }),
);

/** Những từ hỏi được trong bài Bẫy Hán Việt: cùng nghĩa hẳn, hoặc lệch nghĩa. */
export const TRAPS = [...WORD.values()].filter((x) => x.rel === '=' || x.rel === '!');

/** Từ Hán trong câu chính, theo thứ tự xuất hiện, và những chữ lẻ còn lại (進む, 遅れる…). Bỏ phần đã gỡ ở mặt thẻ. */
export function wordsIn(n) {
  const face = plain(card(n).jp);
  const words = [];
  let rest = '';
  for (const r of rubyRuns(mainJp(n).replace(/\*/g, ''))) {
    if (!r.r || face.includes(r.t)) continue;
    const w = WORD.get(r.t);
    if (!w) rest += r.t;
    else if (!words.includes(w)) words.push(w);
  }
  const shown = face + words.map((w) => w.w).join('');
  return { words, single: kanjiIn(rest).filter((c) => !shown.includes(c)) };
}

/** Các thẻ có chữ này trên mặt thẻ (kể cả chữ gốc của phần viết bằng kana). */
export const cardsWith = (c) => CARDS.filter((x) => plain(x.jp).includes(c) || PARTS[x.n][0].some((p) => p[2]?.includes(c))).map((x) => x.n);
/** Các từ đã giải nghĩa có chữ này. */
export const wordsWith = (c) => [...WORD.values()].filter((x) => x.w.includes(c));

/** Chữ nối từ hai thẻ trở lên, nhiều thẻ đứng trước. */
export const HUBS = [...KANJI.keys()]
  .map((c) => ({ ...KANJI.get(c), cards: cardsWith(c) }))
  .filter((x) => x.am && x.cards.length > 1)
  .sort((a, b) => b.cards.length - a.cards.length || a.cards[0] - b.cards[0]);

// ---------- Đoán âm On ----------
// pct: đo trên 2.136 chữ Jōyō bằng tools/han-viet.mjs, tính là đúng khi có một âm On theo quy tắc.

export const TAILS = [
  { vi: 'c, ch', ja: 'く hoặc き', pct: 99, ends: ['c', 'ch'], fits: (on) => /.[クキくき]$/.test(on), ex: ['客', '的', '確'] },
  { vi: 't', ja: 'つ hoặc ち', pct: 95, ends: ['t'], fits: (on) => /.[ツチつち]$/.test(on), ex: ['結', '一', '質'] },
  { vi: 'n, m', ja: 'ん', pct: 99, ends: ['n', 'm'], fits: (on) => /[ンん]$/.test(on), ex: ['案', '金', '音'] },
  { vi: 'ng, nh', ja: 'âm dài う hoặc い', pct: 99, ends: ['ng', 'nh'], fits: (on) => /.[ウイうい]$/.test(on), ex: ['通', '当', '定'] },
  { vi: 'p', ja: 'âm dài う', pct: 100, ends: ['p'], fits: (on) => /.[ウイうい]$/.test(on), ex: ['合', '業', '入'] },
];
export const HEADS = [
  { vi: 'l', ja: 'r', pct: 98, ex: ['来', '理', '連'] },
  { vi: 'ng, ngh', ja: 'g, k', pct: 100, ex: ['外', '議', '業'] },
  { vi: 'b, ph', ja: 'h, b', pct: 97, ex: ['反', '分', '報'] },
  { vi: 'm', ja: 'm, b', pct: 96, ex: ['明', '目', '売'] },
  { vi: 'h, c, k, kh, gi, qu', ja: 'k, g', pct: 97, ex: ['会', '開', '感'] },
  { vi: 'đ', ja: 't, d', pct: 99, ex: ['対', '定', '電'] },
  { vi: 't, s', ja: 's, z', pct: 93, ex: ['新', '先', '生'] },
];
const lastOf = (am) => fold(am).match(/(ng|nh|ch|[ncmtp])$/)?.[1];
/** Quy tắc hợp với đuôi của một âm Hán Việt, hoặc undefined khi âm không có đuôi phụ âm. */
export const tailOf = (am) => TAILS.find((t) => t.ends.includes(lastOf(am)));
