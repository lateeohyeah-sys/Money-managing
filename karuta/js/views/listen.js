// Nghe rảnh tay: từ → khoảng lặng để nhớ nghĩa → câu → khoảng lặng để nói theo → câu lần nữa.
// Tất cả ghép thành một bản liền nên khoá màn hình, bỏ máy vào túi vẫn chạy.
import * as audio from '../audio.js';
import { card, imgOf, isPattern, jpOf, shortVi } from '../cards.js';
import { dayOf } from '../days.js';
import { headword, picture, sky, toneOf, viLine } from '../face.js';
import { chance, shuffle } from '../session.js';
import { state } from '../store.js';
import { chunks, h, icon, jp, toast } from '../ui.js';

const THINK = 1800;
const COUNT = 20;

function render(root, { go }) {
  const st = state();
  const day = dayOf();
  const known = Object.keys(st.cards).map(Number);
  // Thẻ sắp quên trước, rồi xáo để không thành một chuỗi thuộc lòng
  const list = shuffle([...known].sort((a, b) => chance(st.cards[a], day) - chance(st.cards[b], day)).slice(0, COUNT));
  if (!list.length) {
    go('choi', { replace: true });
    return null;
  }
  const art = h('div', { class: 'run-art' });
  const body = h('div', { class: 'run-body' });
  const bar = h('i');
  const playBtn = h('button', { type: 'button', class: 'ear small', 'aria-label': 'Phát', onclick: toggle }, icon('start', 34));
  const box = h(
    'div',
    { class: 'run listen' },
    h('header', { class: 'run-top' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Thoát', onclick: () => go('choi', { replace: true }) }, icon('close')), h('div', { class: 'run-bar' }, bar)),
    art,
    h('div', { class: 'run-sheet' }, body, h('footer', { class: 'dock' }, h('div', { class: 'player' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Thẻ trước', onclick: () => jump(-1) }, icon('prev')), playBtn, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Thẻ sau', onclick: () => jump(1) }, icon('skip'))))),
  );
  root.append(box);

  let el = null;
  let starts = [];
  let cur = -1;
  let gone = false;

  function show(i) {
    if (i === cur || i < 0) return;
    cur = i;
    const n = list[i];
    const c = card(n);
    const v = sky(n);
    for (const k in v) box.style.setProperty(k, v[k]);
    box.dataset.tone = toneOf(v['--sky']);
    art.replaceChildren(picture(n, { cls: 'pic' }));
    body.replaceChildren(h('p', { class: 'cap' }, `${i + 1} trên ${list.length}`), headword(n, { sound: false }).el, h('p', { class: 'gloss' }, c.vi), h('div', { class: 'sent' }, isPattern(n) ? chunks(c.sj, 'ja', 'line') : jp(c.ex[0], 'line hl'), viLine(n)));
    if ('mediaSession' in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: jpOf(n), artist: shortVi(n), album: 'Karuta công sở', artwork: [{ src: new URL(imgOf(n), location.href).href, sizes: '900x600', type: 'image/webp' }] });
    }
  }
  const paint = () => {
    const on = el && !el.paused;
    playBtn.replaceChildren(icon(on ? 'pause' : 'start', 34));
    playBtn.setAttribute('aria-label', on ? 'Tạm dừng' : 'Phát');
  };
  async function toggle() {
    if (!el) return start();
    if (el.paused) await el.play().catch(() => {});
    else el.pause();
    return paint();
  }
  function jump(d) {
    if (!el) return;
    const i = Math.min(list.length - 1, Math.max(0, cur + d));
    el.currentTime = starts[i];
    show(i);
  }
  async function start() {
    playBtn.disabled = true;
    const seq = [];
    const first = [];
    for (const n of list) {
      first.push(seq.length);
      const len = audio.duration(`s${n}`);
      seq.push({ id: `h${n}` }, { gap: THINK }, { id: `s${n}` }, { gap: Math.round(len * 1.1) + 400 }, { id: `s${n}` }, { gap: 900 });
    }
    let made = null;
    try {
      made = await audio.playlist(seq);
    } catch {
      toast('Chưa tải được giọng đọc. Kiểm tra mạng rồi thử lại.');
    }
    playBtn.disabled = false;
    if (!made || gone) return;
    el = made.audio;
    starts = first.map((k) => made.at[k]);
    el.playbackRate = st.set.rate;
    el.ontimeupdate = () => {
      const t = el.currentTime + 0.05;
      show(starts.findLastIndex((s) => s <= t));
      bar.style.width = `${(el.currentTime / made.total) * 100}%`;
    };
    el.onplay = el.onpause = paint;
    el.onended = () => {
      paint();
      toast('Hết danh sách.');
    };
    if ('mediaSession' in navigator) {
      const set = (k, fn) => {
        try {
          navigator.mediaSession.setActionHandler(k, fn);
        } catch {
          /* máy không hỗ trợ nút này */
        }
      };
      set('play', () => el.play());
      set('pause', () => el.pause());
      set('nexttrack', () => jump(1));
      set('previoustrack', () => jump(-1));
    }
    await el.play().catch(() => {});
    paint();
  }
  show(0);
  return () => {
    gone = true;
    if (el) {
      el.pause();
      el.ontimeupdate = el.onplay = el.onpause = el.onended = null;
    }
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
  };
}
export default { render };
