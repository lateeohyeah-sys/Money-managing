// Hôm nay: một việc cần làm ngay, tiến độ của toà nhà, và câu để dùng thử ở công ty.
import { STORY_TOTAL, TOTAL, card, isStory, jpOf, mainVi, shortVi } from '../cards.js';
import { dayMonth, dayOf, weekday } from '../days.js';
import { picture, sky, toneOf } from '../face.js';
import { skyColors, street } from '../scene.js';
import { DECK_NAMES, PACES } from '../state.js';
import { forecast } from '../sim.js';
import { BATCH, compose, dueCards, estimate, met, nextRide, seeded, takes, totals } from '../session.js';
import { inSafariTab } from '../platform.js';
import { save, state } from '../store.js';
import { h, icon, jp, minutes, mixed, sheet, toast } from '../ui.js';
import { openCard } from './card.js';
import { installSteps } from './install.js';
import * as audio from '../audio.js';

const dayText = (d) => `${weekday(d).toLowerCase()} ${dayMonth(d)}`;

function render(root, { go }) {
  const st = state();
  const now = new Date();
  const hour = now.getHours();
  const day = dayOf();
  if (!st.start && !st.session) return welcome(root, { go, hour, day });

  const t = totals(st, day);
  const ride = nextRide(st, day, hour);
  const open = st.session && st.session.day === day && !st.session.done && st.session.i < st.session.q.length && st.session.kind !== 'practice' ? st.session : null;
  const busy = open || ride.due || ride.nw || ride.more;
  const colors = skyColors(hour);
  const name = ride.name === 'di' ? 'Lượt đi' : 'Lượt về';

  let title = name;
  let text = '';
  let cta = null;
  let second = null;
  if (open) {
    const left = open.q.slice(open.i);
    title = `Đang dở ${name.toLowerCase()}`;
    text = `Còn ${left.length} bước, khoảng ${minutes(estimate(left, st.speed))} phút.`;
    cta = big('Đi tiếp', () => go('hoc'));
  } else if (busy) {
    const q = compose(st, day, { hour, rnd: seeded(day) }).q;
    text = `${[ride.nw && `${ride.nw} thẻ mới`, ride.due && `${ride.due} thẻ ôn`, !ride.nw && !ride.due && `${ride.more} câu ghép và tình huống`].filter(Boolean).join(' và ')}, khoảng ${minutes(estimate(q, st.speed))} phút.`;
    if (ride.again) text += ` Trong số thẻ mới có ${ride.again} thẻ cũ vừa đổi sang câu người Nhật hay nói hơn.`;
    if (ride.paused) text += ` Đang dồn ${ride.dueAll} thẻ ôn nên tạm chưa thêm thẻ mới.`;
    cta = big('Lên tàu', () => go('hoc/ride'));
    if (!ride.paused && ride.left > ride.nw) second = quiet(`Học cả ${ride.left} thẻ mới của hôm nay trong một lượt`, () => go(`hoc/ride-${ride.left}`));
  } else {
    title = 'Xong việc hôm nay';
    const due = dueCards(st, day + 1).length;
    text = ride.rest ? `Ngày mai có ${due} thẻ ôn và ${takes(st, st.set.pace)} thẻ mới.` : due ? `Ngày mai có ${due} thẻ ôn.` : 'Ngày mai không có thẻ nào tới hạn.';
    cta = big('Chơi một ván karuta', () => go('choi'));
    if (ride.rest) second = quiet(`Học thêm ${takes(st, BATCH)} thẻ mới`, () => go('hoc/more'));
  }

  root.append(
    h(
      'div',
      { class: 'home' },
      h(
        'section',
        { class: 'scene', style: { '--sky': colors.sky, color: colors.ink }, data: { tone: toneOf(colors.sky) } },
        street(st, hour, busy ? 'ride' : 'done'),
        h('div', { class: 'scene-tx' }, h('p', null, `${weekday(day)}, ${dayMonth(day)}`), h('p', { class: 'big-n' }, String(t.now)), h('p', null, `trên ${TOTAL} thẻ`, h('br'), 'đang nhớ')),
        h('button', { type: 'button', class: 'scene-hit', 'aria-label': `Xem tiến độ: đang nhớ ${t.now} trên ${TOTAL} thẻ`, onclick: () => go('tien-do') }),
      ),
      h('div', { class: 'home-main' }, h('section', { class: 'todo' }, h('h1', null, title), h('p', { class: 'lead' }, text), cta, second), askDeck(st, ride), stops(st, day), mission(st, day), finish(st, day, t, ride)),
    ),
  );
  return null;
}

const big = (text, fn) => h('button', { type: 'button', class: 'btn main wide', onclick: fn }, text);
const quiet = (text, fn) => h('button', { type: 'button', class: 'link', onclick: fn }, text);

/** Hỏi một lần: các câu thoại học xen kẽ, học trước hay để sau. Chưa trả lời thì đang học xen kẽ. */
function askDeck(st, ride) {
  if (st.set.deck || !ride.rest || Object.keys(st.cards).some(isStory)) return null;
  const box = h(
    'section',
    { class: 'ask-deck' },
    h('h2', null, `Có thêm ${STORY_TOTAL} câu thoại Cổ Hoặc Tử`),
    h('p', { class: 'sub' }, 'Câu có thật trong truyện, học để dịch sang tiếng Nhật. Bạn muốn học bộ nào trước?'),
    h(
      'div',
      { class: 'segs' },
      Object.entries(DECK_NAMES).map(([v, name]) =>
        h(
          'button',
          {
            type: 'button',
            class: 'seg',
            onclick: () => {
              st.set.deck = v;
              st.setAt = Date.now();
              save();
              window.dispatchEvent(new HashChangeEvent('hashchange'));
              toast('Đổi lại lúc nào cũng được, trong Tiến độ, mục Cài đặt.');
            },
          },
          name,
        ),
      ),
    ),
  );
  return box;
}

/** Ba chặng trong ngày, theo đúng cách dùng ghi ở trang 2 của PDF. */
function stops(st, day) {
  const trip = st.log[day]?.trip || 0;
  const used = Object.values(st.used).includes(day);
  const list = [
    ['Lượt đi', trip & 1],
    ['Công ty', used],
    ['Lượt về', trip & 2],
  ];
  return h('ol', { class: 'stops', 'aria-label': 'Ba chặng hôm nay' }, list.map(([name, ok]) => h('li', { class: ok ? 'ok' : '' }, h('i', { 'aria-hidden': 'true' }), name, ok ? h('span', { class: 'sr' }, ' (đã xong)') : null)));
}

/** Một câu để dùng thật ở công ty: thẻ đã học từ hôm trước mà chưa dùng lần nào. */
function pickMission(st, day, skip = 0) {
  const pool = met(st)
    .filter((n) => !st.cards[n].raw && st.cards[n].first < day && !st.used[n])
    .sort((a, b) => st.cards[b].first - st.cards[a].first || b - a);
  if (!pool.length) return null;
  const top = pool.slice(0, 10);
  return top[(Math.floor(seeded(day)() * top.length) + skip) % top.length];
}

function mission(st, day) {
  const today = Object.keys(st.used).find((n) => st.used[n] === day);
  const box = h('section', { class: 'mission' });
  let skip = 0;
  const paint = () => {
    const n = today ? Number(today) : pickMission(st, day, skip);
    if (!n) return box.replaceChildren();
    const said = st.used[n] === day;
    box.replaceChildren(
      h('h2', null, said ? 'Hôm nay đã nói được câu này' : 'Nói thử một câu ở công ty'),
      h(
        'div',
        { class: 'mission-card' },
        h('button', { type: 'button', class: 'thumb wide', style: sky(n), 'aria-label': `Xem thẻ ${jpOf(n)}`, onclick: () => openCard(n) }, picture(n)),
        h('div', null, h('p', { class: 'mission-jp' }, jp(card(n).jp)), h('p', { class: 'sub' }, shortVi(n))),
      ),
      h('p', { class: 'sub' }, 'Ví dụ: ', mixed(mainVi(n))),
      said
        ? h('p', { class: 'said' }, icon('check', 20), 'Đã đóng dấu chặng Công ty.')
        : h(
            'div',
            { class: 'pair' },
            h('button', { type: 'button', class: 'btn', onclick: () => ((skip += 1), paint()) }, 'Câu khác'),
            h(
              'button',
              {
                type: 'button',
                class: 'btn',
                onclick: () => {
                  st.used[n] = day;
                  save();
                  audio.sfx('stamp');
                  toast('Dùng được ngoài đời là nhớ lâu nhất.');
                  box.replaceWith(mission(st, day));
                  document.querySelector('.stops')?.replaceWith(stops(st, day));
                },
              },
              'Mình đã nói',
            ),
          ),
    );
    return null;
  };
  paint();
  return box;
}

/** Bao giờ xong, theo nhịp hiện tại. */
function finish(st, day, t, ride) {
  const f = forecast(st, day);
  const rows = [];
  if (ride.rest) rows.push([`Gặp đủ ${TOTAL} thẻ`, dayText(f.met)]);
  rows.push(f.solid === null || f.solid > day ? ['Vững 9 trên 10 thẻ', f.solid ? dayText(f.solid) : 'chưa tính được'] : ['Đã vững', `${t.solid} trên ${TOTAL} thẻ`]);
  return h(
    'section',
    { class: 'finish' },
    h('h2', null, 'Về đích'),
    h('dl', { class: 'facts' }, rows.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
    h('p', { class: 'sub' }, 'Vững nghĩa là bỏ đó một tuần không ôn, khả năng nhớ ra vẫn khoảng 90%.'),
    ride.rest ? quiet(`Đang học ${st.set.pace} thẻ mới mỗi ngày. Đổi nhịp`, () => pacePicker(st, day)) : null,
  );
}

/** Chọn nhịp học: mỗi dòng ghi rõ mất mấy phút và bao giờ xong. */
export function paceList(st, day, onpick) {
  return h(
    'div',
    { class: 'paces', role: 'radiogroup', 'aria-label': 'Nhịp học' },
    PACES.map((p) => {
      const f = forecast(st, day, p);
      return h(
        'button',
        { type: 'button', class: 'pace', role: 'radio', 'aria-checked': String(st.set.pace === p), onclick: () => onpick(p) },
        h('b', null, `${f.mins} phút`),
        h('span', null, `${p} thẻ mới`),
        h('small', null, `gặp đủ ${TOTAL} thẻ ngày ${dayMonth(f.met)}`),
      );
    }),
  );
}
/** Bản gọn cho lần mở đầu: bốn câu trả lời trên một hàng, dòng dưới nói rõ mức đang chọn dẫn tới đâu. */
function paceRow(st, day, onpick) {
  const f = forecast(st, day, st.set.pace);
  return [
    h(
      'div',
      { class: 'pace-row', role: 'radiogroup', 'aria-label': 'Số phút mỗi ngày' },
      PACES.map((p) => h('button', { type: 'button', class: 'pace', role: 'radio', 'aria-checked': String(st.set.pace === p), onclick: () => onpick(p) }, h('b', null, String(forecast(st, day, p).mins)), h('span', null, 'phút'))),
    ),
    h('p', { class: 'pace-so', 'aria-live': 'polite' }, `${st.set.pace} thẻ mới mỗi ngày, gặp đủ vào ${dayMonth(f.met)}.`),
  ];
}
export function pacePicker(st, day, after = null) {
  sheet('Mỗi ngày bao nhiêu phút?', (close) => [
    h('p', { class: 'sub' }, 'Tổng thời gian tới lúc vững gần như nhau, chỉ khác là dồn hay giãn. Chọn mức bạn giữ được mỗi ngày.'),
    paceList(st, day, (p) => {
      st.set.pace = p;
      st.setAt = Date.now();
      save();
      close();
      after ? after() : window.dispatchEvent(new HashChangeEvent('hashchange'));
    }),
  ]);
}

let stay = false; // đã chọn học thử ngay trong Safari
/** Lần đầu mở app. Đang ở trong Safari trên iPhone thì chỉ cách cài trước, vì tiến độ trong Safari không theo sang app đã cài. */
function welcome(root, { go, hour, day }) {
  const st = state();
  const colors = skyColors(hour);
  const main = h('div', { class: 'home-main' });
  const put = inSafariTab() && !stay;
  const install = () =>
    main.replaceChildren(
      h('section', { class: 'todo' }, h('h1', null, 'Đưa Karuta ra màn hình chính'), h('p', { class: 'lead' }, 'Mở từ biểu tượng thì app chạy kín màn hình và học được cả khi mất mạng.')),
      installSteps(),
      h('p', { class: 'sub' }, 'Tiến độ học trong Safari không tự sang app đã cài, nên cài trước rồi hãy học.'),
      quiet('Học thử ngay trong Safari', () => {
        stay = true;
        root.replaceChildren();
        welcome(root, { go, hour, day });
      }),
    );
  const paint = () =>
    main.replaceChildren(
      h('section', { class: 'todo' }, h('h1', null, 'Mỗi ngày bạn có bao nhiêu phút?'), h('p', { class: 'lead' }, `${TOTAL - STORY_TOTAL} thẻ công sở và ${STORY_TOTAL} câu thoại Cổ Hoặc Tử, thẻ nào cũng có hình và giọng đọc.`)),
      ...paceRow(st, day, (p) => {
        st.set.pace = p;
        st.setAt = Date.now();
        save();
        paint();
      }),
      h('div', { class: 'start' }, big('Bắt đầu với 5 thẻ đầu tiên', () => go('hoc/ride-5'))),
    );
  if (put) install();
  else paint();
  root.append(
    h(
      'div',
      { class: `home first${put ? ' put' : ''}` },
      h('section', { class: 'scene', style: { '--sky': colors.sky, color: colors.ink }, data: { tone: toneOf(colors.sky) } }, street(st, hour), h('div', { class: 'scene-tx' }, h('p', { class: 'title' }, 'Karuta công sở'), h('p', { lang: 'ja', class: 'jp' }, '仕事かるた'))),
      main,
    ),
  );
  return null;
}
export default { render };
