// Ván karuta: nghe đọc rồi chạm vào thẻ trước đối thủ.
import * as audio from '../audio.js';
import { CARDS, card, isPattern, shortVi } from '../cards.js';
import { dayOf } from '../days.js';
import { picture, sky, speak, speaker } from '../face.js';
import { chance, flagWeak, logOf, rivals, shuffle } from '../session.js';
import { save, state } from '../store.js';
import { calm, h, icon, jp, mixed, ruby, wait } from '../ui.js';
import { keepAwake } from '../platform.js';
import { miniCard } from './report.js';

export const RIVALS = [
  { jp: '新人', img: 'nguoi-moi', sec: 6, empty: 0 },
  { jp: '先輩', img: 'tien-boi', sec: 4.2, empty: 0 },
  { jp: '課長', img: 'dong-khoa', sec: 3, empty: 2 },
  { jp: '部長', img: 'truong-phong', sec: 2.2, empty: 3 },
];
export const MODES = [
  { id: 'tu', name: 'Nghe từ', hint: 'chạm vào hình' },
  { id: 'cau', name: 'Nghe câu', hint: 'chạm vào hình' },
  { id: 'nghia', name: 'Đọc nghĩa', hint: 'chạm vào chữ Nhật' },
  { id: 'trong', name: 'Câu trống', hint: 'từ nào điền vào' },
];
export const prefs = { rival: 0, mode: 'tu' };

/** Bài trên chiếu: ưu tiên thẻ sắp quên, tránh để hai thẻ dễ lẫn cùng lúc ở mức dễ. */
function deal(st, day, size, mode, strict) {
  const known = Object.keys(st.cards)
    .map(Number)
    .filter((n) => mode !== 'trong' || !isPattern(n));
  const pool = shuffle(known).sort((a, b) => chance(st.cards[a], day) + Math.random() * 0.3 - chance(st.cards[b], day) - Math.random() * 0.3);
  const out = [];
  for (const n of pool) {
    if (out.length >= size) break;
    if (!strict && out.some((m) => rivals(m, n))) continue;
    out.push(n);
  }
  for (const n of pool) if (out.length < size && !out.includes(n)) out.push(n);
  return out;
}

function render(root, { go }) {
  const st = state();
  const day = dayOf();
  const rival = RIVALS[prefs.rival];
  let { mode } = prefs;
  if ((mode === 'tu' || mode === 'cau') && !st.set.sound) mode = 'nghia';
  // Hai cột trên điện thoại để hình đủ to; màn hình rộng thì bốn cột (điện thoại xoay ngang chỉ đủ hai hàng)
  const size = innerWidth >= 760 ? (innerHeight < 500 ? 8 : 12) : innerHeight < 620 ? 6 : innerHeight < 780 ? 8 : 10;
  const board = deal(st, day, size, mode, prefs.rival >= 2);
  if (board.length < 6) {
    go('choi', { replace: true });
    return null;
  }
  // 空札: bài đọc tới nhưng không có trên chiếu, chạm vào là お手つき
  const others = shuffle((Object.keys(st.cards).length > size + 3 ? Object.keys(st.cards).map(Number) : CARDS.map((c) => c.n)).filter((n) => !board.includes(n) && (mode !== 'trong' || !isPattern(n))));
  const calls = shuffle([...board.map((n) => ({ n })), ...others.slice(0, rival.empty).map((n) => ({ n, empty: true }))]);
  const byText = mode === 'nghia' || mode === 'trong';

  let me = 0;
  let foe = 0;
  let i = -1;
  let live = false; // đang chờ chạm
  let t0 = 0;
  let timer = 0;
  let alive = true;
  const times = [];
  const missed = [];

  const mine = h('b', null, '0');
  const theirs = h('b', null, '0');
  const face = h('img', { src: `img/${rival.img}.webp`, alt: rival.jp, width: 240, height: 240 });
  const prompt = h('div', { class: 'k-call', 'aria-live': 'polite' });
  const timeBar = h('i');
  const tiles = shuffle(board).map((n) =>
    h('button', { type: 'button', class: `fuda${byText ? ' text' : ''}`, data: { n }, style: sky(n), 'aria-label': byText ? null : shortVi(n), onpointerdown: (e) => (e.preventDefault(), tap(n)), onclick: (e) => e.detail === 0 && tap(n) }, byText ? jp(card(n).jp) : picture(n, { asking: true }), h('span', { class: 'fuda-ans' }, byText ? shortVi(n) : jp(card(n).jp))),
  );
  const mat = h('div', { class: 'tatami' }, tiles);
  const box = h(
    'div',
    { class: 'karuta' },
    h(
      'header',
      { class: 'k-top' },
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Bỏ ván', onclick: () => go('choi', { replace: true }) }, icon('close')),
      h('div', { class: 'k-score' }, h('span', null, 'Bạn ', mine), h('span', { class: 'k-foe' }, theirs, ' ', h('span', { lang: 'ja', class: 'jp' }, rival.jp), face)),
    ),
    h('div', { class: 'k-time' }, timeBar),
    prompt,
    mat,
  );
  root.append(box);
  keepAwake(true);
  audio.preload(calls.map((c) => `h${c.n}`));

  const tileOf = (n) => mat.querySelector(`[data-n="${n}"]`);

  const spoken = (n) => (mode !== 'cau' ? card(n).jp : isPattern(n) ? card(n).sj.map((x) => x[1]).join('') : card(n).ex[0].replace(/\*/g, ''));
  const say = (n, more) => speak(mode === 'cau' ? `s${n}` : `h${n}`, null, spoken(n), more);
  /** Đọc lá tiếp theo. begin(): gọi khi người chơi bắt đầu nghe hoặc thấy đề. */
  function ask(n, begin) {
    const c = card(n);
    if (mode === 'nghia') prompt.replaceChildren(h('p', { class: 'k-vi' }, c.vi));
    else if (mode === 'trong') prompt.replaceChildren(h('p', { lang: 'ja', class: 'jp k-ja' }, c.ex[0].split('*').map((t, k) => (k % 2 ? h('span', { class: 'hole' }) : ruby(t)))));
    else prompt.replaceChildren(speaker(() => say(n)), h('p', { class: 'k-wait' }, mode === 'cau' ? 'Nghe câu…' : 'Nghe…'));
    if (byText) return begin();
    say(n, {
      onStart: begin,
      onMute: () => {
        prompt.replaceChildren(h('p', { lang: 'ja', class: 'jp k-ja' }, ruby(spoken(n)))); // không ra tiếng được thì đọc bằng mắt
        begin();
      },
    });
    setTimeout(begin, 2500); // tiếng bị chặn: vẫn phải chơi tiếp được, còn nút loa để bấm
  }
  /** Đối thủ ra tay sau bao lâu: câu dài thì phải nghe lâu hơn mới biết. */
  function foeTime(n) {
    const extra = mode === 'cau' ? audio.duration(`s${n}`) * 0.55 : mode === 'tu' ? audio.duration(`h${n}`) * 0.5 : mode === 'trong' ? 2200 : 700;
    return rival.sec * 1000 * (0.85 + Math.random() * 0.35) + extra;
  }

  async function next() {
    if (!alive) return;
    i++;
    if (i >= calls.length) return end();
    const lot = i;
    ask(calls[i].n, () => lot === i && lot !== opened && alive && start(calls[i]));
  }
  let opened = -1; // lá đang tính giờ: đồng hồ chỉ chạy từ lúc tiếng thật sự phát ra
  function start({ n, empty }) {
    opened = i;
    live = true;
    t0 = performance.now();
    const ms = empty ? 3400 : foeTime(n);
    timeBar.style.transition = 'none';
    timeBar.style.transform = 'scaleX(1)';
    void timeBar.offsetWidth;
    timeBar.style.transition = `transform ${ms}ms linear`;
    timeBar.style.transform = 'scaleX(0)';
    timer = setTimeout(() => {
      if (!live || !alive) return;
      live = false;
      if (empty) return settle(null, `Không có lá này trên chiếu. Giỏi, bạn không mắc bẫy 空札.`);
      foe++;
      missed.push(n);
      if (rival.sec >= 4) flagWeak(st, n, day);
      take(n, 'foe');
      settle(n, 'Đối thủ nhanh tay hơn.');
    }, ms);
  }

  function tap(n) {
    if (!live) return;
    const { n: want, empty } = calls[i];
    live = false;
    clearTimeout(timer);
    timeBar.style.transition = 'none';
    const tile = tileOf(n);
    if (n === want) {
      const ms = performance.now() - t0;
      times.push(ms);
      me++;
      audio.sfx('slap');
      take(n, 'me');
      return settle(n, `${(ms / 1000).toFixed(1).replace('.', ',')} giây`);
    }
    // お手つき
    audio.sfx('bad');
    tile.classList.add('no');
    setTimeout(() => tile.classList.remove('no'), 450);
    foe++;
    missed.push(want);
    flagWeak(st, want, day);
    if (!empty) take(want, 'foe');
    return settle(want, empty ? 'お手つき! Lá này không có trên chiếu.' : 'お手つき! Chạm nhầm, mất thẻ.');
  }

  function take(n, who) {
    tileOf(n)?.classList.add('taken', who);
  }

  async function settle(n, text) {
    mine.textContent = me;
    theirs.textContent = foe;
    prompt.replaceChildren(h('div', { class: 'k-res' }, n ? h('p', null, jp(card(n).jp), h('small', null, shortVi(n))) : null, h('p', { class: 'sub' }, mixed(text))));
    await wait(calm() ? 1100 : n ? 1250 : 1500);
    if (!alive) return;
    if (n) tileOf(n)?.classList.add('gone');
    next();
  }

  function end() {
    keepAwake(false);
    const win = me > foe;
    const log = logOf(st, day);
    log.play++;
    const key = `${prefs.rival}-${mode}`;
    if (win) st.games.wins[key] = (st.games.wins[key] || 0) + 1;
    const avg = times.length ? Math.round(times.reduce((a, x) => a + x, 0) / times.length) : 0;
    const old = st.games.best[mode];
    const record = avg && times.length >= 5 && (!old || avg < old);
    if (record) st.games.best[mode] = avg;
    save();
    audio.sfx(win ? 'win' : 'stamp');
    const sec = (x) => `${(x / 1000).toFixed(1).replace('.', ',')} giây`;
    root.replaceChildren(
      h(
        'div',
        { class: 'page k-end' },
        h('div', { class: 'k-verdict' }, h('div', { class: `hanko big down ${win ? '' : 'blue'}`, 'aria-hidden': 'true' }, h('span', null, win ? '勝' : me === foe ? '引分' : '負')), h('div', null, h('h1', null, win ? 'Bạn thắng' : me === foe ? 'Hoà' : 'Thua ván này'), h('p', { class: 'lead' }, `${me} – ${foe} với `, h('span', { lang: 'ja', class: 'jp' }, rival.jp)))),
        avg ? h('p', null, `Trung bình ${sec(avg)} mỗi lá.`, record && old ? ` Kỷ lục mới, trước đây ${sec(old)}.` : '') : null,
        missed.length ? [h('h2', null, 'Những lá bị mất'), h('div', { class: 'mini-list' }, [...new Set(missed)].map((n) => miniCard(n)))] : h('p', null, 'Không mất lá nào.'),
        win && prefs.rival < 3 ? h('p', { class: 'sub' }, `Thử sức với ${RIVALS[prefs.rival + 1].jp} xem sao.`) : null,
        h('div', { class: 'dock' }, h('div', { class: 'pair' }, h('button', { type: 'button', class: 'btn', onclick: () => go('choi') }, 'Đổi đối thủ'), h('button', { type: 'button', class: 'btn main', onclick: () => go('karuta') }, 'Ván nữa'))),
      ),
    );
    scrollTo(0, 0);
  }

  // Như karuta thật: có vài giây nhìn bàn trước khi đọc lá đầu tiên
  (async () => {
    const pics = [...mat.querySelectorAll('img')];
    if (pics.some((x) => !x.complete)) prompt.replaceChildren(h('p', { class: 'k-wait' }, 'Đang bày thẻ…'));
    await Promise.race([Promise.all(pics.map((x) => x.decode().catch(() => {}))), wait(8000)]);
    if (!alive) return;
    for (let k = byText ? 5 : 4; k > 0; k--) {
      prompt.replaceChildren(h('p', { class: 'k-wait' }, `Nhìn bàn cho kỹ… ${k}`));
      await wait(1000);
      if (!alive) return;
    }
    next();
  })();

  const onKey = (e) => {
    if (e.key === 'Escape') go('choi', { replace: true });
    const k = Number(e.key);
    if (k >= 1 && k <= tiles.length && !tiles[k - 1].classList.contains('taken')) tap(Number(tiles[k - 1].dataset.n));
  };
  document.addEventListener('keydown', onKey);
  return () => {
    alive = false;
    clearTimeout(timer);
    keepAwake(false);
    document.removeEventListener('keydown', onKey);
    save();
  };
}
export default { render };
