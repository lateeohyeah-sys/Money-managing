// Giọng đọc tiếng Nhật và tiếng động.
// Mỗi tầng một file mp3 chứa nhiều câu; cắt đúng đoạn cần rồi phát bằng MỘT thẻ <audio> duy nhất,
// nhờ vậy iPhone cho phát tự động sau lần chạm đầu tiên và vẫn nghe được khi gạt nút im lặng.
import { CLIPS, PACKS } from './data/am-thanh.js';

const packs = new Map(); // số tầng → Promise<ArrayBuffer>
export const packUrl = (p) => `audio/${PACKS[p - 1]}.mp3`;

export const has = (id) => id in CLIPS;
export const duration = (id) => CLIPS[id][3];
export const marksOf = (id) => CLIPS[id][4] || null;
export const packOf = (id) => CLIPS[id][0];

function getPack(p) {
  if (!packs.has(p)) {
    const job = fetch(packUrl(p)).then((r) => {
      if (!r.ok) throw new Error(`${packUrl(p)}: ${r.status}`);
      return r.arrayBuffer();
    });
    job.catch(() => packs.delete(p)); // lần sau thử lại
    packs.set(p, job);
  }
  return packs.get(p);
}
/** Tải trước giọng của vài câu sắp cần, để bấm là nghe. */
export function preload(ids) {
  for (const p of new Set(ids.filter(has).map(packOf))) getPack(p).catch(() => {});
}

async function slice(id) {
  const [p, off, len] = CLIPS[id];
  return new Uint8Array(await getPack(p), off, len);
}

// ---------- Khoảng lặng ----------
// Một khung MP3 rỗng cùng định dạng với giọng đọc (24 kHz, 40 kbps, mono): 120 byte, 24 ms.
const FRAME_MS = 24;
export function silence(ms) {
  const n = Math.max(1, Math.round(ms / FRAME_MS));
  const out = new Uint8Array(n * 120);
  for (let i = 0; i < n; i++) out.set([0xff, 0xf3, 0x54, 0xc4], i * 120);
  return out;
}

// ---------- Phát ----------

let el = null;
let url = '';
let turn = 0; // số thứ tự lần phát, để lần cũ biết mình đã bị thay
let raf = 0;
let onStop = null;

function player() {
  if (!el) {
    el = new Audio();
    el.preload = 'auto';
    el.preservesPitch = true;
  }
  return el;
}
function setSrc(parts) {
  const a = player();
  const old = url;
  url = URL.createObjectURL(new Blob(parts, { type: 'audio/mpeg' }));
  a.src = url;
  if (old) URL.revokeObjectURL(old);
  return a;
}

let ready = false;
/** Gọi ngay trong lúc xử lý một cú chạm: mở khoá loa trên iPhone. */
export function unlock() {
  if (ready) return;
  ready = true;
  // Chỉ thử lại ở lần chạm sau khi máy thật sự không cho. Tiếng mồi bị câu thật thay thế (AbortError) thì loa vẫn đã mở;
  // thử lại lúc đó sẽ cắt ngang câu đang đọc.
  if (!el || el.paused) {
    setSrc([silence(60)])
      .play()
      .catch((e) => {
        if (e?.name === 'NotAllowedError') ready = false;
      });
  }
  sfxContext()?.resume?.();
  restSoon();
}

export function stop() {
  turn++;
  cancelAnimationFrame(raf);
  if (el && !el.paused) el.pause();
  window.speechSynthesis?.cancel?.();
  const cb = onStop;
  onStop = null;
  cb?.();
}

/**
 * Phát một câu. opts:
 *  rate · text: chữ để máy đọc hộ khi thiếu file · onMark(i): mảnh đang đọc (-1 = hết)
 *  onStart(): tiếng vừa cất lên · onMute(): không có cách nào ra tiếng (chưa tải về mà mất mạng)
 * Promise xong khi đọc hết hoặc bị thay bằng câu khác; trả về true nếu đọc trọn câu.
 */
export async function play(id, { rate = 1, onMark = null, onStart = null, onMute = null, text = '' } = {}) {
  stop();
  const me = turn;
  if (!has(id)) return false;
  let data;
  try {
    data = await slice(id);
  } catch {
    if (me !== turn) return false;
    const ok = await speak(text, rate, onStart);
    if (!ok && me === turn) onMute?.();
    return ok;
  }
  if (me !== turn) return false;
  const a = setSrc([data]);
  a.defaultPlaybackRate = rate;
  a.playbackRate = rate;
  return new Promise((resolve) => {
    let last = -2;
    const mark = (i) => {
      if (i !== last) {
        last = i;
        onMark?.(i);
      }
    };
    const done = (ok) => {
      cancelAnimationFrame(raf);
      a.onended = a.onerror = null;
      onStop = null;
      mark(-1);
      resolve(ok);
    };
    onStop = () => done(false);
    a.onended = () => done(true);
    a.onerror = () => done(false);
    const marks = onMark && marksOf(id);
    if (marks) {
      const tick = () => {
        const t = a.currentTime * 1000 + 40;
        let i = -1;
        for (let k = 0; k < marks.length; k++) if (marks[k] && t >= marks[k][0]) i = k;
        if (!a.ended) mark(i);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    a.play().then(
      () => me === turn && onStart?.(),
      () => me === turn && done(false),
    );
  });
}

/** Thiếu file tiếng (chưa tải về mà mất mạng): nhờ giọng Nhật có sẵn trong máy. */
function speak(text, rate, onStart) {
  const synth = window.speechSynthesis;
  const voices = synth?.getVoices() || [];
  const ja = voices.find((x) => x.lang.replace('_', '-').startsWith('ja'));
  if (!synth || !text || (voices.length && !ja)) return Promise.resolve(false);
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = rate;
    if (ja) u.voice = ja;
    u.onstart = () => onStart?.();
    u.onend = () => resolve(true);
    u.onerror = () => resolve(false);
    synth.speak(u);
    setTimeout(() => resolve(false), 15000);
  });
}

// ---------- Nghe rảnh tay: ghép nhiều câu và khoảng lặng thành một bản liền ----------

/**
 * list: [{ id } | { gap: ms }]. Trả về { audio, at } với at[i] = giây bắt đầu của phần tử i.
 * Ghép liền một file nên khoá màn hình vẫn chạy tiếp.
 */
export async function playlist(list) {
  stop();
  const me = turn;
  const clips = await Promise.all(list.map((x) => (x.gap ? silence(x.gap) : slice(x.id))));
  if (me !== turn) return null;
  const { parts, at, total } = join(clips);
  return { audio: setSrc(parts), at, total };
}

/** Nối nhiều đoạn MP3. Trả về các đoạn, giây bắt đầu của từng đoạn và tổng số giây. */
export function join(clips) {
  const parts = [];
  const at = [];
  let n = 0;
  for (const clip of clips) {
    at.push((n * FRAME_MS) / 1000);
    const b = withoutInfo(clip);
    parts.push(b);
    n += frames(b);
  }
  return { parts, at, total: (n * FRAME_MS) / 1000 };
}

/**
 * Bỏ khung "Info" ở đầu: nó ghi độ dài của riêng câu ấy. Để lại thì máy tưởng cả bản ghép chỉ dài bằng câu đầu
 * tiên rồi dừng sớm.
 */
function withoutInfo(b) {
  const tag = String.fromCharCode(...b.subarray(13, 17));
  return tag === 'Info' || tag === 'Xing' ? b.subarray(frameSize(b, 0)) : b;
}

// kbps theo bốn bit trong đầu khung (MPEG-2 lớp III)
const RATE = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const frameSize = (b, i) => Math.floor((72 * RATE[b[i + 2] >> 4] * 1000) / 24000) + ((b[i + 2] >> 1) & 1);

/** Đếm khung MP3 trong một đoạn, để biết đúng độ dài khi ghép. */
export function frames(b) {
  let i = 0;
  let n = 0;
  while (i + 4 <= b.length && b[i] === 0xff) {
    i += frameSize(b, i);
    n++;
  }
  return n;
}

// ---------- Tiếng động ----------

let ctx = null;
let sfxOn = true;
let resting = 0;
/** Bộ phát tiếng động mà để bật thì tốn pin cả khi im: kêu xong một lúc là cho nghỉ, lần sau kêu thì bật lại. */
function restSoon() {
  clearTimeout(resting);
  resting = setTimeout(() => ctx?.state === 'running' && ctx.suspend().catch(() => {}), 20e3);
}
export const setSfx = (on) => (sfxOn = on);
function sfxContext() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx ||= AC ? new AC() : null;
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, at, len, { type = 'sine', gain = 0.16, to = freq } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(ctx.destination);
  o.start(at);
  o.stop(at + len + 0.02);
}
function thud(at, len, freq, gain) {
  const n = Math.floor(ctx.sampleRate * len);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  f.type = 'lowpass';
  f.frequency.value = freq;
  g.gain.value = gain;
  s.buffer = buf;
  s.connect(f).connect(g).connect(ctx.destination);
  s.start(at);
}

const SOUNDS = {
  tap: (t) => tone(520, t, 0.05, { type: 'triangle', gain: 0.07, to: 430 }),
  // đập thẻ xuống chiếu
  slap: (t) => {
    thud(t, 0.09, 2600, 0.5);
    tone(190, t, 0.09, { type: 'triangle', gain: 0.2, to: 90 });
  },
  good: (t) => {
    tone(784, t, 0.13, { gain: 0.12 });
    tone(1175, t + 0.08, 0.2, { gain: 0.12 });
  },
  bad: (t) => tone(233, t, 0.22, { type: 'triangle', gain: 0.13, to: 175 }),
  // đóng dấu
  stamp: (t) => {
    thud(t, 0.16, 700, 0.9);
    tone(120, t, 0.16, { type: 'sine', gain: 0.32, to: 55 });
  },
  win: (t) => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.24, { gain: 0.1 })),
};
export function sfx(name) {
  if (!sfxOn || !sfxContext()) return;
  // iPhone còn có trạng thái 'interrupted' sau khi có cuộc gọi hay khoá máy
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  restSoon();
  try {
    SOUNDS[name]?.(ctx.currentTime + 0.005);
  } catch {
    /* thiếu tiếng động thì thôi */
  }
}
