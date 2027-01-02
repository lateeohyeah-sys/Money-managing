// Tờ 日報 cuối mỗi lượt: hôm nay làm được gì, cần để ý thẻ nào, rồi được đóng dấu 承認.
import * as audio from '../audio.js';
import { card, jpOf, shortVi } from '../cards.js';
import { jpDate } from '../days.js';
import { picture, sky } from '../face.js';
import { RANKS, nextRank, rankAt } from '../rank.js';
import { dueCards, totals } from '../session.js';
import { save, state } from '../store.js';
import { calm, h, jp, minutes } from '../ui.js';
import { openCard } from './card.js';

export function report(root, { go, name }) {
  const st = state();
  const s = st.session;
  const practice = s.kind === 'practice';
  const nw = Object.keys(s.nw).length;
  const rate = s.rv ? Math.round((s.ok / s.rv) * 100) : 100;
  const t = totals(st, s.day);
  const rank = Math.max(st.rank, rankAt(t.solid));
  const raised = !practice && rank > st.rank;
  if (raised) {
    st.rank = rank;
    save();
  }
  const tomorrow = dueCards(st, s.day + 1).length;

  const rows = [
    nw ? ['新規', 'Thẻ mới', `${nw}`] : null,
    ['復習', 'Lần hỏi', `${s.rv}`],
    ['即答', 'Nhớ ngay lần đầu', `${rate}%`],
    ['時間', 'Thời gian', `${minutes(s.ms / 1000)} phút`],
  ].filter(Boolean);

  const stamp = h('div', { class: 'hanko', 'aria-hidden': 'true' }, h('span', null, rate >= 60 ? '承認' : '検済'), h('i', null, dateShort(s.day)));
  const remark = practice
    ? 'Luyện thêm không tính vào lịch ôn, chỉ thẻ vừa quên được kéo về sớm.'
    : rate >= 90
      ? 'Nhớ rất chắc. Các lần ôn sau sẽ thưa dần.'
      : rate >= 75
        ? 'Khó vừa đủ, đúng mức giúp nhớ lâu nhất.'
        : rate >= 60
          ? 'Hơi nhiều thẻ trượt. App sẽ hỏi lại chúng sớm hơn.'
          : 'Lượt này nặng. Giảm một bậc nhịp thẻ mới sẽ dễ thở hơn.';
  const paper = h(
    'section',
    { class: 'paper' },
    h('header', null, h('h1', { lang: 'ja', class: 'jp' }, h('ruby', null, '日報', h('rt', null, 'にっぽう'))), h('p', { lang: 'ja', class: 'jp' }, jpDate(s.day), h('br'), RANKS[rank].jp)),
    h('table', null, h('tbody', null, rows.map(([ja, vi, v]) => h('tr', null, h('th', { scope: 'row' }, h('span', { lang: 'ja', class: 'jp' }, ja), ' ', vi), h('td', null, v))))),
    h('footer', null, h('p', null, remark), h('div', { class: 'stamp-box' }, stamp)),
  );

  const bad = [...new Set(s.bad)].slice(0, 6);
  const watch = bad.length
    ? h(
        'section',
        null,
        h('h2', null, 'Cần để ý'),
        h('p', { class: 'sub' }, practice ? 'Những thẻ này sẽ được hỏi lại sớm.' : 'Vừa quên trong lượt này, app sẽ hỏi lại trong một tới ba ngày tới.'),
        h('div', { class: 'mini-list' }, bad.map((n) => miniCard(n))),
      )
    : null;

  const letter = raised
    ? h(
        'section',
        { class: 'jirei' },
        h('p', { lang: 'ja', class: 'brush jirei-top' }, '辞令'),
        h('p', { lang: 'ja', class: 'jp jirei-text' }, '貴殿を', h('ruby', null, RANKS[rank].jp, h('rt', null, RANKS[rank].kana)), 'に', h('span', { class: 'chunk' }, '命ずる')),
        h('p', { class: 'sub' }, `${t.solid} thẻ đã vững. `, nextRank(rank) ? `Chức kế tiếp là ${nextRank(rank).jp}, cần ${nextRank(rank).from} thẻ.` : 'Không còn chức nào cao hơn.'),
      )
    : null;

  const next = practice
    ? null
    : h('p', { class: 'sub' }, tomorrow ? `Ngày mai có ${tomorrow} thẻ tới hạn ôn. Ngủ một giấc rồi hẵng ôn, ngủ xen giữa hai lần học giúp nhớ lâu hơn.` : 'Ngày mai chưa có thẻ nào tới hạn.');

  root.replaceChildren(
    h(
      'div',
      { class: 'page report' },
      letter,
      paper,
      watch,
      next,
      h(
        'div',
        { class: 'dock' },
        h(
          'div',
          { class: 'pair' },
          practice ? h('button', { type: 'button', class: 'btn', onclick: () => go(name === 'luyen' ? 'hom-nay' : name) }, name === 'luyen' ? 'Trang chính' : 'Thêm ván nữa') : h('button', { type: 'button', class: 'btn', onclick: () => go('choi') }, 'Chơi một ván'),
          h('button', { type: 'button', class: 'btn main', onclick: () => go(practice ? 'choi' : 'hom-nay') }, 'Xong'),
        ),
      ),
    ),
  );
  scrollTo(0, 0);
  setTimeout(
    () => {
      stamp.classList.add('down');
      audio.sfx('stamp');
      if (raised) setTimeout(() => audio.sfx('win'), 350);
    },
    calm() ? 0 : 450,
  );
}

const dateShort = (day) => {
  const d = new Date(day * 864e5);
  return `${d.getUTCFullYear() % 100}.${d.getUTCMonth() + 1}.${d.getUTCDate()}`;
};

/** Một thẻ nhỏ trong danh sách: chạm để xem đủ. */
export const miniCard = (n, side = null) =>
  h(
    'button',
    { type: 'button', class: 'mini', onclick: () => openCard(n), 'aria-label': `${jpOf(n)}: ${shortVi(n)}` },
    h('span', { class: 'thumb', style: sky(n) }, picture(n, { lazy: true })),
    h('span', { class: 'mini-tx' }, jp(card(n).jp), h('small', null, shortVi(n))),
    side,
  );
