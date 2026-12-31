// Tra thẻ: tìm bằng chữ Nhật, kana, romaji, tiếng Việt hoặc âm Hán Việt; xem theo bộ của PDF, theo việc cần nói, hoặc theo chữ Hán.
import { OFFICE_TOTAL, SETS, SITUATIONS, TOTAL, cardsOf, isStory } from '../cards.js';
import { HUBS } from '../han.js';
import { levelOf } from '../scene.js';
import { search } from '../search.js';
import { state } from '../store.js';
import { calm, h, icon } from '../ui.js';
import { openKanji, openRules } from './han.js';
import { miniCard } from './report.js';

let tab = 'bo';
let last = '';

function render(root) {
  const st = state();
  const out = h('div', { class: 'cards-out' });
  const input = h('input', { type: 'search', placeholder: 'Tìm: 根回し, dung thông…', 'aria-label': 'Tìm thẻ', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search' });
  input.value = last;
  const segs = h(
    'div',
    { class: 'segs', role: 'tablist' },
    [
      ['bo', 'Theo bộ'],
      ['viec', 'Cần nói gì?'],
      ['chu', 'Chữ Hán'],
    ].map(([id, name]) => h('button', { type: 'button', role: 'tab', class: 'seg', 'aria-selected': String(tab === id), onclick: () => ((tab = id), paint()) }, name)),
  );

  const mark = (n) => h('i', { class: `lv lv${levelOf(st.cards[n])}`, 'aria-hidden': 'true' });
  const fold2 = (title, sub, nums, color, more = null) => {
    const list = h('div', { class: 'mini-list' });
    const lit = nums.filter((n) => levelOf(st.cards[n]) === 2).length;
    const det = h(
      'details',
      { class: 'group', style: color ? { '--set': color } : null, ontoggle: () => det.open && !list.children.length && list.append(...nums.map((n) => miniCard(n, mark(n))), more?.() || '') },
      h('summary', null, h('span', { class: 'group-tx' }, h('b', null, title), sub ? h('small', null, sub) : null), h('span', { class: 'dots', role: 'img', 'aria-label': `${lit} trên ${nums.length} thẻ đã vững` }, nums.map((n) => mark(n))), icon('next', 18)),
      list,
    );
    return det;
  };

  /** Chia danh sách theo hai bộ thẻ, mỗi bộ một đầu đề. */
  const decks = (list, first, draw) =>
    [
      ['Công sở', `${OFFICE_TOTAL} thẻ trong file PDF`, (x) => !isStory(first(x))],
      ['Lời thoại trong truyện', `${TOTAL - OFFICE_TOTAL} câu trong Người Trong Giang Hồ (Cổ Hoặc Tử)`, (x) => isStory(first(x))],
    ].flatMap(([name, sub, ok], i) => [h('h2', { class: 'deck', id: `bo-${i}` }, name, h('small', null, sub), i ? null : toStory()), ...list.filter(ok).map(draw)]);
  const toStory = () => h('button', { type: 'button', class: 'link', onclick: () => document.getElementById('bo-1').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }) }, 'Tới lời thoại trong truyện');

  function paint() {
    last = input.value;
    for (const [i, b] of [...segs.children].entries()) b.setAttribute('aria-selected', String(['bo', 'viec', 'chu'][i] === tab));
    if (last.trim()) {
      segs.hidden = true;
      const hits = search(last);
      out.replaceChildren(
        hits.length ? h('p', { class: 'sub' }, `${hits.length} thẻ`) : h('p', { class: 'empty' }, `Không có thẻ nào khớp với "${last.trim()}". Thử gõ kana, romaji, âm Hán Việt hoặc một từ tiếng Việt trong nghĩa.`),
        h('div', { class: 'mini-list' }, hits.map((n) => miniCard(n, mark(n)))),
      );
      return;
    }
    segs.hidden = false;
    if (tab === 'chu') {
      const all = (x) => h('button', { type: 'button', class: 'link', onclick: () => openKanji(x.c) }, `Xem chữ ${x.c}`);
      out.replaceChildren(
        h('p', { class: 'sub' }, 'Một chữ nằm trong nhiều thẻ. Nhớ một chữ là nhớ được cả chùm.'),
        ...HUBS.map((x) => fold2([h('span', { lang: 'ja', class: 'jp' }, x.c), ' ', h('span', { class: 'am' }, x.am)], x.ng, x.cards, null, () => all(x))),
        h('button', { type: 'button', class: 'btn wide rules-btn', onclick: openRules }, 'Đoán cách đọc từ âm Hán Việt'),
      );
      return;
    }
    out.replaceChildren(
      ...(tab === 'bo'
        ? decks(SETS, (x) => cardsOf(x)[0], (x) => fold2(`${x.n}. ${x.title}`, x.sub, cardsOf(x), x.color))
        : decks(SITUATIONS, (x) => x.cards[0], (x) => fold2(x.title, null, x.cards, null))),
    );
  }
  input.addEventListener('input', paint);
  root.append(h('div', { class: 'page cards' }, h('h1', null, `${TOTAL} thẻ`), h('label', { class: 'search' }, icon('search', 20), input), segs, out));
  paint();
  return null;
}
export default { render };
