// Màn hình học: chạy từng bước của một lượt, từ xem mặt thẻ mới tới tờ nhật báo cuối lượt.
import * as audio from '../audio.js';
import { CARDS, SETS, SITUATIONS, card, comboOf, extras, imgOf, isPattern, isStory, sceneOf, shortVi } from '../cards.js';
import { dayOf } from '../days.js';
import { easier, extraRow, extrasTitle, formerly, from, headword, kindName, look, memo, notes, oneExtra, picture, sentence, setSound, setTag, sky, speak, speaker, spoken, toneOf, viLine } from '../face.js';
import { keepAwake } from '../platform.js';
import { answer, compose, composePractice, composeTranslate, mend, met, preview, renewed, rivals, shuffle } from '../session.js';
import { dropPractice } from '../state.js';
import { flush, replace, save, state } from '../store.js';
import { chunks, h, icon, jp, mixed, ruby, toast, wait } from '../ui.js';
import { amLine } from '../han.js';
import { pieces, sentenceWords } from './han.js';
import { report } from './report.js';

const hourNow = () => new Date().getHours();

/** Âm Hán Việt của mặt thẻ, làm chỗ bám để đoán nghĩa hoặc nhớ lại. Thẻ chỉ có kana thì không có. */
const amHint = (n) => (amLine(n) ? h('p', { class: 'hint-line' }, 'Hán Việt: ', h('b', { class: 'am' }, amLine(n))) : null);

/** Phiên học theo đường dẫn: #hoc (lượt trong ngày), #hoc/review, #hoc/more, #luyen/1-2-3, #ghep-cau, #tinh-huong */
function open(name, arg) {
  const st = state();
  const day = dayOf();
  const cur = st.session;
  if (name === 'hoc') {
    if (cur && cur.day === day && !cur.done && cur.kind !== 'practice' && (!arg || arg === cur.kind)) {
      if (mend(st, hourNow())) save();
      if (!cur.done) return; // học tiếp
    }
    const [kind = 'ride', nw] = arg.split('-');
    st.session = compose(st, day, { kind: kind || 'ride', hour: hourNow(), nw: nw ? Number(nw) : null });
    save();
    return;
  }
  // Luyện thêm: cất lượt đang dở sang một bên, xong thì trả lại
  if (cur && !cur.done && cur.kind !== 'practice') st.aside = cur;
  if (name === 'luyen') {
    st.session = composePractice(st, day, arg.split('-').map(Number).filter((n) => card(n)));
  } else if (name === 'dich') {
    st.session = composeTranslate(st, day);
  } else {
    const ids = name === 'ghep-cau' ? SETS.map((x) => `b${x.n}`) : SITUATIONS.map((_, i) => `t${i + 1}`);
    const pick = arg ? ids.filter((id) => id === arg) : shuffle(ids.filter((id) => ready(st, id))).slice(0, 5);
    st.session = { day, kind: 'practice', q: pick.map((id) => ({ k: id[0] === 'b' ? 'combo' : 'scene', id })), i: 0, nw: {}, ok: 0, rv: 0, ms: 0, bad: [] };
  }
  save();
}
const ready = (st, id) => (id[0] === 'b' ? comboOf(id).cards : sceneOf(id).cards).every((n) => st.cards[n] && !renewed(st, n));

function render(root, { name, arg, go }) {
  open(name, arg || '');
  const st0 = state();
  if (!st0.session.q.length) {
    go('hom-nay', { replace: true });
    return null;
  }

  // ---------- Khung ----------
  const bar = h('i');
  const undoBtn = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Quay lại bước vừa rồi', disabled: true, onclick: undo }, icon('back'));
  const soundBtn = h('button', { type: 'button', class: 'icon-btn', onclick: toggleSound });
  const art = h('div', { class: 'run-art' });
  const body = h('div', { class: 'run-body' });
  const dock = h('footer', { class: 'dock' });
  const box = h(
    'div',
    { class: 'run' },
    h('header', { class: 'run-top' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Nghỉ, để lát học tiếp', onclick: quit }, icon('close')), h('div', { class: 'run-bar', role: 'progressbar', 'aria-label': 'Tiến độ lượt này' }, bar), undoBtn, soundBtn),
    art,
    h('div', { class: 'run-sheet' }, body, dock),
  );
  root.append(box);

  let shownAt = 0;
  let keys = {};
  let before = null; // trạng thái trước bước vừa chấm, để quay lại khi lỡ tay
  let alive = true;
  let token = 0; // đổi mỗi bước: việc hẹn giờ của bước cũ tự bỏ

  const queue = () => state().session;
  audio.preload([...new Set(queue().q.slice(queue().i, queue().i + 40).flatMap((x) => (x.n ? [`h${x.n}`] : x.set ? x.set.map((n) => `h${n}`) : [])))]);
  keepAwake(true);
  paintSound();
  addEventListener('karuta-sound', paintSound);

  function paintSound() {
    const on = state().set.sound;
    soundBtn.replaceChildren(icon(on ? 'sound' : 'mute'));
    soundBtn.setAttribute('aria-label', on ? 'Tắt giọng đọc' : 'Bật giọng đọc');
  }
  function toggleSound() {
    const on = !state().set.sound;
    setSound(on);
    toast(on ? 'Đã bật giọng đọc' : 'Đã tắt giọng đọc, chữ sẽ hiện thay');
  }
  function quit() {
    const s = queue();
    if (!s.done && s.i > 0 && s.kind !== 'practice') toast('Đã giữ chỗ. Bấm Đi tiếp để học tiếp.');
    go(name === 'hoc' ? 'hom-nay' : 'choi', { replace: true });
  }
  function undo() {
    if (!before) return;
    replace(before);
    before = null;
    step();
  }

  const setKeys = (map) => (keys = map);
  function onKey(e) {
    if (e.target.closest?.('input,textarea') || e.metaKey || e.ctrlKey || e.altKey || document.documentElement.classList.contains('has-sheet')) return;
    const k = e.key === ' ' ? 'Enter' : e.key;
    if (k === 'Enter' && e.target.closest?.('button,[role=button]') && document.activeElement !== document.body) return;
    if (keys[k]) {
      e.preventDefault();
      keys[k]();
    } else if (k === 'Escape') quit();
  }
  document.addEventListener('keydown', onKey);

  // ---------- Dựng một bước ----------

  /** Đặt hình trên cùng. n = null: chỉ có nền màu. */
  function setArt(kids, vars, tone, cls = '') {
    art.replaceChildren(...[kids].flat().filter(Boolean));
    art.className = `run-art ${cls}`;
    for (const k of ['--sky', '--side']) box.style.setProperty(k, vars[k] || 'var(--ground)');
    box.dataset.tone = tone;
  }
  /** asking: hình không có chữ của đáp án, tới reveal() mới đổi sang hình gốc. */
  const cardArt = (n, { small = false, asking = false } = {}) => {
    const v = sky(n);
    setArt(picture(n, { cls: 'pic', asking }), v, toneOf(v['--sky']), small ? 'small' : '');
  };
  const reveal = () => art.querySelectorAll('img[src*="che-"]').forEach((el) => (el.src = el.getAttribute('src').replace('che-', '')));
  const shrink = () => art.classList.add('small');

  const put = (...nodes) => {
    body.replaceChildren(...nodes.flat(5).filter(Boolean));
    body.scrollTop = 0;
  };
  const foot = (...nodes) => dock.replaceChildren(...nodes.flat(3).filter(Boolean));
  const btn = (text, fn, cls = 'main', extra = {}) => h('button', { type: 'button', class: `btn ${cls}`, onclick: fn, ...extra }, text);

  function done(res = {}) {
    before = structuredClone(state());
    answer(state(), { ...res, ms: Date.now() - shownAt, hour: hourNow() });
    save();
    step();
  }

  function step() {
    if (!alive) return;
    token++;
    audio.stop();
    const s = queue();
    bar.style.width = `${(s.i / s.q.length) * 100}%`;
    bar.parentElement.setAttribute('aria-valuenow', String(Math.round((s.i / s.q.length) * 100)));
    undoBtn.disabled = !before;
    setKeys({});
    if (s.done || s.i >= s.q.length) {
      flush();
      keepAwake(false);
      document.removeEventListener('keydown', onKey);
      report(root, { go, name });
      return;
    }
    box.dataset.step = s.q[s.i].k;
    shownAt = Date.now();
    STEPS[s.q[s.i].k](s.q[s.i]);
    // Hình của vài bước tới tải sẵn, lật là có ngay
    for (const x of s.q.slice(s.i + 1, s.i + 4)) for (const n of x.n ? [x.n] : x.set || []) for (const src of new Set([imgOf(n, true), imgOf(n)])) new Image().src = src;
  }

  // ---------- Từng kiểu bước ----------

  /** Chấm bằng ba nút. next: [ngày ôn kế nếu ngập ngừng, nếu bật ra] */
  function gradeDock(item) {
    const [slow, fast] = preview(state(), item, queue().day);
    const when = (d) => (d <= 1 ? 'mai hỏi lại' : `${d} ngày nữa`);
    const soft = item.why === 'cram' || item.why === 'again';
    foot(
      h(
        'div',
        { class: 'grades' },
        btn([h('b', null, 'Quên'), h('small', null, 'lát hỏi lại')], () => done({ g: 1 }), 'g1'),
        btn([h('b', null, 'Ngập ngừng'), h('small', null, soft ? 'tạm được' : when(slow))], () => done({ g: 2 }), 'g2'),
        btn([h('b', null, 'Bật ra'), h('small', null, soft ? 'ổn rồi' : when(fast))], () => done({ g: 3 }), 'g3'),
      ),
    );
    setKeys({ 1: () => done({ g: 1 }), 2: () => done({ g: 2 }), 3: () => done({ g: 3 }) });
  }

  /** Mặt trước chờ lật. Chạm vào vùng chữ cũng lật. */
  function front(nodes, flip, text = 'Lật') {
    let used = false;
    const once = () => {
      if (used) return;
      used = true;
      body.onclick = null;
      flip();
    };
    put(...nodes);
    foot(btn(text, once));
    body.onclick = (e) => !e.target.closest('button,[role=button]') && once();
    setKeys({ Enter: once });
    dock.querySelector('.btn')?.focus({ preventScroll: true });
  }

  /** Đọc từ, nghỉ một nhịp rồi đọc câu. */
  async function readBoth(first, second) {
    const me = token;
    if (!(await first())) return;
    await wait(350);
    if (alive && me === token) second?.();
  }

  const STEPS = {
    // Gặp thẻ lần đầu: đoán trước, rồi mới xem nghĩa, mẹo nhớ và câu.
    intro({ n }) {
      cardArt(n);
      const again = renewed(state(), n); // từng học, nay đổi câu
      const hw = headword(n);
      front([h('p', { class: 'cap' }, again ? 'Câu mới cho thẻ cũ · ' : 'Thẻ mới · ', kindName(n), ' · ', setTag(n)), hw.el, amHint(n), look(n), h('p', { class: 'ask' }, 'Vậy nghĩa là gì? Đoán thử rồi lật.')], () => {
        shrink();
        const sen = sentence(n);
        // Câu nằm sát nghĩa: giọng đọc đang đọc câu thì mắt phải thấy câu, khỏi cuộn
        put(hw.el, h('p', { class: 'gloss' }, card(n).vi), sen.el, from(n), again ? formerly(n) : null, easier(n), pieces(n), memo(n), notes(n), sentenceWords(n));
        foot(h('div', { class: 'pair' }, btn('Biết từ trước', () => done({ known: true }), 'quiet'), btn('Tiếp', () => done())));
        setKeys({ Enter: () => done(), r: sen.play });
        sen.play();
      });
      hw.play();
    },

    // Nghe rồi chạm vào hình: nối tiếng với hình trước khi phải tự nói ra.
    grab(item) {
      const bySentence = item.by === 's';
      const deck = shuffle([...item.set, ...item.fill]);
      const calls = [...item.set];
      const wrong = [];
      let now = 0;
      let locked = false;
      const text = h('div', { class: 'call' });
      const tiles = deck.map((n) => h('button', { type: 'button', class: 'tile', data: { n }, style: sky(n), 'aria-label': shortVi(n), onclick: () => tap(n) }, picture(n, { asking: true }), h('span', { class: 'tile-jp' }, jp(card(n).jp))));
      const grid = h('div', { class: `tiles n${deck.length}` }, tiles);
      setArt(null, {}, 'auto', 'none');
      put(h('p', { class: 'cap' }, bySentence ? 'Nghe câu, chạm vào hình của câu đó' : 'Nghe rồi chạm vào hình'), text, grid);
      foot();
      const showText = () => {
        const n = calls[now];
        const c = card(n);
        text.replaceChildren(speaker(read), jp(bySentence ? (isPattern(n) ? c.sj.map((x) => x[1]).join('') : c.ex[0].replace(/\*/g, '')) : c.jp, 'call-jp'));
      };
      const read = () => {
        const more = { onMute: showText }; // không ra tiếng được thì đọc bằng mắt
        return bySentence ? sentence(calls[now]).play(more) : speak(`h${calls[now]}`, null, card(calls[now]).jp, more);
      };
      setKeys({ Enter: read, r: read });
      const call = () => {
        if (state().set.sound) text.replaceChildren(speaker(read), h('span', { class: 'call-dots' }, `${now + 1}/${calls.length}`));
        else showText();
        read();
      };
      async function tap(n) {
        if (locked) return;
        const tile = grid.querySelector(`[data-n="${n}"]`);
        const want = calls[now];
        if (n !== want) {
          audio.sfx('bad');
          tile.classList.add('no');
          if (!wrong.includes(want)) {
            wrong.push(want);
            calls.push(want); // gọi lại lần nữa ở cuối
          }
          setTimeout(() => tile.classList.remove('no'), 420);
          if (wrong.filter((x) => x === want).length) grid.querySelector(`[data-n="${want}"]`).classList.add('hint');
          return;
        }
        locked = true;
        const me = token;
        audio.sfx('slap');
        tile.classList.remove('hint');
        const last = calls.indexOf(want, now + 1) < 0;
        tile.classList.add('got');
        await wait(620);
        if (!alive || me !== token) return;
        tile.classList.remove('got');
        if (last) tile.classList.add('gone');
        now++;
        locked = false;
        if (now < calls.length) call();
        else done({ g: wrong.length ? 2 : 3, wrong });
      }
      call();
    },

    // Nhìn nghĩa và hình, tự nói ra tiếng Nhật.
    recall(item) {
      const { n, why } = item;
      const c = card(n);
      cardArt(n, { asking: true });
      const cue = c.cue || plainCue(c.jp);
      const hint = h('button', { type: 'button', class: 'cue', onclick: () => ((hint.textContent = ''), hint.append(h('span', { lang: 'ja', class: 'brush' }, cue)), hint.classList.add('shown'), (hint.disabled = true)) }, 'Gợi ý âm đầu');
      if (why === 'new' && cue) hint.click();
      const han = amHint(n);
      const hanHint = han && h('button', { type: 'button', class: 'cue', onclick: () => hanHint.replaceWith(han) }, 'Gợi ý Hán Việt');
      front([h('p', { class: 'cap' }, kindName(n), ' · ', setTag(n)), h('p', { class: 'gloss big' }, c.vi), h('p', { class: 'ask' }, 'Nói tiếng Nhật thành tiếng, rồi lật.'), h('div', { class: 'cues' }, cue ? hint : null, hanHint)], () => {
        reveal();
        shrink();
        const hw = headword(n);
        const sen = sentence(n);
        put(hw.el, h('p', { class: 'gloss' }, c.vi), sen.el, from(n), easier(n), pieces(n, { shut: why !== 'new' && why !== 'again' }), memo(n), why === 'due' || why === 'cram' ? oneExtra(n) : null);
        gradeDock(item);
        keys.r = sen.play;
        readBoth(hw.play, sen.play);
      });
    },

    // Chỉ nghe, không nhìn chữ.
    listen(item) {
      const { n } = item;
      const v = sky(n);
      setArt(null, {}, 'auto', 'none');
      const sen = sentence(n);
      const big = h('button', { type: 'button', class: 'ear', 'aria-label': 'Nghe lại', onclick: () => hear() }, icon('sound', 56));
      const hear = () => sen.play({ onMute: () => big.replaceWith(sentence(n, { vi: false }).el) });
      const silent = !state().set.sound;
      front([h('p', { class: 'cap' }, silent ? 'Đọc câu này, hiểu ngay không?' : 'Nghe câu này, hiểu ngay không?'), silent ? sentence(n, { vi: false }).el : big, h('p', { class: 'ask' }, 'Nói lại ý bằng tiếng Việt trong đầu, rồi lật.')], () => {
        cardArt(n, { small: true });
        box.style.setProperty('--sky', v['--sky']);
        put(sen.el, headword(n, { small: true }).el, h('p', { class: 'gloss' }, card(n).vi), oneExtra(n));
        gradeDock(item);
        sen.play();
      });
      hear();
    },

    // Đủ cả câu: nhìn câu tiếng Việt, nói trọn câu tiếng Nhật.
    say(item) {
      const { n } = item;
      cardArt(n, { asking: true });
      front([h('p', { class: 'cap' }, isStory(n) ? 'Dịch lời thoại' : 'Nói cả câu'), from(n), viLine(n, 'big-vi'), h('p', { class: 'ask' }, 'Nói trọn câu bằng tiếng Nhật, rồi lật.')], () => {
        reveal();
        shrink();
        const sen = sentence(n);
        put(sen.el, headword(n, { small: true }).el, h('p', { class: 'ask' }, 'Khung câu đúng là được, chi tiết lệch chút không sao.'), easier(n), oneExtra(n));
        gradeDock(item);
        sen.play();
      });
    },

    // Cùng cái khung hoặc cùng từ đó, trong một câu khác.
    swap(item) {
      const { n } = item;
      const list = extras(n);
      const x = list[(item.v || 0) % list.length];
      const pat = isPattern(n);
      if (pat) setArt(null, {}, 'auto', 'none');
      else cardArt(n, { asking: true });
      const gap = pat && x.jp.includes('*') ? blank(x.jp) : null;
      front(
        [h('p', { class: 'cap' }, x.ant ? 'Từ ngược lại' : extrasTitle(n)), h('p', { class: 'big-vi' }, mixed(x.vi)), gap, h('p', { class: 'ask' }, pat ? 'Chỗ trống là khung câu nào? Nói cả câu rồi lật.' : 'Nói cả cụm bằng tiếng Nhật, rồi lật.')],
        () => {
          if (pat) cardArt(n, { small: true }); // lúc hỏi giấu hình vì hình chỉ ra khung câu
          reveal();
          shrink();
          const line = jp(x.jp, 'line hl');
          const run = () => speak(x.id, line, x.jp);
          put(
            spoken(line, run, h('p', { class: 'vi' }, mixed(x.vi))),
            headword(n, { small: true }).el,
            h('p', { class: 'gloss' }, card(n).vi),
            pat ? null : h('p', { class: 'ask' }, 'Nhớ từ chính mà sai chữ đi kèm thì chấm Ngập ngừng.'),
            list.length > 1 ? h('div', { class: 'more-try' }, list.filter((y) => y !== x).map((y) => extraRow(y))) : null,
          );
          gradeDock(item);
          run();
        },
      );
    },

    // Ghép lại câu của mẫu câu vừa học.
    build(item) {
      const c = card(item.n);
      cardArt(item.n, { small: true, asking: true });
      const extra = shuffle(CARDS.filter((x) => x.k === 'p' && x.n !== item.n && !rivals(x.n, item.n))).slice(0, 2);
      puzzle({
        cap: 'Ghép câu',
        vi: c.st,
        ja: c.sj,
        traps: extra.map((x) => shuffle(x.sj.filter(([k]) => k))[0][1]),
        clip: `s${item.n}`,
      });
    },

    // Câu ghép của từng bộ: nhiều thẻ trong một câu nói thật.
    combo(item) {
      const b = comboOf(item.id);
      const set = SETS[Number(item.id.slice(1)) - 1];
      const reps = state().more[item.id]?.reps || 0;
      const strip = h('div', { class: 'strip' }, b.cards.map((n) => picture(n, { asking: true })));
      const v = sky(b.cards[0]);
      setArt(strip, v, toneOf(v['--sky']), 'strip-art');
      const turn = h('p', { class: 'memo own' }, h('span', { class: 'memo-by' }, 'Tới lượt bạn: '), mixed(b.turn));
      const sit = h('p', { class: 'sit' }, mixed(b.sit));
      if (reps < 1) {
        puzzle({ cap: 'Câu ghép', lead: sit, vi: b.st, ja: b.sj, traps: shuffle(SETS.filter((x) => x.n !== set.n)).slice(0, 1).map((x) => shuffle(x.combo.sj.filter(([k]) => k))[0][1]), clip: item.id, after: turn });
        return;
      }
      front([h('p', { class: 'cap' }, 'Câu ghép'), sit, h('p', { class: 'big-vi' }, chunks(b.st, 'vi')), h('p', { class: 'ask' }, 'Nói trọn câu bằng tiếng Nhật, rồi lật.')], () => {
        reveal();
        const line = chunks(b.sj, 'ja', 'line');
        const run = () => speak(item.id, line, b.sj.map((x) => x[1]).join(''));
        put(sit, spoken(line, run, h('p', { class: 'vi' }, chunks(b.st, 'vi'))), turn);
        gradeDock(item);
        run();
      });
    },

    // Điền từ vừa học vào câu.
    cloze(item) {
      const c = card(item.n);
      cardArt(item.n, { small: true, asking: true });
      const near = met(state());
      const words = CARDS.filter((x) => x.k === 'w' && x.n !== item.n && !rivals(x.n, item.n)).map((x) => x.n);
      const pool = shuffle(words.filter((n) => near.includes(n)));
      const picks = [...pool, ...shuffle(words.filter((n) => !near.includes(n)))].slice(0, 3);
      const options = shuffle([item.n, ...picks]);
      const hole = blank(c.ex[0]);
      let miss = 0;
      const list = h(
        'div',
        { class: 'options' },
        options.map((n) => h('button', { type: 'button', class: 'opt', onclick: (e) => choose(n, e.currentTarget) }, ruby(card(n).jp))),
      );
      list.lang = 'ja';
      list.classList.add('jp');
      put(h('p', { class: 'cap' }, 'Điền từ'), from(item.n), viLine(item.n, 'big-vi'), hole, list);
      foot();
      setKeys(Object.fromEntries(options.map((n, i) => [String(i + 1), () => list.children[i].click()])));
      function choose(n, el) {
        if (n !== item.n) {
          miss++;
          audio.sfx('bad');
          el.classList.add('no');
          el.disabled = true;
          return;
        }
        reveal();
        audio.sfx('good');
        const sen = sentence(item.n);
        put(mark(miss === 0), sen.el, headword(item.n, { small: true }).el, h('p', { class: 'gloss' }, c.vi));
        const next = () => done({ g: miss === 0 ? 3 : miss === 1 ? 2 : 1 });
        foot(btn('Tiếp', next));
        setKeys({ Enter: next, r: sen.play });
        sen.play();
      }
    },

    // Một hoàn cảnh, bốn thẻ dùng được: nhớ lại được mấy câu?
    scene(item) {
      const s = sceneOf(item.id);
      setArt(h('div', { class: 'strip backs', 'aria-hidden': 'true' }, ['一', '二', '三', '四'].map((t) => h('span', { lang: 'ja', class: 'back brush' }, t))), { '--sky': '#cfd5a4', '--side': '#cfd5a4' }, 'light', 'strip-art');
      front(
        [h('p', { class: 'cap' }, 'Cần nói gì?'), h('p', { class: 'big-vi strong' }, s.title), h('p', { class: 'ask' }, 'Bạn đã học bốn thẻ dùng được ở đây. Nói ra từng cái, được bao nhiêu hay bấy nhiêu, rồi lật.')],
        () => {
          const got = new Set();
          const rows = s.cards.map((n) => {
            const row = h('button', { type: 'button', class: 'pick', 'aria-pressed': 'false', onclick: () => flip() }, h('span', { class: 'thumb', style: sky(n) }, picture(n)), h('span', { class: 'pick-tx' }, jp(card(n).jp), h('small', null, shortVi(n))), h('span', { class: 'tick' }, icon('check', 20)));
            const flip = () => {
              got.has(n) ? got.delete(n) : got.add(n);
              row.setAttribute('aria-pressed', String(got.has(n)));
              audio.sfx('tap');
              next.textContent = got.size ? `Nhớ được ${got.size}/4` : 'Chưa nhớ câu nào';
            };
            return row;
          });
          setArt(null, {}, 'auto', 'none');
          put(h('p', { class: 'cap' }, s.title), h('p', { class: 'ask' }, 'Chạm vào những câu bạn đã nói được.'), h('div', { class: 'picks' }, rows));
          const go2 = () => done({ g: got.size === 4 ? 3 : got.size >= 2 ? 2 : 1 });
          const next = btn('Chưa nhớ câu nào', go2);
          foot(next);
          setKeys({ Enter: go2, ...Object.fromEntries(rows.map((r, i) => [String(i + 1), () => r.click()])) });
        },
      );
    },
  };

  /** Xếp các mảnh tiếng Nhật theo thứ tự của câu tiếng Việt. Chọn đúng mảnh nào, mảnh đó hiện màu. */
  function puzzle({ cap, lead = null, vi, ja, traps, clip, after = null }) {
    const want = ja.map((x, i) => ({ c: x[0], t: x[1], i })).filter((x) => x.c);
    const pool = shuffle([...want.map((x) => ({ t: x.t, i: x.i })), ...traps.filter((t) => !want.some((x) => x.t === t)).map((t) => ({ t, i: -1 }))]);
    let at = 0;
    let miss = 0;
    const slots = ja.map(([c, t], i) => h('span', { class: c ? 'slot' : 'given', data: { i } }, c ? '\u3000\u3000\u3000' : ruby(t)));
    const line = h('div', { lang: 'ja', class: 'jp line build' }, slots);
    const list = h(
      'div',
      { class: 'pieces jp', lang: 'ja' },
      pool.map((p) => h('button', { type: 'button', class: 'piece', onclick: (e) => tap(p, e.currentTarget) }, ruby(p.t))),
    );
    const paintNext = () => slots.forEach((s) => s.classList.toggle('next', at < want.length && Number(s.dataset.i) === want[at].i));
    paintNext();
    put(h('p', { class: 'cap' }, cap), lead, h('p', { class: 'big-vi' }, chunks(vi, 'vi')), line, list);
    foot();
    setKeys(Object.fromEntries(pool.map((_, i) => [String(i + 1), () => list.children[i].click()])));
    function tap(p, el) {
      // hai mảnh giống hệt chữ nhau thì mảnh nào cũng được
      if (p.i !== want[at].i && p.t !== want[at].t) {
        miss++;
        audio.sfx('bad');
        el.classList.add('no');
        setTimeout(() => el.classList.remove('no'), 420);
        return;
      }
      audio.sfx('tap');
      const s = slots[want[at].i];
      s.replaceChildren(...ruby(want[at].t).flat());
      s.className = `c${want[at].c} in`;
      el.classList.add('used');
      el.disabled = true;
      at++;
      paintNext();
      if (at === want.length) finishPuzzle();
    }
    function finishPuzzle() {
      const full = chunks(ja, 'ja', 'line');
      const run = () => speak(clip, full, ja.map((x) => x[1]).join(''));
      reveal();
      audio.sfx('good');
      put(mark(miss === 0), lead, spoken(full, run, h('p', { class: 'vi' }, chunks(vi, 'vi'))), h('p', { class: 'ask' }, 'Nói theo một lần.'), after);
      const next = () => done({ g: miss === 0 ? 3 : miss === 1 ? 2 : 1 });
      foot(btn('Tiếp', next));
      setKeys({ Enter: next, r: run });
      run();
    }
  }

  step();

  return () => {
    alive = false;
    token++;
    keepAwake(false);
    audio.stop();
    document.removeEventListener('keydown', onKey);
    removeEventListener('karuta-sound', paintSound);
    if (dropPractice(state())) save();
    flush();
  };
}

/** Câu bị bịt chỗ nhấn. */
function blank(m) {
  const kids = m.split('*').map((t, i) => (i % 2 ? h('span', { class: 'hole', 'aria-label': 'chỗ trống' }) : ruby(t)));
  return h('p', { lang: 'ja', class: 'jp line hole-line' }, kids);
}
const plainCue = (m) => {
  const t = m.replace(/^[〜{]+/, '');
  const r = m.match(/^\{[^|]*\|([^}])/);
  return m.startsWith('〜') ? '' : r ? r[1] : t[0];
};
/** Dấu tròn đỏ của thầy cô, hoặc dấu tam giác khi có sai. */
const mark = (ok) => h('p', { class: `mark ${ok ? 'ok' : 'so'}` }, h('span', { class: 'mark-sign', 'aria-hidden': 'true' }), ok ? 'Đúng ngay lần đầu' : 'Xong, có chỗ phải chọn lại');

export default { render };
