// Tiến độ: toà nhà mỗi ô một thẻ, những gì còn lại, thẻ hay quên, lịch mấy ngày tới, cài đặt và sao lưu.
import { CONFUSABLES, FLOORS, SETS, SITUATIONS, STORY_FLOORS, STORY_TOTAL, TOTAL } from '../cards.js';
import { READINGS } from '../data/am-doc.js';
import { CREDITS, SCIENCE } from '../data/khoa-hoc.js';
import { dayMonth, dayOf, weekdayShort } from '../days.js';
import { RANKS, nextRank, rankAt } from '../rank.js';
import { tower } from '../scene.js';
import { chance, met, totals } from '../session.js';
import { DECK_NAMES, emptyState, mergeStates } from '../state.js';
import { forecast } from '../sim.js';
import { fileName, count, pack, unpack } from '../backup.js';
import { applySettings } from '../main.js';
import { fetchMedia, mediaState, watchMedia } from '../media.js';
import { inClaude, inSafariTab, saveFile } from '../platform.js';
import { cloudLink, replace, save, state } from '../store.js';
import { confirm, h, icon, mixed, sheet, toast } from '../ui.js';
import { APP_VERSION } from '../version.js';
import { openCard } from './card.js';
import { pacePicker } from './home.js';
import { installSheet } from './install.js';
import { miniCard } from './report.js';

function render(root, { go }) {
  const st = state();
  const day = dayOf();
  const t = totals(st, day);
  const rank = Math.max(st.rank, rankAt(t.solid));
  const up = nextRank(rank);

  root.append(
    h(
      'div',
      { class: 'page progress' },
      h('h1', null, 'Tiến độ'),
      h('dl', { class: 'three' }, [['Đang nhớ', t.now], ['Đã vững', t.solid], ['Đã gặp', t.met]].map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, String(b))))),
      h('p', { class: 'sub' }, 'Đang nhớ là số thẻ bạn có thể bật ra ngay lúc này, theo tính toán từ các lần ôn.'),
      h('p', { class: 'rank' }, 'Chức hiện tại là ', h('b', { lang: 'ja', class: 'jp' }, RANKS[rank].jp), up ? [`, thêm ${Math.max(1, up.from - t.solid)} thẻ vững nữa sẽ lên `, h('b', { lang: 'ja', class: 'jp' }, up.jp), '.'] : ', cao nhất rồi.'),
      h('div', { class: 'tower-box' }, tower(st, openCard)),
      h('ul', { class: 'legend' }, [['lv0', 'Chưa gặp'], ['lv1', 'Đang ngấm'], ['lv2', 'Đã vững']].map(([c, name]) => h('li', null, h('i', { class: `lv ${c}` }), name))),
      h('p', { class: 'sub' }, `Mỗi hàng là một tầng. Dưới vạch đỏ là ${FLOORS.length} tầng công sở, trên vạch là ${STORY_FLOORS.length} tầng lời thoại. Chạm vào ô để xem thẻ.`),
      cover(st),
      weak(st, day, go),
      week(st, day),
      h(
        'section',
        { class: 'rows' },
        inSafariTab() ? row('Cài lên màn hình chính', 'Chạy kín màn hình, mở được khi mất mạng', installSheet) : null,
        inClaude() ? null : offline(),
        row('Cài đặt', 'Nhịp học, giọng đọc, giao diện', () => settings(st, day)),
        row('Sao lưu và khôi phục', WHERE[cloudLink()], () => backup(st, day)),
        row('Vì sao học kiểu này', 'Những nghiên cứu đứng sau từng lựa chọn', science),
        row('Nguồn và giấy phép', `Phiên bản ${APP_VERSION}`, credits),
      ),
    ),
  );
  return () => watchMedia(null);
}
const row = (title, sub, fn) => h('button', { type: 'button', class: 'row', onclick: fn }, h('span', { class: 'row-tx' }, h('b', null, title), h('small', null, sub)), icon('next', 20));

/** Đã tải đủ hình và giọng đọc để học trên tàu chưa. Còn thiếu thì chạm vào để tải tiếp. */
function offline() {
  const el = row('Học khi mất mạng', '', () => fetchMedia());
  const paint = () => {
    const { done, total, running } = mediaState();
    const full = total > 0 && done === total;
    const all = full && !!navigator.serviceWorker?.controller; // đủ hình, tiếng và chính app cũng đã nằm trên máy
    el.disabled = full || running;
    el.classList.toggle('done', all);
    el.querySelector('small').textContent = all ? 'Đã sẵn sàng, đủ hình và giọng đọc' : full || running ? `Đang tải hình và giọng đọc, xong ${done} trên ${total} file` : 'Chưa tải đủ. Chạm để tải tiếp khi có mạng';
    el.querySelector('.ic').replaceWith(icon(all ? 'check' : 'next', 20));
  };
  el.classList.add('status');
  watchMedia(paint);
  navigator.serviceWorker?.addEventListener('controllerchange', paint, { once: true });
  paint();
  return el;
}

/** Mọi thứ có trong app và đã nắm tới đâu. */
function cover(st) {
  const solidMore = (p) => Object.entries(st.more).filter(([k, v]) => k[0] === p && v.reps >= 2).length;
  const alt = Object.values(st.cards).filter((c) => c.lay & 8).length;
  const list = [
    ['Thẻ đã gặp', Object.keys(st.cards).length, TOTAL],
    ['Thẻ đã dùng được trong câu khác', alt, TOTAL],
    ['Câu ghép nhiều thẻ', solidMore('b'), SETS.length],
    ['Tình huống "Cần nói gì?"', solidMore('t'), SITUATIONS.length],
    ['Chữ dễ đọc sai', Object.keys(READINGS).filter((w) => st.reads[w]?.[0] >= 2).length, Object.keys(READINGS).length],
    ['Nhóm thẻ dễ lẫn', Object.values(st.games.groups).filter((v) => v >= 75).length, CONFUSABLES.length],
  ];
  return h(
    'section',
    null,
    h('h2', null, 'Còn lại những gì'),
    h('div', { class: 'meters' }, list.map(([name, a, b]) => h('div', { class: 'meter' }, h('span', null, name), h('b', null, `${a}/${b}`), h('i', { 'aria-hidden': 'true' }, h('u', { style: { width: `${(a / b) * 100}%` } }))))),
    Object.keys(st.used).length ? h('p', { class: 'sub' }, `Đã nói thật ở công ty ${Object.keys(st.used).length} câu.`) : null,
  );
}

function weak(st, day, go) {
  const list = met(st)
    .filter((n) => st.cards[n].lapses > 0 || st.cards[n].weak || chance(st.cards[n], day) < 0.8)
    .sort((a, b) => st.cards[b].lapses - st.cards[a].lapses || chance(st.cards[a], day) - chance(st.cards[b], day))
    .slice(0, 8);
  if (!list.length) return null;
  return h(
    'section',
    null,
    h('h2', null, 'Hay quên'),
    h('p', { class: 'sub' }, 'Thẻ nào cứng đầu thì mở ra, tự viết thêm một mẹo riêng.'),
    h('div', { class: 'mini-list' }, list.map((n) => miniCard(n, st.cards[n].lapses ? h('span', { class: 'times' }, `quên ${st.cards[n].lapses} lần`) : null))),
    h('button', { type: 'button', class: 'btn', onclick: () => go(`luyen/${list.join('-')}`) }, `Ôn riêng ${list.length} thẻ này`),
  );
}

/** Số thẻ tới hạn trong bảy ngày tới. */
function week(st, day) {
  if (!Object.keys(st.cards).length) return null;
  const f = forecast(st, day);
  const days = f.days.slice(0, 7);
  const top = Math.max(1, ...days.map((d) => d.due + d.nw));
  return h(
    'section',
    null,
    h('h2', null, 'Bảy ngày tới'),
    h(
      'div',
      { class: 'week', role: 'img', 'aria-label': days.map((d, i) => `${i ? dayMonth(d.day) : 'hôm nay'}: ${d.due} thẻ ôn, ${d.nw} thẻ mới`).join('; ') },
      days.map((d, i) =>
        h(
          'div',
          { class: `col${i ? '' : ' now'}` },
          h('b', null, String(d.due + d.nw)),
          h('div', { class: 'stack', style: { height: `${Math.max(3, ((d.due + d.nw) / top) * 100)}px` } }, d.nw ? h('i', { class: 'nw', style: { flex: d.nw } }) : null, d.due ? h('i', { class: 'rv', style: { flex: d.due } }) : null),
          h('small', null, i ? weekdayShort(d.day) : 'Nay'),
        ),
      ),
    ),
    h('ul', { class: 'legend' }, h('li', null, h('i', { class: 'lv rv' }), 'Thẻ ôn'), h('li', null, h('i', { class: 'lv nw' }), 'Thẻ mới')),
    h('p', { class: 'sub' }, `Dự tính theo nhịp ${st.set.pace} thẻ mới mỗi ngày, mỗi ngày khoảng ${f.mins} phút.`),
  );
}

// ---------- Cài đặt ----------

const DECK_NOTE = {
  both: '5 thẻ công sở rồi tới 5 câu trong truyện, đổi qua đổi lại',
  cs: `Hết ${TOTAL - STORY_TOTAL} thẻ công sở rồi mới tới lời thoại`,
  cht: `Hết ${STORY_TOTAL} câu thoại rồi mới tới thẻ công sở`,
};

function settings(st, day) {
  const box = h('div', { class: 'settings' });
  const set = (k, v) => {
    st.set[k] = v;
    st.setAt = Date.now();
    save();
    applySettings();
    paint();
  };
  const choice = (title, sub, k, list) =>
    h('div', { class: 'opt-row' }, h('p', null, h('b', null, title), sub ? h('small', null, sub) : null), h('div', { class: 'segs', role: 'radiogroup', 'aria-label': title }, list.map(([v, name]) => h('button', { type: 'button', class: 'seg', role: 'radio', 'aria-checked': String((st.set[k] || (k === 'deck' ? 'both' : '')) === v), onclick: () => set(k, v) }, name))));
  const toggle = (title, sub, k) => {
    const b = h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-checked': String(st.set[k]), 'aria-label': title, onclick: () => set(k, !st.set[k]) }, h('i'));
    return h('div', { class: 'opt-row side' }, h('p', null, h('b', null, title), sub ? h('small', null, sub) : null), b);
  };
  const paint = () =>
    box.replaceChildren(
      h('div', { class: 'opt-row side' }, h('p', null, h('b', null, 'Nhịp học'), h('small', null, `${st.set.pace} thẻ mới mỗi ngày`)), h('button', { type: 'button', class: 'btn small', onclick: () => pacePicker(st, day, paint) }, 'Đổi')),
      choice('Thẻ mới lấy từ đâu', DECK_NOTE[st.set.deck || 'both'], 'deck', Object.entries(DECK_NAMES)),
      choice('Thứ tự thẻ công sở', st.set.order === 'mix' ? 'Tách các thẻ dễ lẫn ra xa nhau, mỗi tầng một chuyện' : 'Đúng thứ tự 15 bộ, từ thẻ 1 tới thẻ 150', 'order', [['mix', 'Trộn'], ['pdf', 'Theo bộ']]),
      choice('Muốn nhớ chắc tới đâu', 'Càng cao càng phải ôn nhiều. 90% là mức cân bằng', 'keep', [[0.85, '85%'], [0.9, '90%'], [0.95, '95%']]),
      toggle('Giọng đọc', 'Tắt thì chữ hiện thay cho tiếng', 'sound'),
      choice('Tốc độ đọc', null, 'rate', [[0.8, 'Chậm'], [1, 'Thường'], [1.15, 'Nhanh']]),
      toggle('Tiếng động', 'Tiếng đập thẻ, tiếng đóng dấu', 'sfx'),
      toggle('Furigana', 'Tắt khi muốn thử đọc chữ Hán', 'furi'),
      choice('Giao diện', null, 'theme', [['auto', 'Theo máy'], ['light', 'Sáng'], ['dark', 'Tối']]),
    );
  paint();
  sheet('Cài đặt', () => box, { onclose: () => window.dispatchEvent(new HashChangeEvent('hashchange')) });
}

// ---------- Dữ liệu ----------

const WHERE = { on: 'Tiến độ tự lưu theo tài khoản Claude của bạn', wait: 'Đang nối với tài khoản Claude của bạn', none: 'Tiến độ chỉ nằm trên máy này' };

function backup(st, day) {
  sheet('Sao lưu và khôi phục', (close) => [
    h('p', null, cloudLink() === 'on' ? 'Tiến độ được lưu theo tài khoản Claude của bạn, mở trên máy khác vẫn còn. File sao lưu dùng khi muốn chuyển sang bản cài trên điện thoại.' : 'Tiến độ chỉ nằm trên máy này, không gửi đi đâu. Lưu một file ra ngoài để phòng khi đổi máy hoặc xoá trình duyệt.'),
    h(
      'button',
      {
        type: 'button',
        class: 'btn main wide',
        onclick: async () => {
          const r = await saveFile(fileName(day), pack(st));
          if (r === 'ok') toast('Đã lưu file tiến độ.');
          else if (r === 'fail') toast('Không lưu được file ở đây.');
        },
      },
      'Lưu file tiến độ',
    ),
    h('button', { type: 'button', class: 'btn wide', onclick: () => pickFile(close) }, 'Khôi phục từ file'),
    h(
      'button',
      {
        type: 'button',
        class: 'link danger',
        onclick: async () => {
          if (await confirm('Học lại từ đầu?', `Xoá tiến độ của ${count(st)} thẻ đã gặp trên máy này. Cài đặt vẫn giữ. Không lấy lại được nếu chưa lưu file.`, 'Xoá tiến độ', { danger: true })) {
            const fresh = emptyState();
            fresh.set = { ...st.set };
            fresh.setAt = st.setAt;
            fresh.cut = Date.now();
            close();
            replace(fresh);
            toast('Đã xoá. Bắt đầu lại từ tầng 1.');
          }
        },
      },
      'Học lại từ đầu',
    ),
  ]);
}

function pickFile(close) {
  const input = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.remove();
    if (!file) return;
    try {
      if (file.size > 3e6) throw new Error('File quá lớn, không phải file sao lưu của app.');
      const other = unpack(await file.text());
      const st = state();
      const mine = count(st);
      if (!(await confirm('Khôi phục tiến độ?', mine ? `File có ${count(other)} thẻ, máy này có ${mine} thẻ. Hai bên sẽ được gộp, thẻ nào học gần đây hơn thì giữ.` : `File có ${count(other)} thẻ.`, 'Khôi phục'))) return;
      other.cut = st.cut;
      const merged = mergeStates(st, other);
      merged.session = st.session;
      close();
      replace(merged);
      toast(`Đã khôi phục, hiện có ${count(merged)} thẻ.`);
    } catch (e) {
      toast(e.message);
    }
  });
  document.body.append(input);
  input.click();
}

// ---------- Giải thích ----------

function science() {
  sheet('Vì sao học kiểu này', () => h('div', { class: 'science' }, SCIENCE.map((x) => h('section', null, h('h3', null, x.title), h('p', null, x.text), h('ul', null, x.links.map(([name, url]) => h('li', null, h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, name, ' ', icon('out', 15)))))))), { full: true });
}
function credits() {
  sheet('Nguồn và giấy phép', () => h('div', { class: 'science' }, CREDITS.map(([a, b]) => h('section', null, h('h3', null, a), h('p', null, mixed(b)))), h('p', { class: 'sub' }, `Phiên bản ${APP_VERSION}`)));
}
export default { render };
