// Ba bài trắc nghiệm ngắn: phân biệt thẻ dễ lẫn, bẫy âm đọc, bẫy Hán Việt. Trả lời xong là thấy ngay vì sao.
import * as audio from '../audio.js';
import { CARDS, CONFUSABLES, card, isPattern, mainVi } from '../cards.js';
import { READINGS } from '../data/am-doc.js';
import { dayOf } from '../days.js';
import { sentence, speak, spoken } from '../face.js';
import { TRAPS } from '../han.js';
import { logOf, renewed, shuffle } from '../session.js';
import { save, state } from '../store.js';
import { plain, rubyRuns } from '../text.js';
import { h, icon, jp, mixed, ruby } from '../ui.js';
import { openCard } from './card.js';
import { explain } from './han.js';

// ---------- Phân biệt ----------

function diffQuestions(st, arg) {
  const open = CONFUSABLES.map((g, i) => ({ g, i })).filter(({ g }) => g.ids.every((n) => st.cards[n] && !renewed(st, n)));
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

/** Mọi câu của một thẻ: [mã giọng đọc, câu Nhật, câu Việt]. */
const textsOf = (c) => [
  [`s${c.n}`, isPattern(c.n) ? c.sj.map((x) => x[1]).join('') : c.ex[0], mainVi(c.n)],
  ...(c.alt || []).map(([ja, vi], i) => [`a${c.n}_${i}`, ja, vi]),
  ...(c.col || []).map(([ja, vi], i) => [`c${c.n}_${i}`, ja, vi]),
];

/** Mỗi chữ kèm một câu trong app có chữ đó. */
function readingBank() {
  const out = new Map();
  for (const c of CARDS) {
    for (const [w, r, why] of c.notes || []) {
      if (out.has(w)) continue;
      const hit = textsOf(c).find(([, ja]) => plain(ja).includes(w));
      out.set(w, { w, r, why, n: c.n, clip: hit?.[0], jp: hit?.[1], vi: hit?.[2] });
    }
  }
  return [...out.values()];
}

/** Chữ vừa sai hỏi trước, rồi chữ chưa gặp, chữ đã chắc để sau cùng. */
const byNeed = (st, list, key) => {
  const score = (x) => {
    const r = st.reads[key(x)];
    return !r ? 1 : r[0] >= 2 ? 3 : r[0] === 0 ? 0 : 2;
  };
  return shuffle(list).sort((a, b) => score(a) - score(b));
};
const readKey = (q) => q.w;
const readQuestions = (st) => byNeed(st, readingBank(), readKey).slice(0, 10);

/** Câu có tô chữ đang hỏi. */
const marked = (ja, w) => {
  const text = ja ? plain(ja) : w;
  const at = text.indexOf(w);
  return h('p', { lang: 'ja', class: 'jp read-line' }, text.slice(0, at), h('mark', null, w), text.slice(at + w.length));
};

function drawRead(q) {
  const [good, trap] = READINGS[q.w];
  return {
    cap: 'Bẫy âm đọc',
    ask: 'Chữ được tô đọc là gì?',
    body: h('div', null, marked(q.jp, q.w), q.vi ? h('p', { class: 'vi' }, mixed(q.vi.replace(/\*/g, ''))) : null),
    options: shuffle([
      { el: h('span', { lang: 'ja', class: 'jp' }, good), ok: true },
      { el: h('span', { lang: 'ja', class: 'jp' }, trap), ok: false },
    ]),
    after: () => {
      if (!q.clip) return h('p', { class: 'memo' }, mixed(q.why));
      const line = h('span', { lang: 'ja', class: 'jp line' }, ruby(q.jp));
      const run = () => speak(q.clip, null, q.jp);
      run();
      return [h('p', { class: 'memo' }, h('b', { lang: 'ja', class: 'jp' }, `${q.w} ${good}`), ': ', mixed(q.why)), spoken(line, run)];
    },
  };
}

// ---------- Bẫy Hán Việt ----------

const trapKey = (q) => `hv:${q.w}`;
/** Sáu từ lệch nghĩa trộn với bốn từ hiểu thẳng được, để phải nghĩ thật chứ không đoán một chiều. */
function trapQuestions(st) {
  const texts = CARDS.flatMap(textsOf);
  const pick = (rel, count) => byNeed(st, TRAPS.filter((x) => x.rel === rel), trapKey).slice(0, count);
  return shuffle([...pick('!', 6), ...pick('=', 4)]).map((x) => {
    const [clip, ja, vi] = texts.find(([, t]) => rubyRuns(t).some((r) => r.r && r.t.includes(x.w)));
    return { ...x, clip, jp: ja, vi };
  });
}

function drawTrap(q) {
  return {
    cap: 'Bẫy Hán Việt',
    ask: ['Nghĩa có giống ', h('b', null, `"${q.am}"`), ' của tiếng Việt không?'],
    body: h('div', null, marked(q.jp, q.w), h('p', { class: 'trap-word' }, h('span', { lang: 'ja', class: 'jp' }, `${q.w} ${q.rd}`), ' ', h('b', { class: 'am' }, q.am))),
    options: [
      { el: 'Giống', ok: q.rel === '=' },
      { el: 'Lệch', ok: q.rel === '!' },
    ],
    after: () => {
      const line = h('span', { lang: 'ja', class: 'jp line' }, ruby(q.jp.replace(/\*/g, '')));
      const run = () => speak(q.clip, null, q.jp);
      run();
      return [explain(q), spoken(line, run, h('p', { class: 'vi' }, mixed(q.vi.replace(/\*/g, ''))))];
    },
  };
}

// ---------- Chạy ----------

/** key: chỗ ghi điểm của từng chữ trong st.reads; bài Phân biệt chấm theo nhóm nên không có. */
const QUIZZES = {
  'phan-biet': { list: diffQuestions, draw: drawDiff, end: 'Nhóm nào còn lẫn sẽ gặp lại sớm hơn.' },
  'am-doc': { list: readQuestions, draw: drawRead, key: readKey, end: 'Chữ nào sai sẽ được hỏi lại ở ván sau.' },
  'han-viet': { list: trapQuestions, draw: drawTrap, key: trapKey, end: 'Từ nào sai sẽ được hỏi lại ở ván sau.' },
};

function render(root, { name, arg, go }) {
  const st = state();
  const day = dayOf();
  const quiz = QUIZZES[name];
  const list = quiz.list(st, arg);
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
    const d = quiz.draw(q);
    const opts = h('div', { class: `options${quiz.key ? ' two' : ''}` }, d.options.map((o) => h('button', { type: 'button', class: 'opt', onclick: (e) => choose(o, e.currentTarget) }, o.el)));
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
      if (quiz.key) {
        const at = quiz.key(q);
        const r = st.reads[at] || [0, 0];
        st.reads[at] = ok ? [r[0] + 1, r[1]] : [0, r[1] + 1];
      } else {
        const t = (tally[q.i] ||= [0, 0]);
        t[0] += ok ? 1 : 0;
        t[1]++;
      }
      save();
      const extra = h('div', { class: 'after' }, h('p', { class: `verdict ${ok ? 'good' : 'bad'}`, role: 'status' }, ok ? 'Đúng rồi.' : 'Chưa đúng.'), d.after());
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
        h('div', { class: 'k-verdict' }, h('div', { class: 'hanko big down', 'aria-hidden': 'true' }, h('span', null, all ? '合格' : '検済')), h('div', null, h('h1', null, `Đúng ${right} trên ${list.length}`), h('p', { class: 'lead' }, all ? 'Không sai câu nào.' : quiz.end))),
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
