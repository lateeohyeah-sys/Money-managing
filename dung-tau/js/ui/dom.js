// Dựng giao diện. Mọi chữ đi qua textContent nên dữ liệu (tên quán, tên ga…) không bao giờ thành mã.
const SVG = 'http://www.w3.org/2000/svg';
const real = kids => kids.flat(9).filter(x => x !== null && x !== undefined && x !== false && x !== '');
function fill(el, props, kids) {
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.setAttribute('class', v);
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...real(kids));
  return el;
}
/** Thay toàn bộ nội dung; bỏ qua null/false như h(). */
export const put = (el, ...kids) => { el.replaceChildren(...real(kids)); return el; };
/** h('button', {class: 'x', onclick: fn}, 'chữ', con…) */
export const h = (tag, props, ...kids) => fill(document.createElement(tag), props, kids);
export const svg = (tag, props, ...kids) => fill(document.createElementNS(SVG, tag), props, kids);
export const $ = (q, el = document) => el.querySelector(q);

const P = {
  back: 'M14.5 5.5 8 12l6.5 6.5', next: 'M9.5 5.5 16 12l-6.5 6.5', down: 'M6 9.5l6 6 6-6', close: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5 9.5 17 19 7.5', swap: 'M7 4v15M7 19l-3.2-3.2M7 19l3.2-3.2M17 20V5M17 5l-3.2 3.2M17 5l3.2 3.2',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM9 14.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20', gps: 'M12 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M12 10.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z',
  pin: 'M12 21s6.5-6 6.5-11a6.5 6.5 0 1 0-13 0c0 5 6.5 11 6.5 11zM12 7.7a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z', map: 'M9 5 4 7v12l5-2 6 2 5-2V5l-5 2-6-2zM9 5v12M15 7v12', cloud: 'M7.5 18.5h9.3a3.9 3.9 0 0 0 .5-7.8 5.4 5.4 0 0 0-10.4-1A4.4 4.4 0 0 0 7.5 18.5z', star: 'M12 4.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z',
  clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.5l3 1.8', walk: 'M13 4.2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12.5 9.2 9 11.5V15M12.5 9.2l.6 5-3 6M13.1 14.2l3.4 5.6M12.6 9.6l2.6 2.7 2.8.7',
  train: 'M7 4h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM5 11h14M8.5 14.2v.01M15.5 14.2v.01M8 17l-2 3M16 17l2 3', share: 'M8.5 9H6v11.5h12V9h-2.5M12 14.5V3.5M8.5 6.8 12 3.3l3.5 3.5', warn: 'M12 4 2.8 19.5h18.4zM12 10v4.5M12 17.2v.01', info: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 11v5M12 8v.01',
  phone: 'M7 4h3l1.5 4-2 1.5a11 11 0 0 0 5 5l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 5 6.2 2 2 0 0 1 7 4z', eat: 'M7 4v5.5a2.2 2.2 0 0 0 4.4 0V4M9.2 4v16M16.8 20V4c-2 1-3 3.2-3 6 0 2 1 3 3 3', cup: 'M6.2 8.5h11.6L16.6 20H7.4zM5 8.5h14M12 8.5l1.4-5H16', bag: 'M5.8 8.5h12.4l1 11.5H4.8zM9 11V7a3 3 0 0 1 6 0v4',
  web: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM4 12h16M12 4c2.4 2.2 3.4 5 3.4 8s-1 5.8-3.4 8c-2.4-2.2-3.4-5-3.4-8s1-5.8 3.4-8z',
  no: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM6.5 6.5l11 11', stay: 'M8 4v9.5h7.5V20M8 13.5V20', add: 'M12 5v14M5 12h14', trash: 'M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5', board: 'M4 5h16v11H4zM8 20h8M12 16v4M7.5 8.8h9M7.5 12h5.5', dl: 'M12 4v11M7.8 11 12 15.2 16.2 11M5 19.5h14', up: 'M6 14.5l6-6 6 6', bus: 'M6 5h12a1.5 1.5 0 0 1 1.5 1.5V17h-15V6.5A1.5 1.5 0 0 1 6 5zM4.5 12h15M8 14.7v.01M16 14.7v.01M7 17v2M17 17v2',
};
export const icon = (name, size = 22) => svg('svg', { class: 'ic', width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, svg('path', { d: P[name] || P.info }));
export const ja = (text, cls) => h('span', { lang: 'ja', class: cls }, text);

let tt = 0;
export function toast(text, ms = 2600) { const el = $('#toast'); el.textContent = text; el.hidden = false; clearTimeout(tt); tt = setTimeout(() => { el.hidden = true; }, ms); }
/** Hộp hỏi. Trả true/false. */
export function ask(text, yes, no) {
  return new Promise(res => {
    const end = v => { d.close(); d.remove(); res(v); }, d = h('dialog', { class: 'ask', oncancel: e => { e.preventDefault(); end(false); } }, h('p', null, text), h('div', { class: 'row end' }, h('button', { class: 'btn', onclick: () => end(false) }, no), h('button', { class: 'btn pri', onclick: () => end(true) }, yes)));
    document.body.append(d); d.showModal();
  });
}
