// Hình minh hoạ trong giao diện: hình lớn có nhãn, chọn từng khung (đúng, sai, trên, dưới…), chạy chuyển động
// với số đo thay đổi theo dáng; và hình nhỏ cho danh sách. Tất cả vẽ tại máy, không tải gì.

import { FIGS, THUMB } from './figures.js';
import { renderFrame, renderThumb, frameView, betweenJoints } from './stage.js';

const themeNow = () => (document.documentElement.dataset.resolvedTheme === 'dark' ? 'dark' : 'light');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let serial = 0;

export const hasFig = (id) => !!FIGS[id];
export const frameCount = (id) => FIGS[id]?.frames.length || 0;

/** Khung nên hiện đầu tiên: khung "đúng", không có thì khung đầu. */
export function bestFrame(id) {
  const i = FIGS[id].frames.findIndex((f) => f.ok);
  return i < 0 ? 0 : i;
}

// ---------- Hình nhỏ ----------

const thumbs = new Map();

/** Địa chỉ (blob) của hình nhỏ; vẽ một lần rồi nhớ. */
export function thumbURL(id, frame = null) {
  const def = FIGS[id];
  if (!def) return '';
  const pick = THUMB[id] || {};
  const f = frame ?? pick.f ?? bestFrame(id);
  const theme = themeNow();
  const key = `${id}|${f}|${theme}`;
  if (!thumbs.has(key)) {
    const svg = renderThumb(def, def.frames[f], { theme, box: pick.box || null });
    thumbs.set(key, URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })));
  }
  return thumbs.get(key);
}

export const thumbHTML = (id, { frame = null, cls = '' } = {}) =>
  `<img class="fig-thumb ${cls}" src="${thumbURL(id, frame)}" alt="" width="112" height="84" decoding="async" draggable="false">`;

// ---------- Hình lớn ----------

const ease = (t) => t * t * (3 - 2 * t);
const STEP = 1 / 24; // chia mỗi đoạn chuyển động thành 24 bước, nhớ lại để lần sau không phải vẽ

/**
 * Gắn hình `id` vào phần tử host.
 *  frame: số khung | 'play' (chạy chuyển động) — mặc định khung đúng
 *  chips: hiện các nút chọn khung; tempo: [giây mỗi đoạn] thay cho nhịp mặc định của hình
 *  tap: chạm vào hình để chạy / dừng chuyển động
 *  compact: hình hiện nhỏ, chỉ giữ nhãn chính và phóng chữ lên chừng này lần
 * Trả về { show(i), play(), at(giây), stop(), refresh(), destroy(), get mode }
 */
export function mountFigure(host, id, { frame = null, chips = true, tempo = null, cls = '', tap = true, compact = 0 } = {}) {
  const def = FIGS[id];
  const uid = `p${++serial}`;
  const size = def.size || [360, 270];
  const canPlay = !!def.anim;
  let mode = frame === 'play' && canPlay ? 'play' : Number.isInteger(frame) ? Math.min(frame, def.frames.length - 1) : bestFrame(id);
  let theme = themeNow();
  let cache = new Map();
  let raf = 0;
  let t0 = 0;
  let last = '';
  let dead = false;

  host.innerHTML = `<div class="figv ${cls}">
    <div class="figv-stage" style="aspect-ratio:${size[0]}/${size[1]}"></div>
    ${chips && (def.frames.length > 1 || canPlay)
      ? `<div class="figv-chips" role="group" aria-label="Chọn hình">
          ${canPlay ? '<button type="button" class="figv-chip" data-fig-play><svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M2.5 1.2v9.6L10.8 6z" fill="currentColor"/></svg>Chuyển động</button>' : ''}
          ${def.frames.map((f, i) => `<button type="button" class="figv-chip ${f.ok === false ? 'bad' : ''}" data-fig="${i}">${esc(f.label.replace(/^\d+\.\s*/, ''))}</button>`).join('')}
        </div>`
      : ''}
  </div>`;
  const stage = host.querySelector('.figv-stage');

  const viewOf = (fr) => {
    const key = `v${def.anim && !fr.view ? 'all' : def.frames.indexOf(fr)}`;
    if (!cache.has(key)) cache.set(key, frameView(def, fr));
    return cache.get(key);
  };
  const paint = (svg) => {
    if (svg === last) return;
    last = svg;
    stage.innerHTML = svg;
  };
  const still = (i) => {
    const key = `f${i}`;
    if (!cache.has(key)) {
      const fr = def.frames[i];
      const small = compact ? { marks: 'main', ls: compact, badge: false } : {};
      cache.set(key, renderFrame(def, fr, { theme, uid, view: viewOf(fr), title: `${def.title}: ${fr.label}`, ...small }).svg);
    }
    return cache.get(key);
  };
  /** Khung ở giữa a → b: chỉ giữ nhãn chính, con số chạy theo dáng. */
  const moving = (a, b, t) => {
    const q = Math.round(t / STEP);
    const key = `m${a}-${b}-${q}`;
    if (!cache.has(key)) {
      const A = def.frames[a];
      const B = def.frames[b];
      const J = betweenJoints(A, B, q * STEP);
      const src = (B.marks || []).some((m) => m.main) ? B : A;
      cache.set(key, renderFrame(def, { ...B, marks: src.marks, ok: undefined }, { theme, uid, view: viewOf(A), J, marks: 'main', ls: compact, title: def.title }).svg);
    }
    return cache.get(key);
  };

  const { path = [], sec = [], hold = [] } = def.anim || {};
  const segs = Math.max(0, path.length - 1);
  const S = Array.from({ length: segs }, (_, i) => tempo?.[i] ?? sec[i] ?? 1);
  const H = Array.from({ length: segs + 1 }, (_, i) => hold[i] ?? 0);
  const total = S.reduce((n, x) => n + x, 0) + H.reduce((n, x) => n + x, 0);

  /** Vẽ chuyển động ở giây thứ t (lặp lại sau mỗi lần). */
  function paintAt(seconds) {
    let t = ((seconds % total) + total) % total;
    for (let i = 0; i <= segs; i++) {
      if (t < H[i]) return paint(still(path[i]));
      t -= H[i];
      if (i === segs) break;
      if (t < S[i]) return paint(moving(path[i], path[i + 1], ease(t / S[i])));
      t -= S[i];
    }
    paint(still(path[segs]));
  }

  function tick(now) {
    if (dead || mode !== 'play') return;
    raf = requestAnimationFrame(tick);
    if (!host.isConnected) return destroy();
    if (document.hidden) return;
    if (!t0) t0 = now;
    paintAt((now - t0) / 1000);
  }

  function sync() {
    cancelAnimationFrame(raf);
    if (mode === 'play') {
      t0 = 0;
      paint(still(path[0]));
      raf = requestAnimationFrame(tick);
    } else if (mode !== 'at') paint(still(mode));
    host.querySelectorAll('[data-fig]').forEach((b) => b.classList.toggle('on', mode !== 'play' && Number(b.dataset.fig) === mode));
    host.querySelector('[data-fig-play]')?.classList.toggle('on', mode === 'play');
  }
  function onClick(e) {
    const b = e.target.closest('[data-fig]');
    if (b) {
      mode = Number(b.dataset.fig);
      return sync();
    }
    if (e.target.closest('[data-fig-play]') || (canPlay && e.target.closest('.figv-stage'))) {
      mode = mode === 'play' ? bestFrame(id) : 'play';
      sync();
    }
  }
  function destroy() {
    dead = true;
    cancelAnimationFrame(raf);
    host.removeEventListener('click', onClick);
    cache.clear();
  }
  if (tap) host.addEventListener('click', onClick);
  sync();
  return {
    show(i) {
      mode = i;
      sync();
    },
    play() {
      if (!canPlay) return;
      mode = 'play';
      sync();
    },
    /** Vẽ đúng giây thứ t của chuyển động, theo đồng hồ của nơi gọi (dẫn tập). Bài không có chuyển động thì bỏ qua. */
    at(t) {
      if (!canPlay || dead) return;
      if (mode !== 'at') {
        mode = 'at';
        sync();
      }
      paintAt(t);
    },
    stop() {
      if (mode === 'play' || mode === 'at') {
        mode = bestFrame(id);
        sync();
      }
    },
    /** Vẽ lại khi đổi giao diện sáng / tối. */
    refresh() {
      if (theme === themeNow()) return;
      theme = themeNow();
      cache = new Map();
      last = '';
      sync();
    },
    destroy,
    /** Số giây hình đứng yên trước khi bắt đầu chuyển động. */
    lead: H[0] || 0,
    get mode() {
      return mode;
    },
  };
}
