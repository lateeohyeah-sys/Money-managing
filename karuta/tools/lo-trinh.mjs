// Sắp 150 thẻ thành 15 tầng × 10 thẻ, ghi ra js/data/lo-trinh.js.
//   node karuta/tools/lo-trinh.mjs
//
// Luật xếp (mỗi luật là một khoản phạt, thuật toán tìm cách xếp ít bị phạt nhất):
//  1. Mỗi tầng kết thúc bằng đúng một "Ghép câu", nên các thẻ của câu đó phải ở cùng tầng.
//  2. Thẻ dễ lẫn nhau (js/data/phan-biet.js) cách nhau ít nhất 2 tầng; cặp nào bị câu ghép giữ chung tầng
//     thì nằm ở hai nhóm 5 thẻ khác nhau.
//  3. Từ hay dùng ở công ty và từ có sao (có sẵn trong Mazii/file của người học) lên trước.
//  4. Mỗi tầng trộn 3–4 mẫu câu với 6–7 từ, lấy từ nhiều bộ khác nhau.
//  5. Trong một tầng, âm đầu (chữ trong vòng tròn) ít trùng nhau để còn làm gợi ý được.
//  6. Bốn thẻ của cùng một tình huống không rơi quá xa nhau, để sớm mở được tình huống đó.

import { writeFileSync } from 'node:fs';
import { CARDS } from '../js/data/the.js';
import { SETS, SITUATIONS } from '../js/data/bo.js';
import { CONFUSABLES } from '../js/data/phan-biet.js';

// Mức hay dùng ngoài đời (5 = gần như ngày nào cũng gặp), xếp theo số lần đếm được trong lời nói thu âm (CEJC) và
// trong các bộ hội thoại, xem mục "Dữ liệu" ở README. Từ chỉ hay gặp ở công ty thì lấy số đếm riêng của phần họp hành.
const USE = {
  5: [1, 2, 5, 6, 10, 12, 14, 15, 21, 24, 26, 29, 32, 33, 34, 36, 37, 38, 40, 47, 51, 53, 54, 55, 56, 57, 59, 61, 67, 69, 70, 75, 76, 77, 78, 83, 84, 86, 87, 88, 102, 103, 104, 106, 107, 108, 109, 114, 119, 121, 127, 136, 141, 144, 149, 150],
  4: [3, 4, 7, 8, 9, 11, 13, 16, 17, 19, 20, 22, 27, 30, 31, 35, 41, 42, 43, 44, 45, 49, 52, 58, 60, 62, 65, 66, 68, 71, 73, 74, 79, 80, 81, 82, 85, 89, 90, 91, 93, 94, 95, 97, 99, 100, 101, 105, 111, 112, 116, 117, 118, 120, 122, 123, 124, 126, 128, 131, 134, 135, 137, 139, 142, 143, 145, 146],
  2: [18, 23, 39, 46, 48, 129, 130, 132, 140, 148],
};
const use = (n) => {
  for (const [v, list] of Object.entries(USE)) if (list.includes(n)) return Number(v);
  return 3;
};

// Thứ tự tầng = thứ tự câu ghép (số bộ), từ câu dùng hằng ngày tới câu khó nói hơn.
const FLOORS = [
  [1, 'Bị hỏi bao giờ xong'],
  [4, 'Báo cáo lúc lỡ quên việc'],
  [9, 'Đồng nghiệp quá tải'],
  [3, 'Tính ngược lịch để chốt việc'],
  [7, 'Họp mãi không ra'],
  [6, 'Báo cáo dự án đang kẹt'],
  [8, 'Trình một phương án hơi liều'],
  [11, 'Gỡ vấn đề tới tận gốc'],
  [15, 'Góp ý bản còn sơ sài'],
  [5, 'Rủ người đang ngại'],
  [2, 'Nghi ngờ mà không mất lòng'],
  [14, 'Hỏi giá, hỏi ngân sách'],
  [12, 'Nói chuyện khó nói'],
  [10, 'Gỡ rối lúc phát hiện trễ'],
  [13, 'Kể về công việc của mình'],
];

const N = CARDS.length;
const F = FLOORS.length;
const PER = N / F;
const setOf = (n) => Math.ceil(n / 10);
const card = (n) => CARDS[n - 1];
const isPattern = (n) => card(n).k === 'p';

let seed = 20261222;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const fixed = new Map();
FLOORS.forEach(([set], f) => SETS[set - 1].combo.cards.forEach((n) => fixed.set(n, f)));
const sameCombo = (a, b) => fixed.has(a) && fixed.get(a) === fixed.get(b);

const rivals = new Set(CONFUSABLES.flatMap((g) => g.ids.flatMap((a) => g.ids.map((b) => `${a}-${b}`))));
const pairs = [];
for (const g of CONFUSABLES) {
  for (let i = 0; i < g.ids.length; i++) {
    for (let j = i + 1; j < g.ids.length; j++) {
      const [a, b] = [g.ids[i], g.ids[j]];
      if (!sameCombo(a, b)) pairs.push([a, b]);
    }
  }
}

export function cost(floors) {
  const at = new Array(N + 1);
  floors.forEach((list, f) => list.forEach((n) => (at[n] = f)));
  let c = 0;
  for (const [a, b] of pairs) {
    const gap = Math.abs(at[a] - at[b]);
    c += gap === 0 ? 60 : gap === 1 ? 16 : 0;
  }
  for (let n = 1; n <= N; n++) c += (use(n) - 3 + (card(n).star ? 1.5 : 0)) * at[n] * 0.7;
  floors.forEach((list) => {
    const p = list.filter(isPattern).length;
    c += p < 3 ? (3 - p) * 40 : p > 4 ? (p - 4) * 40 : 0;
    const bySet = {};
    const cues = {};
    for (const n of list) {
      if (!fixed.has(n)) bySet[setOf(n)] = (bySet[setOf(n)] || 0) + 1;
      if (card(n).cue) cues[card(n).cue] = (cues[card(n).cue] || 0) + 1;
    }
    for (const v of Object.values(bySet)) c += v > 1 ? (v - 1) * 7 : 0;
    for (const v of Object.values(cues)) c += v > 1 ? (v - 1) * 4 : 0;
  });
  for (const s of SITUATIONS) {
    const fs = s.cards.map((n) => at[n]);
    c += (Math.max(...fs) - Math.min(...fs)) * 0.8;
  }
  return c;
}

function solve() {
  const floors = FLOORS.map(([set]) => [...SETS[set - 1].combo.cards]);
  const free = [];
  for (let n = 1; n <= N; n++) if (!fixed.has(n)) free.push(n);
  free.sort((a, b) => use(b) - use(a) || rnd() - 0.5);
  // khởi tạo: rải mẫu câu trước, rồi rải từ
  for (const n of [...free.filter(isPattern), ...free.filter((x) => !isPattern(x))]) {
    const want = isPattern(n) ? (l) => l.length < PER && l.filter(isPattern).length < 4 : (l) => l.length < PER;
    (floors.find((l) => want(l)) || floors.find((l) => l.length < PER)).push(n);
  }
  let cur = cost(floors);
  let best = { c: cur, floors: floors.map((l) => [...l]) };
  const STEPS = 260000;
  for (let i = 0; i < STEPS; i++) {
    const t = 14 * (1 - i / STEPS) ** 2 + 0.05;
    const a = Math.floor(rnd() * F);
    let b = Math.floor(rnd() * F);
    if (a === b) b = (b + 1) % F;
    const ia = Math.floor(rnd() * PER);
    const ib = Math.floor(rnd() * PER);
    const [x, y] = [floors[a][ia], floors[b][ib]];
    if (fixed.has(x) || fixed.has(y)) continue;
    floors[a][ia] = y;
    floors[b][ib] = x;
    const c = cost(floors);
    if (c <= cur || rnd() < Math.exp((cur - c) / t)) {
      cur = c;
      if (c < best.c) best = { c, floors: floors.map((l) => [...l]) };
    } else {
      floors[a][ia] = x;
      floors[b][ib] = y;
    }
  }
  return best;
}

/** Thứ tự trong một tầng: mẫu câu rải đều giữa các từ, thẻ cùng bộ không đứng cạnh nhau, thẻ dễ và hay dùng mở đầu. */
function arrange(list) {
  const ps = list.filter(isPattern).sort((a, b) => use(b) - use(a) || a - b);
  const ws = list.filter((n) => !isPattern(n)).sort((a, b) => use(b) - use(a) || a - b);
  const slots = ps.length === 4 ? [0, 3, 5, 8] : [0, 4, 7];
  const out = new Array(list.length);
  slots.forEach((s, i) => (out[s] = ps[i]));
  let left = [...ws];
  for (let i = 0; i < out.length; i++) {
    if (out[i]) continue;
    const prev = out[i - 1] ? setOf(out[i - 1]) : 0;
    const k = Math.max(0, left.findIndex((n) => setOf(n) !== prev));
    out[i] = left.splice(k, 1)[0];
  }
  return splitRivals(out);
}

/** Câu ghép buộc vài cặp dễ lẫn ở chung tầng: đưa chúng về hai nhóm 5 thẻ khác nhau để không học mới cùng lúc. */
function splitRivals(list) {
  const half = (i) => (i < PER / 2 ? 0 : 1);
  const clashes = (l) => l.reduce((s, a, i) => s + l.filter((b, j) => j > i && half(i) === half(j) && rivals.has(`${a}-${b}`)).length, 0);
  let best = list;
  for (let i = 0; i < PER; i++) {
    for (let j = i + 1; j < PER; j++) {
      if (half(i) === half(j) || isPattern(list[i]) !== isPattern(list[j])) continue;
      const l = [...list];
      [l[i], l[j]] = [l[j], l[i]];
      const beside = (x) => x.reduce((s, n, k) => s + (k && setOf(n) === setOf(x[k - 1]) ? 1 : 0), 0);
      if (clashes(l) < clashes(best) || (clashes(l) === clashes(best) && best !== list && beside(l) < beside(best))) best = l;
    }
  }
  return best;
}

const { c, floors } = solve();
const result = floors.map(arrange);
const near = pairs.filter(([a, b]) => Math.abs(result.findIndex((l) => l.includes(a)) - result.findIndex((l) => l.includes(b))) < 2);
const body = result.map((l, i) => `  { title: '${FLOORS[i][1]}', combo: ${FLOORS[i][0]}, cards: [${l.join(', ')}] },`).join('\n');
writeFileSync(
  new URL('../js/data/lo-trinh.js', import.meta.url),
  `// Lộ trình học: 15 tầng × 10 thẻ. File do tools/lo-trinh.mjs xếp ra, đừng sửa tay.\n// combo = số bộ có câu ghép dùng để chốt tầng.\nexport const FLOORS = [\n${body}\n];\n`,
);
console.log('phạt', c.toFixed(1), '| cặp dễ lẫn còn gần nhau:', near.length, '/', pairs.length, JSON.stringify(near));
result.forEach((l, i) => console.log(i + 1, FLOORS[i][1], '|', l.map((n) => n + ':' + card(n).jp.replace(/\{([^|}]*)\|[^}]*\}/g, '$1')).join('  ')));
