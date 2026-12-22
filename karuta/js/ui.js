// Vài hàm dựng giao diện. Mọi chữ đều đi qua textContent nên dữ liệu không bao giờ thành mã.
import { parts, plain, rubyRuns } from './text.js';

const SVG = 'http://www.w3.org/2000/svg';

function fill(el, props, kids) {
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.setAttribute('class', v);
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k === 'data') Object.assign(el.dataset, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
/** h('button', { class: 'x', onclick: fn }, 'chữ', con…) */
export const h = (tag, props, ...kids) => fill(document.createElement(tag), props, kids);
export const s = (tag, props, ...kids) => fill(document.createElementNS(SVG, tag), props, kids);

const PATHS = {
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M14.5 5.5L8 12l6.5 6.5',
  next: 'M9.5 5.5L16 12l-6.5 6.5',
  sound: 'M4 9.5v5h3.2L12 18.5v-13L7.2 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11',
  mute: 'M4 9.5v5h3.2L12 18.5v-13L7.2 9.5zM16 9.5l5 5M21 9.5l-5 5',
  today: 'M4 21V8l7-4v17M11 10l9 3v8M3 21h18M7 11v.01M7 15v.01M15.5 16v.01',
  play: 'M5 4.5h8.5v12H5zM16 7.5l3.6 1-3 11.2-7.4-2',
  cards: 'M4 5h16v5H4zM4 14h16v5H4z',
  progress: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM9 14.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z',
  bulb: 'M9 18h6M10 21h4M8.5 14.5a5.5 5.5 0 1 1 7 0c-.6.5-1 1.2-1 2h-5c0-.8-.4-1.5-1-2z',
  pause: 'M8 5v14M16 5v14',
  start: 'M7 4.5v15l12-7.5z',
  prev: 'M18 5v14l-9-7zM6 5v14',
  skip: 'M6 5v14l9-7zM18 5v14',
  out: 'M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9',
  share: 'M8.5 9H6v11.5h12V9h-2.5M12 14.5V3.5M8.5 6.8L12 3.3l3.5 3.5',
  add: 'M7.5 4h9A3.5 3.5 0 0 1 20 7.5v9a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 16.5v-9A3.5 3.5 0 0 1 7.5 4zM12 8.3v7.4M8.3 12h7.4',
};
export const icon = (name, size = 24) =>
  s('svg', { class: 'ic', width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, s('path', { d: PATHS[name] }));

// ---------- Chữ Nhật ----------

// Cách đọc dài hơn hẳn chữ Hán (滞|とどこお) thì cho tràn sang kana hai bên, không kéo giãn chữ ra.
const spills = (r, prev, next) => r.r.length >= r.t.length * 2.5 && !prev?.r && !next?.r;

/** Chữ có furigana. */
export const ruby = (m) =>
  rubyRuns(m.replace(/\*/g, '')).map((r, i, all) => {
    if (!r.r) return r.t;
    if (!spills(r, all[i - 1], all[i + 1])) return h('ruby', null, r.t, h('rt', null, r.r));
    return h('ruby', { class: 'spill' }, r.t, h('rt', null, h('span', { style: { '--n': r.r.length } }, r.r)));
  });

/** Tiếng Nhật: <span lang="ja"> kèm furigana, chỗ *nhấn* được bọc <b>. data-i là thứ tự mảnh để sáng theo giọng đọc. */
export const jp = (m, cls = '') =>
  h('span', { lang: 'ja', class: `jp ${cls}` }, m.includes('*') ? parts(m).map((p) => h(p.hl ? 'b' : 'span', { data: { i: p.i } }, ruby(p.t))) : ruby(m));

/** Câu chia mảnh màu: [[1,'…'],[0,'…']] */
export const chunks = (list, lang, cls = '') =>
  h('span', { lang, class: `${lang === 'ja' ? 'jp ' : ''}${cls}` }, list.map(([c, t], i) => h('span', { class: c ? `c${c}` : '', data: { i } }, lang === 'ja' ? ruby(t) : mixed(t))));

/** Tiếng Việt có xen chữ Nhật dạng {漢字|かんじ} và chỗ *nhấn*. */
export const mixed = (m) =>
  parts(m).map((p) => {
    const kids = rubyRuns(p.t).flatMap((r) => (r.r ? h('span', { lang: 'ja', class: 'jp in' }, h('ruby', null, r.t, h('rt', null, r.r))) : splitJa(r.t)));
    return p.hl ? h('b', null, kids) : kids;
  });
const JA = /([\u3040-\u30ff\u4e00-\u9fff々〆〜「」、。]+)/;
const splitJa = (t) => t.split(JA).map((x) => (JA.test(x) ? h('span', { lang: 'ja', class: 'jp in' }, x) : x));

export const label = (m) => plain(m);

/** Tô sáng mảnh thứ i trong một câu (theo giọng đọc). */
export function lightUp(root, i) {
  for (const el of root.querySelectorAll('[data-i]')) el.classList.toggle('on', Number(el.dataset.i) === i);
  root.classList.toggle('reading', i >= 0);
}

// ---------- Thông báo, bảng trượt ----------

let toastTimer = 0;
export function toast(text, action = null) {
  const box = document.getElementById('toast');
  clearTimeout(toastTimer);
  box.replaceChildren(h('span', null, text));
  if (action) {
    box.append(
      h('button', { type: 'button', onclick: () => ((box.hidden = true), action.run()) }, action.label),
    );
  }
  box.hidden = false;
  toastTimer = setTimeout(() => (box.hidden = true), action ? 12000 : 3200);
}

const open = [];
/** Bảng trượt từ dưới lên. build(close) trả về nội dung. */
export function sheet(title, build, { onclose, full = false } = {}) {
  const back = document.activeElement;
  let shut = false;
  const close = () => {
    if (shut) return;
    shut = true;
    open.splice(open.indexOf(close), 1);
    wrap.classList.add('out');
    document.documentElement.classList.toggle('has-sheet', open.length > 0);
    setTimeout(() => wrap.remove(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200);
    onclose?.();
    back?.isConnected && back.focus?.({ preventScroll: true });
  };
  const body = h('div', { class: 'sheet-body' });
  const box = h(
    'div',
    { class: `sheet${full ? ' full' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: '-1' },
    h('div', { class: 'sheet-head' }, h('h2', null, title), h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Đóng', onclick: close }, icon('close'))),
    body,
  );
  const wrap = h('div', { class: 'sheet-wrap', onclick: (e) => e.target === wrap && close(), onkeydown: (e) => e.key === 'Escape' && (e.stopPropagation(), close()) }, box);
  body.append(...[build(close)].flat());
  document.body.append(wrap);
  document.documentElement.classList.add('has-sheet');
  open.push(close);
  box.focus({ preventScroll: true });
  return close;
}
export const closeSheets = () => [...open].reverse().forEach((c) => c());
export const sheetOpen = () => open.length > 0;

/** Hỏi lại trước khi làm. Trả về Promise<boolean>. */
export const confirm = (title, text, yes, { danger = false, no = 'Thôi' } = {}) =>
  new Promise((resolve) => {
    let ok = false;
    sheet(
      title,
      (close) => [
        h('p', null, text),
        h(
          'div',
          { class: 'row-btns' },
          h('button', { type: 'button', class: 'btn', onclick: close }, no),
          h('button', { type: 'button', class: `btn ${danger ? 'danger' : 'main'}`, onclick: () => ((ok = true), close()) }, yes),
        ),
      ],
      { onclose: () => resolve(ok) },
    );
  });

export const minutes = (sec) => Math.max(1, Math.round(sec / 60));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
