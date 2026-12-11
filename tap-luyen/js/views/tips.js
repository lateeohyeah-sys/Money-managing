// Màn hình "Mẹo": cách tập từng bài, luyện nghe 4 bước, kiểm tra mức tối đa, nguồn tham khảo.

import { state } from '../store.js';
import { esc } from '../util.js';
import { I } from '../icons.js';
import { TIPS } from '../tips.js';
import { acStyle } from './common.js';
import { openTipsSheet, openSourcesSheet } from '../docs.js';
import { openTestSheet } from '../activity.js';

export function renderTips(root) {
  const byTip = new Map(state.activities.filter((a) => a.tips).map((a) => [a.tips, a]));
  // Mẹo hạ chậm chỉ hiện khi bạn có bài đó (từ bản 1.2 không còn trong mục tiêu mặc định).
  const rows = Object.entries(TIPS)
    .filter(([k]) => k !== 'neg' || byTip.has(k))
    .map(([k, t]) => {
      const a = byTip.get(k);
      return `<button type="button" class="row" data-tip="${k}"${a ? ` style="${acStyle(a)}"` : ''}>
        <span class="row-icon ${a ? 'tint' : 'sym'}">${a ? esc(a.icon) : I.bulb}</span>
        <span class="row-main"><span class="row-title">${esc(t.title)}</span><span class="row-sub">${esc(t.intro)}</span></span>
        <span class="row-chev">${I.chevron}</span>
      </button>`;
    })
    .join('');
  // Phần bạn đang cần nhất: hông đá ra sau khi hop.
  const [focusTitle, focusItems] = TIPS.hop.sections.find((s) => s[2]) || [];

  root.innerHTML = `
    <header class="top compact"><div class="top-in"><h1 class="title">Mẹo tập</h1></div></header>
    <div class="body">
      ${
        focusTitle
          ? `<div class="card tip-focus">
        <h3>${esc(focusTitle)}</h3>
        <ul>${focusItems.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="row-buttons"><button type="button" class="btn soft" data-tip="hop">${I.bulb}<span>Xem cả bài hop</span></button></div>
      </div>`
          : ''
      }
      <h4 class="group-title">Từng bài</h4>
      <div class="group">${rows}</div>
      <div class="group">
        <button type="button" class="row" data-act="test"><span class="row-icon sym">${I.gauge}</span>
          <span class="row-main"><span class="row-title">Kiểm tra mức tối đa</span><span class="row-sub">Mỗi 2 tuần, ghi lại số HSPU và hop đẹp liên tục</span></span><span class="row-chev">${I.chevron}</span></button>
        <button type="button" class="row" data-act="sources"><span class="row-icon sym">${I.book}</span>
          <span class="row-main"><span class="row-title">Cơ sở & nguồn tham khảo</span><span class="row-sub">Vì sao tập như vậy</span></span><span class="row-chev">${I.chevron}</span></button>
      </div>
      <p class="hint pad">Đau cổ tay hoặc vai thì giảm một nửa khối lượng tuần đó, đừng cố.</p>
    </div>`;

  root.onclick = (e) => {
    const t = e.target.closest('[data-tip]');
    if (t) return openTipsSheet(t.dataset.tip);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'test') openTestSheet();
    else if (act === 'sources') openSourcesSheet();
  };
}
