// Tìm thẻ: gõ chữ Nhật, kana, romaji, tiếng Việt hoặc âm Hán Việt (có dấu hay không đều được).
import { CARDS, easyOf } from './cards.js';
import { amAll, wordsIn } from './han.js';
import { fold, kana, looseRomaji, plain, romaji, toHira } from './text.js';

let index = null;
const build = () =>
  CARDS.map((c) => {
    const p = c.k === 'p';
    const easy = easyOf(c.n);
    const ja = [c.jp, ...(p ? [c.sj.map((x) => x[1]).join(''), ...c.alt.map((x) => x[0])] : [c.ex[0], ...c.col.map((x) => x[0]), c.ant?.[0] || '']), easy?.jp || '', c.was?.[0] || ''];
    const vi = [c.vi, c.sv || '', ...(p ? [c.st.map((x) => x[1]).join(''), ...c.alt.map((x) => x[1])] : [c.ex[1], ...c.col.map((x) => x[1]), c.ant?.[1] || '']), easy?.vi || ''];
    const head = kana(c.jp);
    return {
      n: c.n,
      face: plain(c.jp),
      kana: toHira(head),
      ro: looseRomaji(romaji(head)),
      ja: ja.map((x) => `${plain(x)} ${toHira(kana(x))}`).join(' '),
      gloss: fold(`${c.vi} ${c.sv || ''}`),
      am: fold(amAll(c.n)),
      vi: fold(vi.join(' ').replace(/\*/g, '')),
      amIn: fold(wordsIn(c.n).words.map((w) => w.am).join(', ')),
    };
  });

/** Khớp từ đầu một âm tiết: "loi" ra LỢI, không ra "đội loi…". */
const starts = (text, q) => q.length > 1 && ` ${text}`.includes(` ${q}`);

/** Số thứ tự các thẻ khớp, khớp ngay mặt chữ thì đứng trước. */
export function search(q) {
  const raw = q.trim();
  if (!raw) return [];
  index ||= build();
  const v = fold(raw);
  const hira = toHira(raw);
  const latin = /^[a-z][a-z' -]*$/i.test(raw);
  const ro = latin ? looseRomaji(raw) : '';
  const score = (x) => {
    if (raw === String(x.n)) return 0;
    if (x.face.includes(raw) || x.kana.includes(hira)) return 1;
    if (ro.length > 1 && x.ro.startsWith(ro)) return 2;
    if (x.gloss.includes(v) || starts(x.am, v)) return 3;
    if (ro.length > 2 && x.ro.includes(ro)) return 4;
    if (x.ja.includes(raw) || x.ja.includes(hira)) return 5;
    if (x.vi.includes(v)) return 6;
    if (starts(x.amIn, v)) return 7;
    return 9;
  };
  return index
    .map((x) => [score(x), x.n])
    .filter(([s]) => s < 9)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(([, n]) => n);
}
