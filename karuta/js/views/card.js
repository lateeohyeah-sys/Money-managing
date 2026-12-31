// Xem đủ một thẻ: hình, nghĩa, mẹo, câu, câu phụ, thẻ dễ lẫn, trí nhớ hiện tại.
import { CONFUSABLES, card, extras, isPattern, isStory, jpOf, pdfPage, setOf, shortVi } from '../cards.js';
import { dayMonth, dayOf, weekday } from '../days.js';
import { easier, extraRow, extrasTitle, from, headword, kindName, look, memo, notes, picture, pitch, sentence, sky } from '../face.js';
import { chance, isSolid, renewed } from '../session.js';
import { pieces, sentenceWords } from './han.js';
import { TIP_MAX } from '../state.js';
import { save, state } from '../store.js';
import { h, jp, mixed, sheet, toast } from '../ui.js';
import * as audio from '../audio.js';

export function openCard(n) {
  audio.preload([`h${n}`]);
  sheet(`Thẻ ${n}`, () => content(n), { full: true, onclose: audio.stop });
}

function content(n) {
  const c = card(n);
  const hw = headword(n);
  const sen = sentence(n);
  const groups = CONFUSABLES.filter((g) => g.ids.includes(n));
  return h(
    'div',
    { class: 'detail' },
    h('div', { class: 'detail-art', style: sky(n) }, picture(n)),
    h('p', { class: 'cap' }, kindName(n), ' · ', h('span', { class: 'set-tag', style: { '--set': setOf(n).color } }, `Bộ ${setOf(n).n}: ${setOf(n).title}`)),
    hw.el,
    h('p', { class: 'gloss' }, c.vi),
    sen.el,
    from(n),
    easier(n),
    pieces(n),
    isPattern(n) ? look(n) : null, // thẻ từ đã có mẹo kể chuyện trong hình
    memo(n),
    pitch(n),
    notes(n),
    sentenceWords(n),
    h('h3', null, extrasTitle(n)),
    h('div', { class: 'extras' }, extras(n).map((x) => (x.ant ? h('div', null, h('p', { class: 'cap' }, 'Ngược lại'), extraRow(x)) : extraRow(x)))),
    groups.map((g) =>
      h(
        'div',
        null,
        h('h3', null, 'Dễ lẫn với'),
        h(
          'dl',
          { class: 'diff' },
          g.ids.map((id) => h('div', { class: id === n ? 'me' : '' }, h('dt', null, id === n ? jp(card(id).jp) : h('button', { type: 'button', class: 'link', onclick: () => openCard(id) }, jp(card(id).jp))), h('dd', null, mixed(g.diff[id])))),
        ),
      ),
    ),
    ownTip(n),
    memory(n),
    h('p', { class: 'sub' }, isStory(n) ? `Câu tiếng Việt lấy từ chap ${c.src[0]} của truyện Người Trong Giang Hồ (Ngưu Lão), bản dịch trên TruyenQQ. Câu tiếng Nhật do app dịch.` : c.ed ? 'Câu này không có trong file PDF, app chọn theo cách người Nhật hay nói.' : `Trang ${pdfPage(n)} trong file PDF.`),
  );
}

function ownTip(n) {
  const st = state();
  if (renewed(st, n)) return null; // thẻ vừa đổi câu: gặp lại câu mới rồi hãy viết mẹo
  const area = h('textarea', { rows: 2, maxlength: TIP_MAX, placeholder: 'Ví dụ: hôm họp với anh Tanaka, mình đã…', 'aria-label': 'Mẹo nhớ của bạn' });
  area.value = st.tips[n] || '';
  // Lưu ngay khi gõ: tắt app giữa chừng cũng không mất
  area.addEventListener('input', () => {
    const v = area.value.trim();
    if (v) state().tips[n] = v;
    else delete state().tips[n];
    save();
  });
  area.addEventListener('change', () => toast(area.value.trim() ? 'Đã lưu mẹo của bạn' : 'Đã xoá mẹo của bạn'));
  return h('div', null, h('h3', null, 'Mẹo của bạn'), h('p', { class: 'sub' }, 'Tự nghĩ ra một liên tưởng riêng thì nhớ lâu hơn dùng mẹo có sẵn.'), area);
}

/** Thẻ này đang nhớ tới đâu, nói bằng câu thường. */
export function memoryLine(n) {
  const st = state();
  const c = st.cards[n];
  const day = dayOf();
  if (!c) return 'Chưa học.';
  if (renewed(st, n)) return 'Thẻ này vừa đổi câu. Lượt học sắp tới bạn sẽ gặp lại nó như thẻ mới.';
  const pct = Math.round(chance(c, day) * 100);
  const when = c.due <= day ? 'Tới hạn ôn hôm nay' : c.due === day + 1 ? 'Ôn lại ngày mai' : `Ôn lại ${weekday(c.due).toLowerCase()} ${dayMonth(c.due)}`;
  return c.raw ? `Mới xem mặt, chưa tự nhớ ra lần nào. ${when}.` : `${isSolid(c) ? 'Đã vững' : 'Đang ngấm'}, khả năng nhớ ra lúc này khoảng ${pct}%. ${when}.`;
}

function memory(n) {
  const st = state();
  const c = st.cards[n];
  return h(
    'div',
    null,
    h('h3', null, 'Trí nhớ'),
    h('p', null, memoryLine(n)),
    c?.lapses ? h('p', { class: 'sub' }, `Đã quên ${c.lapses} lần sau khi thuộc.`) : null,
    st.used[n] ? h('p', { class: 'sub' }, `Đã nói ở công ty ngày ${dayMonth(st.used[n])}.`) : null,
  );
}
export const cardTitle = (n) => `${jpOf(n)}: ${shortVi(n)}`;
