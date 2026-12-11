// Thành phần giao diện dùng chung: bảng trượt (sheet), thông báo, hộp thoại xác nhận, bộ chọn.

import { esc } from './util.js';
import { I } from './icons.js';

const stack = [];
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Mở một bảng trượt từ dưới lên (kiểu iOS).
 * opts: { title, body (html|Node), className, head (html thay cho tiêu đề), right (html nút phải), onClose }
 */
export function openSheet(opts) {
  const { title = '', body = '', className = '', head = null, right = '', onClose } = opts;
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.style.zIndex = String(200 + stack.length * 10);
  wrap.innerHTML = `
    <div class="sheet-backdrop"></div>
    <section class="sheet ${className}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header class="sheet-head">
        <div class="grabber" aria-hidden="true"></div>
        ${head ?? `<div class="sheet-bar">
          <button type="button" class="icon-btn sheet-close" aria-label="Đóng">${I.close}</button>
          <h2>${esc(title)}</h2>
          <div class="sheet-right">${right}</div>
        </div>`}
      </header>
      <div class="sheet-body"></div>
    </section>`;
  const sheet = wrap.querySelector('.sheet');
  const bodyEl = wrap.querySelector('.sheet-body');
  if (typeof body === 'string') bodyEl.innerHTML = body;
  else if (body) bodyEl.append(body);
  document.body.append(wrap);
  document.body.classList.add('modal-open');

  let closed = false;
  const api = {
    wrap,
    el: sheet,
    body: bodyEl,
    close(result) {
      if (closed) return;
      closed = true;
      const i = stack.indexOf(api);
      if (i >= 0) stack.splice(i, 1);
      wrap.classList.remove('open');
      sheet.style.transform = '';
      const remove = () => {
        wrap.remove();
        if (!stack.length) document.body.classList.remove('modal-open');
      };
      if (reduceMotion()) remove();
      else setTimeout(remove, 380);
      onClose?.(result);
    },
  };
  stack.push(api);

  wrap.querySelector('.sheet-backdrop').addEventListener('click', () => api.close());
  wrap.querySelector('.sheet-close')?.addEventListener('click', () => api.close());
  enableDrag(api);
  // Kích hoạt hiệu ứng mở
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('open')));
  return api;
}

export const topSheet = () => stack[stack.length - 1] || null;
export const closeAllSheets = () => [...stack].reverse().forEach((s) => s.close());

/** Kéo xuống để đóng: kéo ở phần đầu bảng hoặc vùng có data-drag. */
function enableDrag(api) {
  const sheet = api.el;
  let startY = 0;
  let dy = 0;
  let t0 = 0;
  let active = false;
  let pid = null;
  sheet.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const zone = e.target.closest('.sheet-head, [data-drag]');
    if (!zone || e.target.closest('button, input, select, textarea, a, [data-nodrag]')) return;
    active = true;
    pid = e.pointerId;
    startY = e.clientY;
    dy = 0;
    t0 = performance.now();
  });
  sheet.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== pid) return;
    dy = Math.max(0, e.clientY - startY);
    if (dy > 4) {
      sheet.classList.add('dragging');
      sheet.style.transform = `translateY(${dy}px)`;
    }
  });
  const end = (e) => {
    if (!active || e.pointerId !== pid) return;
    active = false;
    sheet.classList.remove('dragging');
    const v = dy / Math.max(1, performance.now() - t0);
    if (dy > 110 || (dy > 40 && v > 0.6)) api.close();
    else sheet.style.transform = '';
  };
  sheet.addEventListener('pointerup', end);
  sheet.addEventListener('pointercancel', end);
}

// ---------- Thông báo ngắn ----------
let toastTimer = null;
export function toast(message, { action, onAction, type = '', duration = 3200 } = {}) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.append(el);
  }
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-msg">${esc(message)}</span>${action ? `<button type="button" class="toast-action">${esc(action)}</button>` : ''}`;
  if (action) {
    el.querySelector('.toast-action').addEventListener('click', () => {
      hide();
      onAction?.();
    });
  }
  // eslint-disable-next-line no-unused-expressions
  el.offsetWidth;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide, duration);
  function hide() {
    el.classList.remove('show');
  }
}

// ---------- Hộp thoại xác nhận ----------
/**
 * opts: { title, message, confirmText, cancelText, destructive, requireText, single }
 * Trả về Promise<boolean>.
 */
export function confirmDialog(opts) {
  const { title, message = '', confirmText = 'Đồng ý', cancelText = 'Huỷ', destructive = false, requireText = null, single = false, altText = null } = opts;
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'alert-wrap';
    wrap.style.zIndex = String(400 + stack.length * 10);
    wrap.innerHTML = `
      <div class="alert" role="alertdialog" aria-modal="true" aria-labelledby="alert-title">
        <div class="alert-content">
          <h3 id="alert-title">${esc(title)}</h3>
          ${message ? `<p>${esc(message).replace(/\n/g, '<br>')}</p>` : ''}
          ${requireText ? `<input class="alert-input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Gõ ${esc(requireText)} để xác nhận" aria-label="Gõ ${esc(requireText)} để xác nhận">` : ''}
        </div>
        <div class="alert-actions ${single ? 'single' : ''} ${altText ? 'stack' : ''}">
          ${altText ? `<button type="button" class="alert-btn strong ${destructive ? 'danger' : ''}" data-v="1">${esc(confirmText)}</button>
            <button type="button" class="alert-btn ${destructive ? 'danger' : ''}" data-v="2">${esc(altText)}</button>
            <button type="button" class="alert-btn" data-v="0">${esc(cancelText)}</button>` : `
          ${single ? '' : `<button type="button" class="alert-btn" data-v="0">${esc(cancelText)}</button>`}
          <button type="button" class="alert-btn strong ${destructive ? 'danger' : ''}" data-v="1" ${requireText ? 'disabled' : ''}>${esc(confirmText)}</button>`}
        </div>
      </div>`;
    document.body.append(wrap);
    requestAnimationFrame(() => wrap.classList.add('open'));
    const input = wrap.querySelector('.alert-input');
    const okBtn = wrap.querySelector('[data-v="1"]');
    if (input) {
      input.addEventListener('input', () => {
        okBtn.disabled = input.value.trim().toUpperCase() !== requireText.toUpperCase();
      });
      setTimeout(() => input.focus(), 250);
    }
    const finish = (v) => {
      wrap.classList.remove('open');
      setTimeout(() => wrap.remove(), 200);
      resolve(v);
    };
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (b && !b.disabled) finish(b.dataset.v === '1' ? true : b.dataset.v === '2' ? 'alt' : false);
    });
  });
}

export const alertDialog = (title, message) => confirmDialog({ title, message, confirmText: 'OK', single: true });

// ---------- Bộ chọn danh sách ----------
/** items: [{value, label, icon?, sub?, color?}] → Promise<value|null> */
export function pickFrom({ title, items, selected = null, footer = '' }) {
  return new Promise((resolve) => {
    let result = null;
    const html = `
      <div class="group">
        ${items
          .map(
            (it) => `
          <button type="button" class="row pick-row" data-value="${esc(it.value)}">
            ${it.icon ? `<span class="row-icon" ${it.color ? `style="background:${esc(it.color)}"` : ''}>${esc(it.icon)}</span>` : ''}
            <span class="row-main"><span class="row-title">${esc(it.label)}</span>${it.sub ? `<span class="row-sub">${esc(it.sub)}</span>` : ''}</span>
            ${String(it.value) === String(selected) ? `<span class="row-check">${I.check}</span>` : ''}
          </button>`,
          )
          .join('')}
      </div>${footer}`;
    const s = openSheet({ title, body: html, className: 'sheet-list', onClose: () => resolve(result) });
    s.body.addEventListener('click', (e) => {
      const b = e.target.closest('.pick-row');
      if (!b) return;
      const it = items.find((x) => String(x.value) === b.dataset.value);
      result = it ? it.value : null;
      s.close();
    });
  });
}

// ---------- Bàn phím ảo iOS: nâng bảng trượt lên trên bàn phím ----------
export function initViewportHandling() {
  const vv = window.visualViewport;
  if (!vv) return;
  const update = () => {
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    document.documentElement.style.setProperty('--kb', `${kb > 80 ? kb : 0}px`);
    document.documentElement.classList.toggle('kb-open', kb > 80);
  };
  vv.addEventListener('resize', update);
  vv.addEventListener('scroll', update);
  update();
}

/** Hiệu ứng đếm số nhẹ cho con số chính. */
export function animateNumber(el, to, format) {
  const from = Number(el.dataset.value ?? to);
  el.dataset.value = String(to);
  if (reduceMotion() || from === to) {
    el.textContent = format(to);
    return;
  }
  const t0 = performance.now();
  const dur = 450;
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = format(Math.round(from + (to - from) * e));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
