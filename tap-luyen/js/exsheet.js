// Bảng chi tiết một động tác: hình lớn chọn được từng khung, mấu chốt, bảng góc, cách làm, lỗi hay gặp,
// bậc, bản dễ hơn / khó hơn, các lần tập trước, nguồn. Và bảng chọn động tác có hình.

import { state, setSettings, subscribe } from './store.js';
import { esc, prose, shortDate } from './util.js';
import { I } from './icons.js';
import { openSheet } from './ui.js';
import { EX, GROUPS, gearOf } from './exercises.js';
import { practiceMove } from './moves.js';
import { historyOf, resultLines, loadText, progressOf } from './trainer-core.js';
import { mountTrend } from './chart.js';
import { mountFigure, thumbHTML } from './fig/player.js';
import { refLinks } from './docs.js';
import { openPractice, isTraining } from './trainer.js';

export const keyBox = (ex, cls = '') => `<div class="key-box ${cls}"><b>Mấu chốt</b><p>${prose(EX[ex].key)}</p></div>`;

/** Bảng góc: bộ phận, con số cần đạt, cách tự kiểm. */
export const angleTable = (ex) =>
  `<div class="group angles">${EX[ex].angles
    .map(([part, value, how]) => `<div class="angle-row"><span><b>${esc(part)}</b>${how ? `<small>${prose(how)}</small>` : ''}</span><i>${prose(value)}</i></div>`)
    .join('')}</div>`;

export const stepsList = (ex) => `<ol class="ex-steps">${EX[ex].steps.map((s) => `<li>${prose(s)}</li>`).join('')}</ol>`;

export const wrongList = (ex) =>
  `<ul class="ex-wrong">${EX[ex].wrong.map(([bad, fix]) => `<li><b>${prose(bad)}</b><span>${prose(fix)}</span></li>`).join('')}</ul>`;

/** Thẻ nhỏ của một động tác: hình, tên, mấu chốt rút gọn. */
export const exCard = (id, attr = 'data-ex', cls = '') =>
  `<button type="button" class="ex-card ${cls}" ${attr}="${esc(id)}">${thumbHTML(id)}<span class="ex-card-t"><b>${esc(EX[id].name)}</b><small>${prose(EX[id].short)}</small></span></button>`;

const linkList = (v) => (Array.isArray(v) ? v.filter((x) => EX[x]) : []);

function relatedHTML(title, v) {
  if (!v || !v.length) return '';
  if (typeof v === 'string') return `<h4 class="group-title">${title}</h4><p class="ex-text">${prose(v)}</p>`;
  const ids = linkList(v);
  return ids.length ? `<h4 class="group-title">${title}</h4><div class="ex-cards">${ids.map((x) => exCard(x)).join('')}</div>` : '';
}

function stagesHTML(id) {
  const e = EX[id];
  if (!e.stages) return '';
  const at = state.settings.stages[id] || 0;
  return `<h4 class="group-title">Các bậc · chạm để chọn bậc đang tập</h4>
    <div class="group stages" role="radiogroup" aria-label="Bậc đang tập">${e.stages
      .map(
        (s, i) => `<button type="button" class="row stage-row ${i === at ? 'on' : ''}" data-stage="${i}" role="radio" aria-checked="${i === at}">
          <span class="stage-no">${i + 1}</span><span class="row-main"><span class="row-title">${esc(s.name)}</span>${s.need ? `<span class="row-sub">Lên bậc sau khi đạt ${esc(s.need)}</span>` : ''}</span>
          ${i === at ? `<span class="row-check">${I.check}</span>` : ''}</button>`,
      )
      .join('')}</div>`;
}

/** Kết quả các buổi trước: biểu đồ (từ buổi thứ hai) và danh sách mọi buổi, buổi cũ gập lại. */
function historyHTML(id, prog) {
  const m = practiceMove(id);
  const lines = historyOf(id, state.days).map((h) => {
    const sets = resultLines(h, m).map((t) => `<span class="nb">${esc(t)}</span>`).join(' ');
    return `<div class="calc-line hist-line"><span>${esc(shortDate(h.date))}</span><b>${h.load != null ? `${esc(loadText(id, h.load))}<small>${sets}</small>` : sets}</b></div>`;
  });
  if (!lines.length) return '';
  const more = lines.slice(6);
  return `<h4 class="group-title">Bạn đã tập</h4>
    <div class="group">${prog && prog.points.length > 1 ? '<div class="ch-box" data-bind="chart"></div>' : ''}
      <div class="calc">${lines.slice(0, 6).join('')}${more.length ? `<details class="calc-more"><summary>${more.length} buổi trước nữa</summary>${more.join('')}</details>` : ''}</div></div>`;
}

/** Mở bảng chi tiết. frame: khung hình hiện đầu tiên. */
export function openExSheet(id, { frame = null } = {}) {
  const e = EX[id];
  if (!e) return null;
  const gear = gearOf(id);
  const staged = e.stages ? e.stages[state.settings.stages[id] || 0]?.frame : null;
  let unsub = () => {};
  let fig = null;
  const s = openSheet({
    title: GROUPS[e.group].name,
    className: 'sheet-ex',
    onClose: () => {
      unsub();
      fig?.destroy();
    },
    body: `
      <div class="ex-fig" data-bind="fig"></div>
      <h3 class="ex-name">${esc(e.name)}</h3>
      ${keyBox(id)}
      <h4 class="group-title">Góc và khoảng cách cần đạt</h4>
      ${angleTable(id)}
      <p class="hint pad">Số trên hình tính theo người cao 170 cm. Tay chân dài ngắn khác nhau nên lệch vài độ là bình thường.</p>
      <h4 class="group-title">Cách làm</h4>
      ${stepsList(id)}
      <h4 class="group-title">Lỗi hay gặp và cách sửa</h4>
      ${wrongList(id)}
      ${e.feel ? `<h4 class="group-title">Làm đúng thì thấy</h4><p class="ex-text">${prose(e.feel)}</p>` : ''}
      ${e.stop ? `<div class="note ex-stop">${I.warn}<span>${esc(e.stop)}</span></div>` : ''}
      <div data-bind="live"></div>
      ${relatedHTML('Dễ hơn', e.easier)}
      ${relatedHTML('Khó hơn', e.harder)}
      ${e.load?.how ? `<h4 class="group-title">Đo và tăng dần</h4><p class="ex-text">${prose(e.load.how)}</p>` : ''}
      ${gear.length ? `<h4 class="group-title">Đồ cần có</h4><p class="ex-text">${esc(gear.join(' · '))}</p>` : ''}
      ${e.why ? `<h4 class="group-title">Vì sao tập</h4><p class="ex-text">${prose(e.why)}</p>` : ''}
      <h4 class="group-title">Nguồn</h4>
      <div class="doc">${refLinks(e.ref || [])}</div>
      ${isTraining() ? '' : `<div class="sheet-actions"><button type="button" class="btn primary block" data-act="practice">${I.play}<span>Tập thử động tác này</span></button></div>`}`,
  });
  fig = mountFigure(s.body.querySelector('[data-bind="fig"]'), id, { frame: frame ?? staged });
  const live = s.body.querySelector('[data-bind="live"]');
  const render = () => {
    const prog = progressOf(id, state.days);
    live.innerHTML = stagesHTML(id) + historyHTML(id, prog);
    const box = live.querySelector('[data-bind="chart"]');
    if (box) mountTrend(box, prog);
  };
  render();
  unsub = subscribe(render);
  s.body.addEventListener('click', (ev) => {
    const st = ev.target.closest('[data-stage]');
    if (st) {
      const i = Number(st.dataset.stage);
      setSettings({ stages: { ...state.settings.stages, [id]: i } });
      fig.show(e.stages[i].frame);
      return;
    }
    const go = ev.target.closest('[data-ex]');
    if (go) return void openExSheet(go.dataset.ex);
    if (ev.target.closest('[data-act="practice"]')) {
      openPractice(id);
      s.close();
    }
  });
  return s;
}

/** Chọn một động tác trong danh sách (có hình). Trả về Promise<mã | null>. */
export function pickEx({ title, ids, note = '' }) {
  return new Promise((resolve) => {
    let picked = null;
    const s = openSheet({
      title,
      className: 'sheet-list',
      body: `${note ? `<p class="hint pad-top">${esc(note)}</p>` : ''}<div class="ex-cards">${ids.map((x) => exCard(x)).join('')}</div>`,
      onClose: () => resolve(picked),
    });
    s.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ex]');
      if (!b) return;
      picked = b.dataset.ex;
      s.close();
    });
  });
}
