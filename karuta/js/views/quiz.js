// Hai bài trắc nghiệm ngắn: phân biệt thẻ dễ lẫn và bẫy âm đọc. Trả lời xong là thấy ngay vì sao.
import * as audio from '../audio.js';
import { CARDS, CONFUSABLES, card, isPattern, mainVi } from '../cards.js';
import { READINGS } from '../data/am-doc.js';
import { dayOf } from '../days.js';
import { sentence, speak, speaker } from '../face.js';
import { logOf, shuffle } from '../session.js';
import { save, state } from '../store.js';
import { plain } from '../text.js';
import { h, icon, jp, mixed, ruby } from '../ui.js';
import { openCard } from './card.js';

// ---------- Phân biệt ----------

function diffQuestions(st, arg) {
  const open = CONFUSABLES.map((g, i) => ({ g, i })).filter(({ g }) => g.ids.every((n) => st.cards[n]));
  const groups = arg ? open.filter((x) => String(x.i) === arg) : shuffle(open).sort((a, b) => (st.games.groups[a.i] ?? -1) - (st.games.groups[b.i] ?? -1)).slice(0, 3);
  return groups.flatMap(({ g, i }) => {
    const ids = shuffle(g.ids).slice(0, 3);
    return shuffle([
      ...ids.map((n) => ({ kind: 'cau', g, i, n })),
      ...shuffle(ids).slice(0, 1).map((n) => ({ kind: 'nghia', g, i, n })),
    ]);
  });
}

function drawDiff(q) {
  const { g, n } = q;
  return {
    cap: `Dễ lẫn: ${plain(g.title).toLowerCase()}`,
    ask: q.kind === 'cau' ? 'Ý này nói bằng thẻ nào?' : 'Mô tả này là của thẻ nào?',
    body: h('p', { class: 'big-vi' }, q.kind === 'cau' ? mixed(mainVi(n).replace(/\*/g, '')) : mixed(g.diff[n])),
    options: shuffle(g.ids).map((id) => ({ el: jp(card(id).jp), ok: id === n, id })),
    after: () => {
      const sen = sentence(n);
      sen.play();
      return [
        q.kind === 'cau' ? sen.el : null,
        h('dl', { class: 'diff' }, g.ids.map((id) => h('div', { class: id === n ? 'me' : '' }, h('dt', null, h('button', { type: 'button', class: 'link', onclick: () => openCard(id) }, jp(card(id).jp))), h('dd', null, mixed(g.diff[id]))))),
      ];
    },
  };
}

// ---------- Âm đọc ----------

/** Mỗi chữ kèm một câu trong PDF có chữ đó. */
function readingBank() {
  const out = new Map();
  for (const c of CARDS) {
    for (const [w, r, why] of c.notes || []) {
      if (out.has(w)) continue;
      const texts = [
        [`s${c.n}`, isPattern(c.n) ? c.sj.map((x) => x[1]).join('') : c.ex[0], mainVi(c.n)],
        ...(c.alt || []).map(([ja, vi], i) => [`a${c.n}_${i}`, ja, vi]),
        ...(c.col || []).map(([ja, vi], i) => [`c${c.n}_${i}`, ja, vi]),
      ];
      const hit = texts.find(([, ja]) => plain(ja).includes(w));
      out.set(w, { w, r, why, n: c.n, clip: hit?.[0], jp: hit?.[1], vi: hit?.[2] });
    }
  }
  return [...out.values()];
}

function readQuestions(st) {
  const score = (w) => {
    const r = st.reads[w];
    return !r ? 1 : r[0] >= 2 ? 3 : r[0] === 0 ? 0 : 2;
  };
  return shuffle(readingBank())
    .sort((a, b) => score(a.w) - score(b.w))
    .slice(0, 10);
}

function drawRead(q) {
  const [good, trap] = READINGS[q.w];
  const text = q.jp ? plain(q.jp) : q.w;
  const at = text.indexOf(q.w);
  return {
    cap: 'Bẫy âm đọc',
    ask: 'Chữ được tô đọc là gì?',
    body: h('div', null, h('p', { lang: 'ja', class: 'jp read-line' }, text.slice(0, at), h('mark', null, q.w), text.slice(at + q.w.length)), q.vi ? h('p', { class: 'vi' }, mixed(q.vi.replace(/\*/g, ''))) : null),
    options: shuffle([
      { el: h('span', { lang: 'ja', class: 'jp' }, good), ok: true },
      { el: h('span', { lang: 'ja', class: 'jp' }, trap), ok: false },
    ]),
    after: () => {
      if (!q.clip) return h('p', { class: 'memo' }, mixed(q.why));
      const line = h('span', { lang: 'ja', class: 'jp line tap' }, ruby(q.jp));
      const run = () => speak(q.clip, null, q.jp);
      line.addEventListener('click', run);
      run();
      return [h('p', { class: 'memo' }, h('b', { lang: 'ja', class: 'jp' }, `${q.w} ${good}`), ': ', mixed(q.why)), h('div', { class: 'head' }, line, speaker(run))];
    },
  };
}

// ---------- Chạy ----------

function render(root, { name, arg, go }) {
  const st = state();
  const day = dayOf();
  const reads = name === 'am-doc';
  const list = reads ? readQuestions(st) : diffQuestions(st, arg);
  if (!list.length) {
    go('choi', { replace: true });
    return null;
  }
  let i = 0;
  let right = 0;
  const tally = {};
  let keys = {};
  const bar = h('i');
  const body = h('div', { class: 'run-body' });
  const dock = h('footer', { class: 'dock' });
  root.append(h('div', { class: 'run plain' }, h('header', { class: 'run-top' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Thoát', onclick: () => go('choi', { replace: true }) }, icon('close')), h('div', { class: 'run-bar' }, bar)), h('div', { class: 'run-sheet' }, body, dock)));

  function step() {
    audio.stop();
    bar.style.width = `${(i / list.length) * 100}%`;
    if (i >= list.length) return end();
    const q = list[i];
    const d = reads ? drawRead(q) : drawDiff(q);
    const opts = h('div', { class: `options${reads ? ' two' : ''}` }, d.options.map((o) => h('button', { type: 'button', class: 'opt', onclick: (e) => choose(o, e.currentTarget) }, o.el)));
    body.replaceChildren(h('p', { class: 'cap' }, d.cap), d.body, h('p', { class: 'ask' }, d.ask), opts);
    body.scrollTop = 0;
    dock.replaceChildren();
    keys = Object.fromEntries(d.options.map((_, k) => [String(k + 1), () => opts.children[k].click()]));
    function choose(o, el) {
      const ok = o.ok;
      if (ok) right++;
      audio.sfx(ok ? 'good' : 'bad');
      [...opts.children].forEach((b, k) => {
        b.disabled = true;
        b.classList.add(d.options[k].ok ? 'yes' : 'off');
      });
      if (!ok) el.classList.add('no');
      if (reads) {
        const r = st.reads[q.w] || [0, 0];
        st.reads[q.w] = ok ? [r[0] + 1, r[1]] : [0, r[1] + 1];
      } else {
        const t = (tally[q.i] ||= [0, 0]);
        t[0] += ok ? 1 : 0;
        t[1]++;
      }
      save();
      const extra = h('div', { class: 'after' }, d.after());
      body.append(extra);
      extra.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const next = () => ((i += 1), step());
      dock.replaceChildren(h('button', { type: 'button', class: 'btn main', onclick: next }, 'Tiếp'));
      keys = { Enter: next };
    }
    return undefined;
  }

  function end() {
    for (const [k, [a, b]] of Object.entries(tally)) st.games.groups[k] = Math.round((a / b) * 100);
    logOf(st, day).play++;
    save();
    const all = right === list.length;
    audio.sfx(all ? 'win' : 'stamp');
    root.replaceChildren(
      h(
        'div',
        { class: 'page k-end' },
        h('div', { class: 'k-verdict' }, h('div', { class: 'hanko big down', 'aria-hidden': 'true' }, h('span', null, all ? '合格' : '検済')), h('div', null, h('h1', null, `Đúng ${right} trên ${list.length}`), h('p', { class: 'lead' }, all ? 'Không sai câu nào.' : reads ? 'Chữ nào sai sẽ được hỏi lại ở ván sau.' : 'Nhóm nào còn lẫn sẽ gặp lại sớm hơn.'))),
        h('div', { class: 'dock' }, h('div', { class: 'pair' }, h('button', { type: 'button', class: 'btn', onclick: () => go('choi') }, 'Xong'), h('button', { type: 'button', class: 'btn main', onclick: () => go(name) }, 'Ván nữa'))),
      ),
    );
  }

  const onKey = (e) => {
    if (e.key === 'Escape') return go('choi', { replace: true });
    const k = e.key === ' ' ? 'Enter' : e.key;
    if (k === 'Enter' && e.target.closest?.('button')) return undefined;
    if (keys[k]) {
      e.preventDefault();
      keys[k]();
    }
    return undefined;
  };
  document.addEventListener('keydown', onKey);
  step();
  return () => document.removeEventListener('keydown', onKey);
}
export default { render };
