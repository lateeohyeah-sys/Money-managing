// Âm thanh khi dẫn tập: tiếng bíp (WebAudio, tạo tại máy), giọng đọc tiếng Việt có sẵn của máy,
// và giữ màn hình sáng trong lúc tập. Không tải file nào.

let ctx = null;
let mode = 'beep'; // off | beep | voice

export function setSound(m) {
  mode = m;
  if (m !== 'voice') hush();
}

/** Gọi ngay trong một lần chạm: iPhone chỉ cho phát tiếng sau khi người dùng chạm màn hình. */
export function unlock() {
  if (mode === 'off') return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      // 'transient': tiếng bíp chen vào, không tắt nhạc đang phát
      if (navigator.audioSession) navigator.audioSession.type = 'transient';
      ctx = new AC();
    }
    const on = ctx.state === 'running' ? null : ctx.resume().catch(() => {});
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start();
    restSoon();
    return on; // chờ được nếu cần kêu ngay
  } catch {
    ctx = null;
    return null;
  }
}

function tone([freq, dur, at = 0, gain = 0.5]) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.setValueAtTime(gain, t + Math.max(0.02, dur - 0.04));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// [tần số, dài (giây), trễ, to]
const CUES = {
  tick: [[660, 0.09]], // 3 · 2 · 1
  go: [[1046, 0.4, 0, 0.7]], // bắt đầu giữ
  low: [[880, 0.1], [1174, 0.14, 0.13]], // đã đủ mức dưới
  end: [[784, 0.14], [1046, 0.14, 0.16], [1318, 0.4, 0.32, 0.7]], // xong set
  down: [[440, 0.07, 0, 0.35]], // nhịp hạ
  up: [[740, 0.07, 0, 0.35]], // nhịp đẩy, kéo
  soon: [[587, 0.12], [587, 0.12, 0.2]], // sắp hết giờ nghỉ
  cue: [[740, 0.12], [988, 0.18, 0.15]], // đổi động tác trong phần làm liên tục
};
const BUZZ = { tick: 30, go: 160, low: [40, 50, 40], end: [90, 60, 160], soon: [40, 80, 40], cue: 80 };

/** Tiếng báo. Android rung thêm (iPhone không cho trang web rung). */
export function beep(kind) {
  if (mode === 'off') return;
  if (BUZZ[kind]) navigator.vibrate?.(BUZZ[kind]);
  if (!ctx || ctx.state !== 'running') return;
  try {
    CUES[kind].forEach(tone);
  } catch {
    /* tiếng bíp hỏng thì thôi, đồng hồ vẫn chạy */
  }
}

// ---------- Giọng đọc ----------

const synth = () => (typeof speechSynthesis === 'undefined' ? null : speechSynthesis);
const viVoice = () => synth()?.getVoices().find((v) => /^vi/i.test(v.lang)) || null;
/** Máy có giọng tiếng Việt không (null: chưa biết, danh sách giọng chưa tải xong). */
export const hasVoice = () => {
  const list = synth()?.getVoices();
  return !list ? false : list.length ? list.some((v) => /^vi/i.test(v.lang)) : null;
};

/** Đọc một câu ngắn; câu mới cắt câu đang đọc dở. */
export function say(text) {
  const s = synth();
  if (mode !== 'voice' || !s || !text) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'vi-VN';
    const v = viVoice();
    if (v) u.voice = v;
    u.rate = 1.05;
    s.cancel();
    s.speak(u);
  } catch {
    /* không đọc được thì vẫn còn tiếng bíp và chữ trên màn hình */
  }
}
export function hush() {
  try {
    synth()?.cancel();
  } catch {
    /* bỏ qua */
  }
}

// ---------- Giữ màn hình sáng ----------

// Chỉ giữ sáng khi đang tập thật: 5 phút không chạm và cũng không sang bước mới (giữ thế, nghỉ dài nhất 3 phút)
// thì thôi, để iPhone tự tắt màn hình như bình thường. Chạm lại là giữ tiếp.
export const AWAKE_MS = 5 * 60e3;
let lock = null;
let want = false; // màn hình dẫn tập đang mở
let active = false; // vừa có người chạm hoặc vừa sang bước mới
let asking = false;
let idle = 0;
let resting = 0;
export const canKeepAwake = () => 'wakeLock' in navigator;

/** Bộ phát tiếng để bật thì tốn pin cả khi im: không dẫn tập nữa thì cho nghỉ. */
function restSoon() {
  clearTimeout(resting);
  resting = setTimeout(() => !active && ctx?.state === 'running' && ctx.suspend().catch(() => {}), 3000);
}
function letGo() {
  active = false;
  clearTimeout(idle);
  const l = lock;
  lock = null;
  l?.release().catch(() => {});
  restSoon();
}
/** Đang tập: chạm màn hình, sang bước mới, hay quay lại app. */
export async function stayAwake() {
  if (!want || document.hidden) return;
  active = true;
  clearTimeout(idle);
  idle = setTimeout(letGo, AWAKE_MS);
  // iPhone tắt tiếng khi rời app
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  if (!canKeepAwake() || lock || asking) return;
  asking = true;
  try {
    const l = await navigator.wakeLock.request('screen');
    if (!active) return void l.release().catch(() => {});
    lock = l;
    l.addEventListener('release', () => {
      if (lock === l) lock = null;
    });
  } catch {
    /* pin yếu hoặc máy không cho: màn hình có thể tự tắt, đồng hồ vẫn tính đúng */
  } finally {
    asking = false;
  }
}

const WAKE = ['pointerdown', 'keydown', 'visibilitychange'];
export function keepAwake(on) {
  if (on !== want) for (const e of WAKE) document[on ? 'addEventListener' : 'removeEventListener'](e, stayAwake, true);
  want = on;
  if (on) stayAwake();
  else letGo();
}
