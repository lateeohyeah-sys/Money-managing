// Màn hình "Động tác": 45 động tác có hình minh hoạ, tìm theo tên, lọc theo nhóm hoặc theo buổi hôm nay.

import { esc, num, todayKey } from '../util.js';
import { I } from '../icons.js';
import { EX, EX_IDS, exByGroup, searchEx } from '../exercises.js';
import { programEnv, dayView } from '../progstate.js';
import { exCard, openExSheet } from '../exsheet.js';
import { topHTML } from './common.js';

let group = 'all';
let query = '';

/** Động tác của các buổi hôm nay, theo thứ tự tập. */
function todayIds() {
  const today = todayKey();
  const out = new Set();
  for (const s of dayView(today, programEnv(today)).sessions)
    for (const it of s.items) if (!it.blocked) for (const m of it.moves) out.add(m.ex);
  return [...out];
}

const cards = (ids) => `<div class="ex-cards">${ids.map((id) => exCard(id)).join('')}</div>`;

function listHTML(today) {
  if (query.trim()) {
    const found = searchEx(query);
    return found.length
      ? cards(found)
      : `<div class="empty"><h3>Không thấy động tác nào</h3><p>Thử tên ngắn hơn, ví dụ “tuck”, “vai”, “cổ tay”.</p></div>`;
  }
  if (group === 'today' && today.length) return cards(today);
  return exByGroup()
    .filter((g) => group === 'all' || g.id === group)
    .map((g) => `<section class="lib-group"><h3>${esc(g.name)}</h3>${cards(g.items)}</section>`)
    .join('');
}

export function renderMoves(root) {
  const today = todayIds();
  if (group === 'today' && !today.length) group = 'all';
  const chips = [['all', 'Tất cả'], ...(today.length ? [['today', 'Buổi hôm nay']] : []), ...exByGroup().map((g) => [g.id, g.name])];
  root.innerHTML = `
    ${topHTML({
      eyebrow: 'Thư viện',
      title: 'Động tác',
      sub: `${num(EX_IDS.length)} động tác có hình, mấu chốt và góc cần đạt`,
      body: `<label class="lib-search">${I.search}<input type="search" placeholder="Tìm: tuck, hollow, cổ tay…" value="${esc(query)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Tìm động tác"></label>`,
    })}
    <div class="body">
      <div class="chip-row lib-groups" role="group" aria-label="Lọc theo nhóm">${chips
        .map(([id, name]) => `<button type="button" class="chip ${group === id ? 'on' : ''}" data-group="${esc(id)}" aria-pressed="${group === id}">${esc(name)}</button>`)
        .join('')}</div>
      <div data-bind="list">${listHTML(today)}</div>
    </div>`;
  const list = root.querySelector('[data-bind="list"]');

  root.oninput = (e) => {
    if (!e.target.matches('.lib-search input')) return;
    query = e.target.value;
    list.innerHTML = listHTML(today);
  };
  root.onclick = (e) => {
    const g = e.target.closest('[data-group]');
    if (g) {
      group = g.dataset.group;
      query = '';
      root.querySelector('.lib-search input').value = '';
      root.querySelectorAll('[data-group]').forEach((b) => {
        const on = b.dataset.group === group;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      list.innerHTML = listHTML(today);
      const top = root.querySelector('.body').offsetTop;
      if (window.scrollY > top) window.scrollTo({ top, behavior: 'auto' });
      return;
    }
    const x = e.target.closest('[data-ex]');
    if (x && EX[x.dataset.ex]) openExSheet(x.dataset.ex);
  };
}
