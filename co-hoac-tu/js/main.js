// Cổ Hoặc Tử — giao diện chính: danh sách, tiểu sử, sự kiện, giới thiệu.
// Điều hướng bằng #: (trống) danh sách · #<mã nhân vật> tiểu sử · #su-kien · #gioi-thieu
import { CHARACTERS, BY_ID, JA } from './data/index.js';
import { COMIC, FACTIONS, FACTION_ORDER, EVENTS, LINEAGE, GLOSSARY, SOURCES, IMAGE_SEARCH } from './data/the-gioi.js';
import { APP_VERSION } from './version.js';
import { initImages, imageURL, imageCount, imagePersistent, saveImage, removeImage, clearImages } from './images.js';

const IS_PWA = document.documentElement.dataset.app === 'co-hoac-tu';
const FATES = { alive: 'Còn sống', dead: 'Đã chết', unknown: 'Chưa rõ' };
const PREF_KEY = 'co-hoac-tu-loc';
const ROUTES = { list: '', events: 'su-kien', about: 'gioi-thieu' };

const viewEls = {
  list: document.getElementById('view-list'),
  detail: document.getElementById('view-detail'),
  events: document.getElementById('view-events'),
  about: document.getElementById('view-about'),
};
const fileInput = document.getElementById('file-input');
const toastEl = document.getElementById('toast');

const ICON_SEARCH =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>';
const ICON_X =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICON_BACK =
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const ICON_DOWN =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
const ICON_PHOTO =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="3"/><circle cx="9" cy="10.5" r="1.8"/><path d="M21 16l-5-5-8 8"/></svg>';

// ---------- Tiện ích ----------

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();

const hasHan = (s) => /\p{Script=Han}/u.test(s);

// Chữ có liên kết: {ma} hoặc {ma|chữ hiện}. Chữ được thoát HTML trước, rồi mới gắn liên kết.
// Không ghi chữ hiện thì dùng tên tiếng Việt; bản tiếng Nhật dùng tên Hán.
const LINK_RE = /\{([a-z0-9-]+)(?:\|([^}]*))?\}/g;
function rich(text, nameOf = (c) => c.name) {
  return esc(text).replace(LINK_RE, (m, id, label) => {
    const c = BY_ID.get(id);
    if (!c) return label || id;
    return `<a class="xref" href="#${id}" data-f="${c.faction}">${label || esc(nameOf(c))}</a>`;
  });
}
const richJa = (text) => rich(text, (c) => c.zh);

let toastTimer = 0;
function toast(text, { action, onAction, duration = 3200 } = {}) {
  clearTimeout(toastTimer);
  toastEl.replaceChildren();
  const span = document.createElement('span');
  span.textContent = text;
  toastEl.append(span);
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = action;
    b.addEventListener('click', () => {
      toastEl.hidden = true;
      onAction?.();
    });
    toastEl.append(b);
  }
  toastEl.hidden = false;
  toastTimer = setTimeout(() => (toastEl.hidden = true), duration);
}

// ---------- Bộ lọc ----------

function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
    return { faction: FACTIONS[p.faction] ? p.faction : 'all', fate: FATES[p.fate] ? p.fate : 'all' };
  } catch {
    return { faction: 'all', fate: 'all' };
  }
}

function savePrefs() {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
  } catch {
    /* không lưu được cũng không sao */
  }
}

const prefs = loadPrefs();
let query = '';

const searchIndex = new Map(
  CHARACTERS.map((c) => [
    c.id,
    {
      text: norm([c.name, c.real, c.aka, c.en, c.short, FACTIONS[c.faction].name].filter(Boolean).join(' ')),
      han: [c.zh, c.sc, c.real, c.aka].filter(Boolean).join(' '),
    },
  ]),
);

function matches(c) {
  if (prefs.faction !== 'all' && c.faction !== prefs.faction) return false;
  if (prefs.fate !== 'all' && c.fate !== prefs.fate) return false;
  const q = query.trim();
  if (!q) return true;
  const idx = searchIndex.get(c.id);
  if (hasHan(q)) return idx.han.includes(q.replace(/\s+/g, ''));
  const nq = norm(q);
  const words = nq.split(/\s+/).filter(Boolean);
  return words.every((w) => idx.text.includes(w)) || idx.text.replace(/\s+/g, '').includes(nq.replace(/\s+/g, ''));
}

// ---------- Áp phích chữ ----------

function art(c, extra = '') {
  const url = imageURL(c.id);
  return `<div class="art${url ? ' has-img' : ''}" data-f="${c.faction}" data-fate="${c.fate}" aria-hidden="true">${
    url ? `<img src="${url}" alt="" decoding="async">` : ''
  }<span class="art-seal">${esc(c.seal)}</span><span class="art-zh">${esc(c.zh)}</span>${extra}</div>`;
}

function avatar(c) {
  const url = imageURL(c.id);
  return `<span class="avatar" data-f="${c.faction}" data-fate="${c.fate}" aria-hidden="true">${
    url ? `<img src="${url}" alt="">` : `<span>${esc(c.seal)}</span>`
  }</span>`;
}

function card(c) {
  const tag = c.fate === 'alive' ? '' : `<span class="art-tag">${FATES[c.fate]}</span>`;
  const sr = c.fate === 'alive' ? '' : `<span class="sr">. ${FATES[c.fate]}</span>`;
  return `<a class="card" href="#${c.id}">${art(c, tag)}<span class="card-name">${esc(c.name)}</span><span class="card-role">${esc(
    c.short,
  )}${sr}</span></a>`;
}

// ---------- Danh sách ----------

let listBuilt = false;
let listDirty = false;

function buildList() {
  const chips = [['all', 'Tất cả'], ...FACTION_ORDER.map((f) => [f, FACTIONS[f].name])]
    .map(
      ([f, label]) =>
        `<button type="button" class="chip" data-faction="${f}"${f === 'all' ? '' : ` data-f="${f}"`} aria-pressed="${
          prefs.faction === f
        }">${f === 'all' ? '' : '<span class="dot"></span>'}${esc(label)}</button>`,
    )
    .join('');
  const segs = [['all', 'Tất cả'], ...Object.entries(FATES)]
    .map(([k, label]) => `<button type="button" data-fate="${k}" aria-pressed="${prefs.fate === k}">${esc(label)}</button>`)
    .join('');
  viewEls.list.innerHTML = `
    <header class="masthead">
      <p class="masthead-han">${esc(COMIC.zh)}</p>
      <h1>Cổ Hoặc Tử</h1>
      <p>${CHARACTERS.length} nhân vật trong bản truyện tranh của Ngưu Lão (1992–2020). Chọn một người để đọc tiểu sử.</p>
    </header>
    <div class="tools">
      <label class="search">${ICON_SEARCH}
        <input type="search" id="q" placeholder="Tìm: Hạo Nam, Sơn Kê, 陳浩南…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Tìm nhân vật">
        <button type="button" class="clear" aria-label="Xóa ô tìm" hidden>${ICON_X}</button>
      </label>
      <div class="chips" role="group" aria-label="Lọc theo bang">${chips}</div>
      <div class="seg" role="group" aria-label="Lọc theo số phận">${segs}</div>
    </div>
    <p class="count" id="count" aria-live="polite"></p>
    <div id="results"></div>`;

  const input = viewEls.list.querySelector('#q');
  const clear = viewEls.list.querySelector('.clear');
  input.addEventListener('input', () => {
    query = input.value;
    clear.hidden = !query;
    renderResults();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
  });
  clear.addEventListener('click', () => {
    input.value = '';
    query = '';
    clear.hidden = true;
    renderResults();
    input.focus();
  });
  viewEls.list.querySelector('.chips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-faction]');
    if (!b) return;
    prefs.faction = b.dataset.faction;
    savePrefs();
    viewEls.list.querySelectorAll('[data-faction]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderResults();
  });
  viewEls.list.querySelector('.seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fate]');
    if (!b) return;
    prefs.fate = b.dataset.fate;
    savePrefs();
    viewEls.list.querySelectorAll('[data-fate]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderResults();
  });
  listBuilt = true;
  renderResults();
}

function renderResults() {
  const results = viewEls.list.querySelector('#results');
  const list = CHARACTERS.filter(matches);
  viewEls.list.querySelector('#count').textContent =
    list.length === CHARACTERS.length ? `${list.length} nhân vật` : `${list.length} / ${CHARACTERS.length} nhân vật`;
  if (!list.length) {
    results.innerHTML = '<p class="empty">Không thấy ai khớp. Thử bỏ bớt bộ lọc hoặc gõ tên khác.</p>';
    return;
  }
  results.innerHTML = FACTION_ORDER.map((f) => [f, list.filter((c) => c.faction === f)])
    .filter(([, cs]) => cs.length)
    .map(
      ([f, cs]) => `
      <section class="group" data-f="${f}" aria-labelledby="g-${f}">
        <div class="group-head"><h2 id="g-${f}">${esc(FACTIONS[f].name)}</h2><span class="han">${esc(
          FACTIONS[f].zh,
        )}</span><span class="n">${cs.length}</span></div>
        <p class="group-about">${esc(FACTIONS[f].about)}</p>
        <div class="grid">${cs.map(card).join('')}</div>
      </section>`,
    )
    .join('');
  listDirty = false;
}

// ---------- Tiểu sử ----------

// Tìm tranh truyện của nhân vật trên Google Hình ảnh (mở trong trình duyệt, chỉ khi người dùng bấm).
const imageSearchURL = (c) => IMAGE_SEARCH + encodeURIComponent(`${c.zh} 古惑仔 漫畫`);

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Thời gian đọc ước chừng: tiếng Việt đếm theo tiếng (các chữ cách nhau bởi khoảng trắng), chừng 250 tiếng một phút.
const WORDS_PER_MINUTE = 250;
function readMinutes(c) {
  const text = [c.lead, ...c.facts.flat(), ...c.life.flatMap((s) => [s.h, ...s.p]), c.film, ...(c.notes || [])]
    .filter(Boolean)
    .join(' ')
    .replace(LINK_RE, (m, id, label) => label || BY_ID.get(id)?.name || id);
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / WORDS_PER_MINUTE));
}

// Bản tiếng Nhật: chữ Nhật đọc chừng 500 chữ một phút. Mỗi mục là một đoạn văn, hoặc { h } là tiêu đề nhỏ.
const JA_CHARS_PER_MINUTE = 500;
const jaText = (x) => (typeof x === 'string' ? x : x.h);
function jaMinutes(ja) {
  const text = ja.p
    .map(jaText)
    .join('')
    .replace(LINK_RE, (m, id, label) => label || BY_ID.get(id)?.zh || id)
    .replace(/\s+/g, '');
  return Math.max(1, Math.round(text.length / JA_CHARS_PER_MINUTE));
}

function jaSection(c) {
  const ja = JA[c.id];
  if (!ja) return '';
  return `<section class="section ja-sec" aria-labelledby="h-ja">
        <h2 id="h-ja" tabindex="-1">Bản tiếng Nhật</h2>
        <p class="ja-intro">Kể lại bằng tiếng Nhật, giọng như đang kể cho bạn bè nghe. Nội dung theo bản tiếng Việt ở trên.</p>
        <div class="ja-story" lang="ja">
          <h3>${esc(ja.t)}</h3>
          <p class="ja-meta">約${jaMinutes(ja)}分</p>
          ${ja.p.map((x) => (typeof x === 'string' ? `<p>${richJa(x)}</p>` : `<h4>${esc(x.h)}</h4>`)).join('')}
        </div>
      </section>`;
}

function renderDetail(id) {
  const c = BY_ID.get(id);
  const f = FACTIONS[c.faction];
  const i = CHARACTERS.indexOf(c);
  const prev = CHARACTERS[i - 1];
  const next = CHARACTERS[i + 1];
  const url = imageURL(c.id);
  const names = [`<span class="han han-inline">${esc(c.zh)}</span>`];
  if (c.sc && c.sc !== c.zh) names.push(esc(c.sc));
  if (c.en) names.push(esc(c.en));

  viewEls.detail.innerHTML = `
    <div class="topnav">
      <button type="button" class="back" data-act="back">${ICON_BACK}<span>${esc(backLabel())}</span></button>
      <span class="topnav-title" aria-hidden="true">${esc(c.name)}</span>
    </div>
    <article data-f="${c.faction}">
      <div class="detail-top">
        <div class="hero">${art(c)}</div>
        <div class="title-block">
          <h1>${esc(c.name)}</h1>
          <p class="names">${names.join(' · ')}</p>
          ${c.real ? `<p class="aka">Tên thật: ${esc(c.real)}</p>` : ''}
          ${c.aka ? `<p class="aka">${esc(c.aka)}</p>` : ''}
          <div class="pills">
            <span class="pill"><span class="dot"></span>${esc(f.name)} <span class="han-inline">${esc(f.zh)}</span></span>
            <span class="pill fate-${c.fate}">${esc(c.fateText)}</span>
            <span class="pill read-time">≈ ${readMinutes(c)} phút đọc</span>
            ${JA[c.id] ? `<button type="button" class="pill pill-btn" data-act="to-ja">${ICON_DOWN}Bản tiếng Nhật</button>` : ''}
          </div>
          <div class="img-actions">
            <button type="button" class="btn" data-act="img-add">${ICON_PHOTO}${url ? 'Đổi ảnh' : 'Thêm ảnh của bạn'}</button>
            <a class="btn ghost" data-img-search href="${esc(imageSearchURL(c))}" target="_blank" rel="noopener noreferrer">${ICON_SEARCH}Tìm ảnh</a>
            ${url ? '<button type="button" class="btn ghost danger" data-act="img-del">Bỏ ảnh</button>' : ''}
          </div>
          <p class="img-hint">${
            url
              ? 'Ảnh này chỉ nằm trên máy của bạn.'
              : 'Tranh gốc có bản quyền nên app không kèm theo. Muốn có ảnh: bấm Tìm ảnh, giữ ngón tay trên ảnh ưng ý rồi chọn Lưu vào Ảnh, sau đó quay lại bấm Thêm ảnh. Ảnh chỉ lưu trên máy này.'
          }</p>
        </div>
      </div>

      <p class="lead">${rich(c.lead)}</p>

      <section class="section" aria-labelledby="h-facts">
        <h2 id="h-facts">Thông tin</h2>
        <dl class="facts">${c.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${rich(v)}</dd></div>`).join('')}</dl>
      </section>

      <section class="section" aria-labelledby="h-life">
        <h2 id="h-life">Cuộc đời</h2>
        ${
          c.life.length >= 3
            ? `<details class="toc"><summary>Mục lục · ${c.life.length} chặng</summary><ol>${c.life
                .map(
                  (s, k) =>
                    `<li><button type="button" data-act="toc" data-step="${k}"><span class="toc-n">${k + 1}</span><span>${esc(
                      s.h,
                    )}</span></button></li>`,
                )
                .join('')}</ol></details>`
            : ''
        }
        <ol class="life">${c.life
          .map(
            (s) =>
              `<li class="step"><h3 tabindex="-1">${esc(s.h)}</h3>${s.y ? `<span class="when">${esc(s.y)}</span>` : ''}${s.p
                .map((p) => `<p>${rich(p)}</p>`)
                .join('')}</li>`,
          )
          .join('')}</ol>
      </section>

      ${
        c.rel.length
          ? `<section class="section" aria-labelledby="h-rel"><h2 id="h-rel">Quan hệ</h2><div class="rels">${c.rel
              .map(([rid, label]) => {
                const r = BY_ID.get(rid);
                return `<a class="rel" href="#${r.id}">${avatar(r)}<span class="rel-text"><b>${esc(r.name)}</b><span>${esc(
                  label,
                )}</span></span></a>`;
              })
              .join('')}</div></section>`
          : ''
      }

      ${
        c.film
          ? `<section class="section" aria-labelledby="h-film"><h2 id="h-film">Trên phim</h2><div class="film"><p>${rich(
              c.film,
            )}</p><p class="film-note">Loạt phim “Người trong giang hồ” chuyển thể rất tự do. Mọi phần khác trong trang này theo bản truyện.</p></div></section>`
          : ''
      }

      ${
        c.notes?.length
          ? `<section class="section" aria-labelledby="h-notes"><h2 id="h-notes">Ghi chú về nguồn</h2><ul class="notes">${c.notes
              .map((n) => `<li>${rich(n)}</li>`)
              .join('')}</ul></section>`
          : ''
      }

      ${jaSection(c)}

      <nav class="pager" aria-label="Nhân vật kế bên">${
        prev ? `<a class="prev" href="#${prev.id}"><small>‹ Trước</small><b>${esc(prev.name)}</b></a>` : ''
      }${next ? `<a class="next" href="#${next.id}"><small>Tiếp ›</small><b>${esc(next.name)}</b></a>` : ''}</nav>
    </article>`;
  onScroll();
}

// ---------- Sự kiện ----------

// Nhãn cho năm không do truyện kể (xem chú thích EVENTS trong the-gioi.js).
const YEAR_KIND = { issue: 'Năm phát hành', reader: 'Độc giả suy ra' };

function buildEvents() {
  viewEls.events.innerHTML = `
    <header class="page-head">
      <h1>Sự kiện</h1>
      <p>Các đời Long Đầu và những mốc lớn, xếp theo mạch truyện. Truyện ít khi ghi năm, nên mỗi năm dưới đây đều nói rõ nó từ đâu ra: không có nhãn là năm truyện kể (hoặc Wikipedia ghi thẳng); “năm phát hành” là năm chặng truyện ấy ra sạp; “độc giả suy ra” là năm người đọc tính ngược, truyện không ghi. Mốc chấm rỗng là chuyện ngoài đời.</p>
    </header>
    <section class="section" aria-labelledby="h-lineage">
      <h2 id="h-lineage">Các đời Long Đầu</h2>
      <div class="lineages">${['hh', 'da']
        .map(
          (f) => `<div class="lineage" data-f="${f}"><h3>${esc(FACTIONS[f].name)} <span class="han">${esc(
            FACTIONS[f].zh,
          )}</span></h3><ol>${LINEAGE[f].map(([who, note]) => `<li><b>${rich(who)}</b><span>${esc(note)}</span></li>`).join('')}</ol></div>`,
        )
        .join('')}</div>
    </section>
    <section class="section" aria-labelledby="h-timeline">
      <h2 id="h-timeline">Dòng thời gian</h2>
      <ol class="timeline">${EVENTS.map((e) => {
        const tag = e.pub ? 'Ngoài đời' : YEAR_KIND[e.yk] || '';
        const when = e.y || tag ? `<div class="ev-when">${esc(e.y)}${tag ? `<span class="ev-tag">${tag}</span>` : ''}</div>` : '';
        const arc = e.arc ? `<div class="ev-arc">${esc(e.arc)}</div>` : '';
        return `<li class="ev${e.pub ? ' pub' : ''}">${when}<h3>${esc(e.t)}</h3>${arc}<p>${rich(e.p)}</p></li>`;
      }).join('')}</ol>
    </section>`;
}

// ---------- Giới thiệu ----------

function buildAbout() {
  viewEls.about.innerHTML = `
    <header class="page-head">
      <h1>Giới thiệu</h1>
      <p>Về bộ truyện, cách đọc các tiểu sử, hình ảnh và nguồn tư liệu.</p>
    </header>

    <section class="section" aria-labelledby="h-comic">
      <h2 id="h-comic">Bộ truyện</h2>
      <dl class="facts">
        <div><dt>Tên</dt><dd>${esc(COMIC.title)} <span class="han-inline">${esc(COMIC.zh)}</span> — tiếng Anh “${esc(COMIC.en)}”</dd></div>
        <div><dt>Tác giả</dt><dd>${esc(COMIC.author)}</dd></div>
        <div><dt>Họa sĩ</dt><dd>${esc(COMIC.artist)}</dd></div>
        <div><dt>Phát hành</dt><dd>${esc(COMIC.run)} · ${esc(COMIC.issues)}</dd></div>
        <div><dt>Phát hành cuối</dt><dd>${esc(COMIC.lastPublisher)}</dd></div>
      </dl>
      <div class="prose">
        <p>Cổ Hoặc Tử kể chuyện Trần Hạo Nam và anh em trong Hồng Hưng: từ những cậu thiếu niên theo B ca ở Causeway Bay tới những ông trùm già đi cùng thời đại. Đây là một trong những bộ truyện giang hồ ăn khách nhất Hồng Kông, và là gốc của loạt phim “Người trong giang hồ”.</p>
        <p>Theo báo chí khi truyện kết thúc, Ngưu Lão khép truyện vì giới trẻ bây giờ thấy chuyện suốt ngày khoe “mình theo đại ca nào” đã quá lỗi thời.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="h-read">
      <h2 id="h-read">Đọc cho đúng</h2>
      <div class="prose">
        <p>Truyện kéo dài 28 năm với hơn hai nghìn kỳ, nên nhiều chi tiết được các nguồn kể khác nhau. Ở mỗi nhân vật, mục “Ghi chú về nguồn” nói rõ chỗ nào còn vênh.</p>
        <p>Truyện gần như không ghi năm. Các mốc như 7/1/2008 hay 9/8/2009 do độc giả suy ra từ mạch truyện.</p>
        <p>Phim “Người trong giang hồ” (1996–2000) của đạo diễn Lưu Vĩ Cường (劉偉強) chỉ mượn nhân vật và đổi rất nhiều: Đông Anh thành Đông Tinh, Sơn Kê thành người anh em trung thành, Hạo Nam thành người hùng. App theo bản truyện; chuyện của phim được tách riêng trong mục “Trên phim”.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="h-img">
      <h2 id="h-img">Về hình ảnh</h2>
      <div class="prose">
        <p>Tranh gốc thuộc bản quyền của tác giả và nhà xuất bản nên app không kèm theo. Mỗi nhân vật có một tấm áp phích chữ riêng: màu của bang, một chữ Hán lấy từ tên, và tên Hán. Người đã chết có màu nhạt đi.</p>
        <p>Bạn có thể tự thêm ảnh cho từng nhân vật ở trang tiểu sử. Ảnh được thu nhỏ và chỉ lưu trên máy này, không gửi đi đâu.</p>
        <p>Nút Tìm ảnh mở Google Hình ảnh trong trình duyệt với tên Hán của nhân vật, để bạn tự chọn và lưu ảnh vào máy. App không tự tải ảnh nào từ bên ngoài.</p>
      </div>
      <p class="img-stat" id="img-stat"></p>
      <button type="button" class="btn danger" data-act="img-clear" hidden>Xóa mọi ảnh đã thêm</button>
    </section>

    <section class="section" aria-labelledby="h-gloss">
      <h2 id="h-gloss">Từ lóng giang hồ</h2>
      <dl class="gloss">${GLOSSARY.map(
        ([t, zh, m]) => `<div><dt>${esc(t)}<span class="han-inline">${esc(zh)}</span></dt><dd>${esc(m)}</dd></div>`,
      ).join('')}</dl>
    </section>

    <section class="section" aria-labelledby="h-src">
      <h2 id="h-src">Nguồn</h2>
      <div class="prose"><p>Tiểu sử được tổng hợp và viết lại bằng tiếng Việt từ các nguồn dưới đây, ưu tiên bản truyện. Khi các nguồn vênh nhau, trang nhân vật ghi rõ.</p></div>
      <ul class="sources">${SOURCES.map(
        ([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a></li>`,
      ).join('')}</ul>
    </section>

    <p class="foot">Cổ Hoặc Tử ${esc(APP_VERSION)} · Font Oswald và Noto Serif TC (giấy phép SIL Open Font License)${
      IS_PWA ? ' · Chạy ngoại tuyến, không kết nối đi đâu.' : ''
    }</p>`;
}

function updateAboutImages() {
  const n = imageCount();
  const stat = viewEls.about.querySelector('#img-stat');
  const btn = viewEls.about.querySelector('[data-act="img-clear"]');
  if (!stat) return;
  stat.textContent = n
    ? `Bạn đã thêm ảnh cho ${n} nhân vật${imagePersistent() ? '.' : ' (trang này không lưu lâu dài được — ảnh sẽ mất khi đóng).'}`
    : 'Bạn chưa thêm ảnh nào.';
  btn.hidden = !n;
  btn.textContent = 'Xóa mọi ảnh đã thêm';
  delete btn.dataset.armed;
}

// ---------- Điều hướng ----------

const built = { events: false, about: false };
const scrollMem = new Map();
const navStack = [];
let current = null; // { view, id, key }

function parseRoute() {
  let h = '';
  try {
    h = decodeURIComponent(location.hash.slice(1));
  } catch {
    h = '';
  }
  if (h === ROUTES.events) return { view: 'events', key: 'events' };
  if (h === ROUTES.about) return { view: 'about', key: 'about' };
  if (BY_ID.has(h)) return { view: 'detail', id: h, key: 'detail:' + h };
  return { view: 'list', key: 'list' };
}

function go(hash) {
  if (location.hash.slice(1) === hash) return;
  location.hash = hash;
}

function onRoute() {
  const r = parseRoute();
  const hash = location.hash;
  let back = false;
  if (navStack.length >= 2 && navStack[navStack.length - 2] === hash) {
    navStack.pop();
    back = true;
  } else if (navStack[navStack.length - 1] !== hash) {
    navStack.push(hash);
  }
  if (current) scrollMem.set(current.key, window.scrollY);
  show(r);
  current = r;
  const y = r.view !== 'detail' || back ? scrollMem.get(r.key) || 0 : 0;
  window.scrollTo(0, y);
}

function show(r) {
  for (const [name, el] of Object.entries(viewEls)) el.hidden = name !== r.view;
  if (r.view === 'list') {
    if (!listBuilt) buildList();
    else if (listDirty) renderResults();
    document.title = 'Cổ Hoặc Tử — Nhân vật';
  } else if (r.view === 'detail') {
    renderDetail(r.id);
    document.title = `${BY_ID.get(r.id).name} — Cổ Hoặc Tử`;
  } else if (r.view === 'events') {
    if (!built.events) buildEvents();
    built.events = true;
    document.title = 'Sự kiện — Cổ Hoặc Tử';
  } else {
    if (!built.about) buildAbout();
    built.about = true;
    updateAboutImages();
    document.title = 'Giới thiệu — Cổ Hoặc Tử';
  }
  const tab = r.view === 'detail' ? 'list' : r.view;
  document.querySelectorAll('.tab[data-tab]').forEach((b) => {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
}

// Nhãn nút quay lại: tên màn hình trước đó, như trên iPhone.
function backLabel() {
  if (navStack.length < 2) return 'Nhân vật';
  let h = '';
  try {
    h = decodeURIComponent(navStack[navStack.length - 2].slice(1));
  } catch {
    h = '';
  }
  if (h === ROUTES.events) return 'Sự kiện';
  if (h === ROUTES.about) return 'Giới thiệu';
  if (BY_ID.has(h)) return BY_ID.get(h).name;
  return 'Nhân vật';
}

function goBack() {
  if (navStack.length >= 2) history.back();
  else go(ROUTES.list);
}

let scrollTick = false;
function onScroll() {
  if (scrollTick) return;
  scrollTick = true;
  requestAnimationFrame(() => {
    scrollTick = false;
    const nav = viewEls.detail.querySelector('.topnav');
    if (nav && !viewEls.detail.hidden) nav.classList.toggle('scrolled', window.scrollY > 280);
  });
}

// ---------- Ảnh ----------

let askedPersist = false;
function persistOnce() {
  if (askedPersist || !IS_PWA) return;
  askedPersist = true;
  navigator.storage?.persist?.().catch(() => {});
}

function refreshAfterImageChange() {
  listDirty = true;
  if (current?.view === 'detail') {
    const y = window.scrollY;
    renderDetail(current.id);
    window.scrollTo(0, y);
  }
}

// Cuộn tới một phần trong trang bằng JS (dấu # trên địa chỉ đã dành cho điều hướng giữa các trang),
// rồi đưa con trỏ bàn phím tới tiêu đề của phần ấy.
function jumpTo(el, heading) {
  if (!el) return;
  el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  el.querySelector(heading)?.focus({ preventScroll: true });
}

async function onAction(act, btn) {
  if (act === 'back') return goBack();
  if (act === 'toc') return jumpTo(viewEls.detail.querySelectorAll('.life > .step')[Number(btn.dataset.step)], 'h3');
  if (act === 'to-ja') return jumpTo(viewEls.detail.querySelector('.ja-sec'), 'h2');
  if (act === 'img-add' && current?.view === 'detail') {
    fileInput.dataset.for = current.id;
    fileInput.click();
    return;
  }
  if (act === 'img-del' && current?.view === 'detail') {
    try {
      await removeImage(current.id);
      refreshAfterImageChange();
      toast('Đã bỏ ảnh');
    } catch (e) {
      console.warn(e);
      toast('Không xóa được ảnh');
    }
    return;
  }
  if (act === 'img-clear') {
    // Bấm hai lần để chắc chắn (hộp thoại xác nhận có thể bị chặn ở một số nơi).
    if (!btn.dataset.armed) {
      btn.dataset.armed = '1';
      btn.textContent = 'Bấm lần nữa để xóa hết';
      setTimeout(() => {
        if (btn.isConnected && btn.dataset.armed) {
          delete btn.dataset.armed;
          btn.textContent = 'Xóa mọi ảnh đã thêm';
        }
      }, 4000);
      return;
    }
    try {
      await clearImages();
      listDirty = true;
      updateAboutImages();
      toast('Đã xóa mọi ảnh');
    } catch (e) {
      console.warn(e);
      toast('Không xóa được ảnh');
    }
  }
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  const id = fileInput.dataset.for;
  fileInput.value = '';
  if (!file || !BY_ID.has(id)) return;
  try {
    await saveImage(id, file);
    persistOnce();
    refreshAfterImageChange();
    toast(imagePersistent() ? 'Đã lưu ảnh trên máy này' : 'Đã thêm ảnh — trang này không lưu lâu dài được', {
      duration: imagePersistent() ? 3200 : 6000,
    });
  } catch (e) {
    console.warn(e);
    toast('Không đọc được ảnh này');
  }
});

// ---------- Service worker (chỉ bản cài như app) ----------

function registerSW() {
  if (!IS_PWA || !('serviceWorker' in navigator)) return;
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!secure) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker
    .register(new URL('sw.js', document.baseURI).href)
    .then((reg) => {
      if (!reg) return;
      const offer = (w) =>
        toast('Đã có phiên bản mới', { action: 'Cập nhật', onAction: () => w.postMessage('skipWaiting'), duration: 12000 });
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
        });
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) reg.update().catch(() => {});
      });
    })
    .catch((e) => console.warn('SW', e));
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
}

// ---------- Khởi động ----------

async function start() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  await initImages();

  document.querySelectorAll('.tab[data-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      const target = b.dataset.tab;
      if (current?.view === target) {
        window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
        return;
      }
      go(ROUTES[target]);
    }),
  );
  document.getElementById('app').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b) onAction(b.dataset.act, b);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && current?.view === 'detail') goBack();
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('hashchange', onRoute);
  onRoute();
  registerSW();
}

start();
