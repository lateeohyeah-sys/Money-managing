// Bộ vẽ hình cho thẻ lời thoại: người, đồ vật, cảnh. Mỗi hàm trả về một mảnh SVG trên khung 900×600.
// Cùng kiểu với hình của bộ công sở: phẳng, tròn, đầu to, nền hai mảng màu. Nhân vật tự nghĩ ra, không vẽ lại nét của truyện.

export const C = { da: '#f7cda6', nau: '#e0a878', ma: '#f0a585', giay: '#22202c', den: '#262432', nau2: '#8d5a3b', go: '#a56b42', do: '#df3f2d', cam: '#ee5b32', vang: '#f3bd3b', luc: '#33a077', lam: '#2c4b80', tim: '#8659bf', hong: '#ec7f9b', xam: '#8b8f9e', trang: '#ffffff' };

const n1 = (x) => Math.round(x * 10) / 10;
const attrs = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => ` ${k}="${typeof v === 'number' ? n1(v) : v}"`).join('');
export const el = (name, o = {}, ...kids) => `<${name}${attrs(o)}${kids.length ? `>${kids.flat(9).filter(Boolean).join('')}</${name}>` : '/>'}`;
export const g = (o, ...kids) => el('g', o, ...kids);
/** Đặt một mảnh vào chỗ (x, y), phóng s lần, nghiêng r độ, flip = lật trái phải. */
export const at = (x, y, s, kids, r = 0, flip = false) => g({ transform: `translate(${n1(x)} ${n1(y)})${r ? ` rotate(${n1(r)})` : ''} scale(${flip ? -s : s} ${s})` }, kids);
export const rect = (x, y, w, h, fill, rx = 0, o = {}) => el('rect', { x, y, width: w, height: h, rx: rx || undefined, fill, ...o });
export const circ = (x, y, r, fill, o = {}) => el('circle', { cx: x, cy: y, r, fill, ...o });
export const oval = (x, y, rx, ry, fill, o = {}) => el('ellipse', { cx: x, cy: y, rx, ry, fill, ...o });
export const path = (d, fill, o = {}) => el('path', { d, fill, ...o });
export const line = (d, stroke, w = 8, o = {}) => el('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o });
export const poly = (pts, fill, o = {}) => el('polygon', { points: pts, fill, ...o });

// ---------- Nền ----------
/** Nền hai mảng: tường và sàn. */
export const nen = (tuong, san, y = 520) => rect(0, 0, 900, 600, tuong) + rect(0, y, 900, 600 - y, san);
export const bong = (x, y, rx = 90) => oval(x, y, rx, rx * 0.13, '#1b2240', { opacity: 0.13 });

// ---------- Người ----------
export const AI = {
  // áo ngoài, áo trong, quần, tóc, kiểu tóc, da
  minh: { ao: C.cam, quan: '#3a4a6e', toc: C.den, kieu: 'ngan' }, // nhân vật chính của cả app
  a: { ao: '#2f3347', trong: '#ffffff', quan: '#4a689c', toc: C.den, kieu: 'dai' }, // đại ca trẻ: áo khoác đen, áo thun trắng
  b: { ao: '#2f7fc1', trong: '#ffe08a', quan: '#3b3f55', toc: '#e8a73a', kieu: 'dung' }, // bạn thân: tóc dựng vàng, áo khoác xanh
  c: { ao: '#7a5a3c', trong: '#efe3cf', quan: '#4a3d35', toc: '#a9adb8', kieu: 'chai', rau: true }, // ông trùm già
  d: { ao: '#5b3f86', trong: '#e9ddf5', quan: '#38294f', toc: C.den, kieu: 'chai', nguoi: 'ac' }, // đối thủ áo tím
  e: { ao: '#4b9b72', quan: '#3e4a45', toc: '', kieu: 'troc', to: 1.14 }, // người to con, trọc đầu
  f: { ao: '#e8839c', quan: '#7c4664', toc: '#5a3526', kieu: 'nu' }, // cô gái
  g: { ao: '#c9a24b', quan: '#6a5432', toc: '#6d4a2f', kieu: 'ngan', da: C.nau }, // đàn em áo vàng
  h: { ao: '#b04a3a', quan: '#40465c', toc: C.den, kieu: 'bob' }, // chị áo đỏ
  ba: { ao: '#a58bb8', quan: '#6b5b7d', toc: '#d9dbe2', kieu: 'bui' }, // bà cụ
  su: { ao: '#e2a03a', quan: '#c98528', toc: '', kieu: 'troc' }, // nhà sư
};

const MAT = {
  // mỗi kiểu mắt vẽ tại (0,0) là giữa hai mắt
  thuong: () => circ(-27, 0, 6.5, C.den) + circ(27, 0, 6.5, C.den),
  cuoi: () => line('M-38 4q10-13 21 0M17 4q10-13 21 0', C.den, 5.5),
  nham: () => line('M-38-3q10 12 21 0M17-3q10 12 21 0', C.den, 5.5),
  chat: () => line('M-39-10l20 10-20 10M39-10l-20 10 20 10', C.den, 6),
  buon: () => circ(-27, 2, 6.5, C.den) + circ(27, 2, 6.5, C.den) + line('M-42-14l22-9M42-14l-22-9', C.den, 5.5),
  gian: () => circ(-27, 3, 6.5, C.den) + circ(27, 3, 6.5, C.den) + line('M-43-19l26 11M43-19l-26 11', C.den, 6.5),
  lo: () => circ(-27, 0, 6.5, C.den) + circ(27, 0, 6.5, C.den) + line('M-42-12q10-10 22-8M42-12q-10-10-22-8', C.den, 5),
  tron: () => circ(-27, 0, 15, '#fff') + circ(27, 0, 15, '#fff') + circ(-27, 0, 6.5, C.den) + circ(27, 0, 6.5, C.den) + line('M-42-25q14-9 27-3M42-25q-14-9-27-3', C.den, 5),
  liec: () => circ(-20, 1, 6.5, C.den) + circ(34, 1, 6.5, C.den) + line('M-38-9h26M16-9h26', C.den, 5.5),
  ranh: () => line('M-40-4h26M14-4h26', C.den, 5.5) + circ(-27, 2, 6, C.den) + circ(27, 2, 6, C.den) + line('M-42-20l24 6M42-24l-24 2', C.den, 5),
  khoc: () => line('M-38-3q10 12 21 0M17-3q10 12 21 0', C.den, 5.5) + line('M-42-16l22-9M42-16l-22-9', C.den, 5) + path('M-28 8q-9 30 0 36q9-6 0-36ZM28 8q9 30 0 36q-9-6 0-36Z', '#57b5ee'),
};
const MIENG = {
  cuoi: () => line('M-13 30q13 14 26 0', C.den, 5.5),
  ha: () => path('M-20 24h40q-2 25-20 25t-20-25Z', '#8e2230') + path('M-11 42q11-9 22 0q-4 7-11 7t-11-7Z', '#ee7d86'),
  meu: () => line('M-13 38q13-14 26 0', C.den, 5.5),
  thang: () => line('M-13 34h26', C.den, 5.5),
  rang: () => rect(-18, 25, 36, 17, '#fff', 7, { stroke: C.den, 'stroke-width': 4.5 }) + line('M-6 26v15M6 26v15', C.den, 3),
  o: () => oval(0, 36, 8.5, 11, '#8e2230'),
  song: () => line('M-18 34q6-9 12 0t12 0t12 0', C.den, 5),
  nhech: () => line('M-12 34q14 5 26-7', C.den, 5.5),
  het: () => path('M-22 22h44q2 32-22 32t-22-32Z', '#8e2230') + path('M-16 22h32v7h-32Z', '#fff') + path('M-11 48q11-9 22 0q-4 6-11 6t-11-6Z', '#ee7d86'),
};
/** Vẻ mặt: [mắt, miệng]. */
const MAT_MIENG = {
  thuong: ['thuong', 'thang'], cuoi: ['thuong', 'cuoi'], vui: ['cuoi', 'ha'], hien: ['nham', 'cuoi'], buon: ['buon', 'meu'], gian: ['gian', 'rang'], quat: ['gian', 'het'], lanh: ['gian', 'thang'],
  dau: ['chat', 'rang'], lo: ['lo', 'song'], hoang: ['tron', 'o'], liec: ['liec', 'thang'], ranh: ['ranh', 'nhech'], khoc: ['khoc', 'song'], im: ['nham', 'thang'], nan: ['buon', 'thang'], quyet: ['gian', 'cuoi'], khocom: ['khoc', 'cuoi'], nghi: ['liec', 'song'],
};

function dau({ toc, kieu, da = C.da, rau }, mat, nghieng = 0) {
  const [m, k] = Array.isArray(mat) ? mat : MAT_MIENG[mat] || MAT_MIENG.thuong;
  const sau = {
    nu: path('M-88-6q-6-92 88-92t88 92q4 60 12 100q-40 18-58-4h-84q-18 22-58 4q8-40 12-100Z', toc),
    bob: path('M-90-2q-4-94 90-94t90 94v58q-24 16-44 0h-92q-20 16-44 0Z', toc),
    bui: circ(0, -96, 30, toc),
    dai: path('M-88-6q-2-90 88-90t88 90q2 40-2 62q-14 14-26 2h-120q-12 12-26-2q-4-22-2-62Z', toc),
  }[kieu] || '';
  const truoc = {
    ngan: path('M-80 4q-14-94 80-94t80 94q-8-34-30-44q-52 14-96-4q-26 12-34 48Z', toc),
    dai: path('M-82 14q-12-104 82-104t82 104q-6-40-32-58q-24 24-44 26q6-10 8-22q-40 30-72 26q-18 8-24 28Z', toc),
    dung: path('M-80 4q-12-52 14-74l-8-30 28 12 6-28 24 20 18-26 14 28 28-14-2 32q34 24 26 80q-8-30-24-42q-60 18-100 0q-18 12-24 42Z', toc),
    chai: path('M-80 6q-14-96 80-96t80 96q-6-34-20-52q-60-22-120 0q-14 18-20 52Z', toc),
    nu: path('M-80 10q-10-100 80-100t80 100q-14-44-46-58q-54 6-88 24q-20 12-26 34Z', toc),
    bob: path('M-82 12q-12-102 82-102t82 102q-4-30-14-42h-136q-10 12-14 42Z', toc),
    bui: path('M-80 6q-12-94 80-94t80 94q-14-42-80-46q-66 4-80 46Z', toc),
    troc: path('M-50-52q22-22 56-20', 'none', { stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round', opacity: 0.45 }),
  }[kieu];
  return g(
    { transform: `translate(0 -372) rotate(${nghieng})` },
    sau, circ(0, 0, 80, da), circ(-80, 10, 13, da), circ(80, 10, 13, da), circ(-48, 24, 13, C.ma, { opacity: 0.75 }), circ(48, 24, 13, C.ma, { opacity: 0.75 }),
    rau ? path('M-24 24q24-14 48 0q-10 8-24 3q-14 5-24-3Z', toc) : '',
    g({ transform: 'translate(0 6)' }, MAT[m](), rau ? g({ transform: 'translate(0 7)' }, MIENG[k]()) : MIENG[k]()), truoc,
  );
}

const gan = (a, b, k) => a + (b - a) * k;
/** Cánh tay từ vai tới bàn tay; cong > 0 là khuỷu chùng xuống. */
function tay(vx, vy, [hx, hy, cong = 24], mau, da) {
  const mx = gan(vx, hx, 0.5) + (vx < 0 ? -1 : 1) * Math.abs(cong) * 0.5;
  const my = gan(vy, hy, 0.5) + cong;
  return line(`M${n1(vx)} ${n1(vy)}Q${n1(mx)} ${n1(my)} ${n1(gan(mx, hx, 0.86))} ${n1(gan(my, hy, 0.86))}`, mau, 44) + circ(hx, hy, 22, da);
}
const CHAN = {
  dung: [[-30, -150, -36, -14], [30, -150, 36, -14]],
  doi: [[-30, -150, -62, -14], [30, -150, 62, -14]], // xoạc chân
  di: [[-26, -150, -58, -14], [26, -150, 50, -22]],
  chay: [[-24, -150, -86, -44], [24, -150, 66, -14]],
};

/**
 * Một người, chân ở (x, y). ai: tên trong bảng AI · mat: vẻ mặt · t, p: bàn tay trái/phải (theo người xem), toạ độ tính từ giữa hai bàn chân
 * mauT, mauP: màu cánh tay trái/phải (tay áo tuột thì dùng màu da) · daMoi: màu da khác (mặt đỏ gay)
 * chan: kiểu đứng, 'quy' quỳ, 'ngoi' ngồi ghế, 'an' không vẽ chân (đứng sau bàn) · ng: nghiêng người (độ) · dn: nghiêng đầu · sau/truoc: vẽ thêm sau lưng/trước ngực
 */
export function nguoi(x, y, ai, mat = 'thuong', { s = 1, t = [-82, -150], p = [82, -150], chan = 'dung', ng = 0, dn = 0, flip = false, bongDo = true, sau = '', truoc = '', taySau = false, ao, tocMoi, daMoi, mauT, mauP } = {}) {
  const w = { ...AI[ai], ...(ao ? { ao } : {}), ...(tocMoi ? { toc: tocMoi } : {}), ...(daMoi ? { da: daMoi } : {}) };
  const da = w.da || C.da;
  const k = s * (w.to || 1);
  const ha = chan === 'quy' ? 92 : chan === 'ngoi' ? 40 : 0; // hạ người xuống
  const chanVe =
    chan === 'an' ? '' :
    chan === 'quy' ? oval(-58, -14, 40, 17, C.giay) + oval(58, -14, 40, 17, C.giay) + path('M-66-62h132q30 4 26 34q-4 18-30 18h-124q-26 0-30-18q-4-30 26-34Z', w.quan) + line('M0-50v36', '#00000022', 5) :
    chan === 'ngoi' ? line('M-28-112L-44-66L-42-16M28-112L44-66L42-16', w.quan, 50) + oval(-46, -9, 36, 16, C.giay) + oval(46, -9, 36, 16, C.giay) :
    CHAN[chan].map(([a, b, c, d]) => line(`M${a} ${b}L${c} ${d}`, w.quan, 50) + oval(c + (c < 0 ? -6 : 6), d + 4, 38, 16, C.giay)).join('');
  const than = path('M-62-296Q0-316 62-296Q74-210 70-132Q0-118-70-132Q-74-210-62-296Z', w.ao);
  const trong = w.trong ? path('M-26-306Q0-314 26-306L20-126Q0-122-20-126Z', w.trong) + line('M-27-304L-20-128M27-304L20-128', '#0000002e', 4) : path('M-20-306Q0-286 20-306Q0-314-20-306Z', da);
  const vai = w.to ? 62 : 56;
  const tayVe = [tay(-vai, -270, t, mauT || w.ao, da), tay(vai, -270, p, mauP || w.ao, da)];
  return at(x, y, k, [
    bongDo ? oval(0, 2, 96, 12, '#1b2240', { opacity: 0.13 }) : '',
    chanVe,
    g({ transform: `translate(0 ${ha}) rotate(${ng} 0 -140)` }, sau, taySau ? tayVe.join('') : '', than, trong, rect(-15, -318, 30, 26, da, 10), dau({ ...w, da }, mat, dn), taySau ? '' : tayVe.join(''), truoc),
  ], 0, flip);
}

/** Người té ngồi bệt, chân duỗi sang phải. (x, y) là chỗ ngồi chạm đất. */
export const nga = (x, y, s, ai, mat, o = {}, flip = false) => at(x, y, s, [bong(40, 4, 130), nguoi(0, 104, ai, mat, { chan: 'an', ng: -13, t: [-124, -124, 20], p: [96, -350, 20], bongDo: false, ...o }), line('M-6-34L112-44', AI[ai].quan, 46), oval(136, -56, 17, 36, C.giay), line('M-6-22L142-22', AI[ai].quan, 46), oval(166, -34, 17, 36, C.giay)], 0, flip);

/** Người dập đầu xin lỗi, nhìn ngang, quay mặt sang phải (flip: sang trái). */
export function lay(x, y, ai, s = 1, flip = false) {
  const w = AI[ai];
  const da = w.da || C.da;
  return at(x, y, s * (w.to || 1), [
    oval(10, 2, 170, 13, '#1b2240', { opacity: 0.13 }), oval(-128, -13, 38, 15, C.giay), path('M-150-24q-10-96 78-104q40 40 20 108q-60 8-98-4Z', w.quan),
    path('M-92-128q92-34 150 34q18 28 8 62q-70 4-96-10q-60-10-62-86Z', w.ao), g({ transform: 'translate(94 -62) rotate(58) scale(.8)' }, circ(0, 0, 80, da), path(w.toc ? 'M-80 10q-14-100 80-100t80 100q-2-44-30-56q-60 18-100 0q-26 12-30 56Z' : '', w.toc || 'none'), circ(80, 14, 13, da)),
    line('M44-84Q70-20 150-20', w.ao, 40), circ(164, -20, 20, da),
  ], 0, flip);
}

/** Chỉ cái đầu, tâm ở (x, y): người nằm, người thò đầu ra, mặt trong mây. */
export const matNguoi = (x, y, s, ai, mat, r = 0, flip = false) => at(x, y, s, g({ transform: 'translate(0 372)' }, dau({ ...AI[ai], da: AI[ai].da || C.da }, mat)), r, flip);

/** Một cái đầu trong khung tròn. */
export const chanDung = (x, y, r, ai, mat, nenMau = '#fff') => {
  const id = `cd${Math.round(x)}-${Math.round(y)}-${ai}`;
  return el('clipPath', { id }, circ(x, y, r)) + circ(x, y, r, nenMau) + g({ 'clip-path': `url(#${id})` }, at(x, y + r * 3.1, r / 112, [path('M-62-296Q0-316 62-296Q90-210 90-132H-90Q-90-210-62-296Z', AI[ai].ao), rect(-15, -318, 30, 26, C.da), dau({ ...AI[ai], da: AI[ai].da || C.da }, mat)])) + circ(x, y, r, 'none', { stroke: '#fff', 'stroke-width': r * 0.1 });
};

// ---------- Đồ vật (gốc toạ độ ở giữa hoặc ở chân, xem từng hàm) ----------
export const tim = (x, y, s = 1, mau = '#e23b3b', r = 0) => at(x, y, s, path('M0 34C-46 2-42-34-20-36Q-4-36 0-20Q4-36 20-36C42-34 46 2 0 34Z', mau) + path('M-24-24q-8 6-6 16', 'none', { stroke: '#ffffff99', 'stroke-width': 5, 'stroke-linecap': 'round' }), r);
export const timVo = (x, y, s = 1) => at(x, y, s, path('M-4 32C-48 2-46-34-24-36Q-10-36-6-22L4-8L-8 6L4 18Z', '#e23b3b') + path('M8 32C50 0 48-32 28-36Q12-38 6-24L14-8L2 6L14 18Z', '#c92f34'));
export const ban = (x, y, w, h = 150, mau = '#a56b42') => rect(x + 26, y + 12, 20, h - 12, '#8a5735') + rect(x + w - 46, y + 12, 20, h - 12, '#8a5735') + rect(x, y, w, 22, mau, 9);
export const ghe = (x, y, s = 1, mau = '#c0492f') => at(x, y, s, rect(-78, -250, 156, 170, mau, 26) + rect(-92, -120, 184, 46, mau, 18) + rect(-84, -78, 20, 78, '#5e3b28', 6) + rect(64, -78, 20, 78, '#5e3b28', 6) + rect(-60, -232, 120, 110, '#ffffff22', 18));
export const cua = (x, y, w, h, mau = '#8d5a3b') => rect(x - 12, y - 12, w + 24, h + 12, '#6d432b', 6) + rect(x, y, w, h, mau, 3) + rect(x + w * 0.16, y + h * 0.08, w * 0.68, h * 0.34, '#ffffff1c', 6) + rect(x + w * 0.16, y + h * 0.52, w * 0.68, h * 0.38, '#ffffff1c', 6) + circ(x + w * 0.86, y + h * 0.5, 9, C.vang);
export const tien = (x, y, s = 1, r = 0) => at(x, y, s, rect(-52, -28, 104, 56, '#6fb27f', 6) + rect(-44, -20, 88, 40, '#a9d8a9', 4) + circ(0, 0, 14, '#6fb27f'), r);
export const xu = (x, y, r = 30) => circ(x, y, r, '#d99a1c') + circ(x, y, r * 0.8, '#f7cd4a') + text(x, y + r * 0.42, '¥', r * 1.15, '#b57a12');
export const text = (x, y, chu, co = 48, mau = '#1b2240', o = {}) => el('text', { x, y, 'font-size': co, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': "'Zen Maru Gothic'", fill: mau, ...o }, chu);
/** Khung lời nói; duoi: [x, y] là mũi nhọn chỉ vào người nói. */
export const loi = (x, y, w, h, duoi, kids = '', mau = '#fff') => path(`M${x - 18 + (duoi[0] - x) * 0.2} ${y + (duoi[1] > y ? h / 2 - 10 : -h / 2 + 10)}L${duoi[0]} ${duoi[1]}L${x + 18 + (duoi[0] - x) * 0.2} ${y + (duoi[1] > y ? h / 2 - 10 : -h / 2 + 10)}Z`, mau) + rect(x - w / 2, y - h / 2, w, h, mau, Math.min(34, h / 2)) + kids;
/** Khung ý nghĩ: ba chấm tròn dẫn tới đám mây. */
export const nghi = (x, y, w, h, tu, kids = '', mau = '#fff') => circ(gan(tu[0], x, 0.12), gan(tu[1], y, 0.12), 8, mau) + circ(gan(tu[0], x, 0.26), gan(tu[1], y, 0.26), 13, mau) + [[-0.34, 0, 0.34], [0.34, 0, 0.34], [0, -0.22, 0.42], [0, 0.2, 0.42], [-0.2, -0.16, 0.36], [0.2, 0.16, 0.36], [0.2, -0.16, 0.36], [-0.2, 0.16, 0.36]].map(([a, b, r]) => oval(x + a * w, y + b * h, r * w * 0.62, r * h * 0.92, mau)).join('') + kids;
export const giot = (x, y, s = 1, mau = '#57b5ee') => at(x, y, s, path('M0-20q17 24 0 32q-17-8 0-32Z', mau));
export const sao = (x, y, s = 1, mau = '#ffd34d') => at(x, y, s, path('M0-30Q5-5 30 0Q5 5 0 30Q-5 5-30 0Q-5-5 0-30Z', mau));
export const lua = (x, y, s = 1) => at(x, y, s, path('M0 0q-62-6-58-62q2-30 26-54q0 22 14 28q-6-46 26-78q0 36 28 60t20 62q-6 42-56 44Z', '#f0672c') + path('M0-4q-34-4-32-36q2-20 18-34q2 14 10 18q2-20 14-30q4 22 14 32t6 26q-6 24-30 24Z', '#ffc23e'));
export const may = (x, y, s = 1, mau = '#fff') => at(x, y, s, path('M-70 20q-30 0-30-26t32-26q8-34 44-30q30-20 52 10q40-4 42 34t-34 38Z', mau));
export const cay = (x, y, s = 1) => at(x, y, s, rect(-14, -110, 28, 110, '#7b4d31') + circ(-44, -140, 54, '#4f9f45') + circ(44, -140, 54, '#4f9f45') + circ(0, -190, 60, '#5fb152') + circ(0, -130, 50, '#5fb152'));
export const nha = (x, y, s = 1, mau = '#f1e2c6', mai = '#c0492f') => at(x, y, s, rect(-90, -130, 180, 130, mau) + poly('-112,-126 0,-214 112,-126', mai) + rect(-24, -74, 48, 74, '#8d5a3b') + rect(-72, -104, 34, 34, '#8cc7e6') + rect(38, -104, 34, 34, '#8cc7e6'));
export const toaNha = (x, y, w, h, mau = '#7688ad', den = '#ffe08a', tat = 0.35, hat = 7) => {
  let v = rect(x, y - h, w, h, mau);
  const cot = Math.max(2, Math.floor(w / 30));
  const hang = Math.floor(h / 36);
  let r = hat;
  for (let i = 0; i < hang; i++) for (let j = 0; j < cot; j++) {
    r = (r * 73 + 41) % 997;
    v += rect(x + 10 + j * ((w - 20) / cot), y - h + 12 + i * 36, (w - 20) / cot - 8, 20, r / 997 < tat ? '#00000022' : den, 2);
  }
  return v;
};
export const ly = (x, y, s = 1, mau = '#d9a441') => at(x, y, s, path('M-30-70h60l-7 70h-46Z', '#ffffffaa') + path('M-27-46h54l-4 42h-46Z', mau) + rect(-30, -72, 60, 6, '#ffffffcc', 3));
export const tra = (x, y, s = 1) => at(x, y, s, path('M-34-44h68q-2 44-34 44t-34-44Z', '#f6f1e4') + oval(0, -44, 34, 8, '#b9853f') + line('M-12-60q-8-12 0-24M12-60q-8-12 0-24', '#ffffffcc', 5));
export const bia = (x, y, s = 1) => at(x, y, s, line('M28-56q30 0 28 24t-28 18', '#e9eef5', 10) + rect(-32, -76, 62, 76, '#f2b632', 8) + path('M-38-70q-4-20 16-20q8-14 24-6q24-6 30 12q10 16-8 18h-50Z', '#fff') + rect(-20, -52, 9, 40, '#ffffff66', 4) + rect(2, -52, 9, 40, '#ffffff66', 4));
export const dt = (x, y, s = 1, r = 0, man = '#8cd3f5') => at(x, y, s, rect(-24, -44, 48, 88, '#2b2f3e', 9) + rect(-19, -35, 38, 66, man, 3) + circ(0, 37, 3, '#fff'), r);
export const giayTo = (x, y, s = 1, r = 0, dong = 4) => at(x, y, s, rect(-44, -58, 88, 116, '#fff', 5) + Array.from({ length: dong }, (_, i) => rect(-30, -38 + i * 21, i === dong - 1 ? 34 : 60, 7, '#b9c0d2', 3)).join(''), r);
export const dauX = (x, y, s = 1, mau = C.do) => at(x, y, s, line('M-26-26L26 26M26-26L-26 26', mau, 15));
export const dauV = (x, y, s = 1, mau = '#2f9e5b') => at(x, y, s, line('M-26 2L-8 22L28-22', mau, 15));
export const hoi = (x, y, co = 90, mau = '#8593c9') => text(x, y, '?', co, mau);
export const than_ = (x, y, co = 80, mau = C.do) => text(x, y, '!', co, mau);
export const muiTen = (d, dau, mau = C.do, w = 13) => line(d, mau, w) + at(dau[0], dau[1], dau[3] || 1, poly('30,0 -14,-25 -14,25', mau, { 'stroke-linejoin': 'round' }), dau[2]);
export const xich = (x1, y1, x2, y2, so = 6, mau = '#8b8f9e') => Array.from({ length: so }, (_, i) => { const k = (i + 0.5) / so; return el('ellipse', { cx: gan(x1, x2, k), cy: gan(y1, y2, k), rx: Math.hypot(x2 - x1, y2 - y1) / so * 0.62, ry: 9, fill: 'none', stroke: mau, 'stroke-width': 7, transform: `rotate(${n1((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI)} ${n1(gan(x1, x2, k))} ${n1(gan(y1, y2, k))})` }); }).join('');
export const nen_ = (x, y, s = 1) => at(x, y, s, rect(-14, -90, 28, 90, '#f6efe0', 4) + line('M0-90v-12', C.den, 4) + path('M0-138q18 24 0 36q-18-12 0-36Z', '#ffb52e'));
export const bia_mo = (x, y, s = 1) => at(x, y, s, oval(0, 0, 100, 14, '#1b2240', { opacity: 0.15 }) + path('M-62 0v-130q0-60 62-60t62 60v130Z', '#aab0bf') + path('M-46-8v-120q0-46 46-46t46 46v120Z', '#c5cad6') + line('M-22-110h44M-22-84h44', '#8b8f9e', 7) + rect(-80, -14, 160, 16, '#8f95a6', 4));
export const hoa = (x, y, s = 1, mau = '#ec5f7f') => at(x, y, s, line('M0 0q-4-40 0-70', '#3f8f55', 7) + path('M0-30q20-22 34-10q-14 18-34 10Z', '#3f8f55') + [0, 72, 144, 216, 288].map((r) => at(0, -84, 1, oval(0, -17, 12, 17, mau), r)).join('') + circ(0, -84, 10, '#ffd34d'));
export const can = (x, y, s, lech, trai = '', phai = '') => { const d = lech; return at(x, y, s, rect(-60, -14, 120, 16, '#8a6a2f', 6) + rect(-8, -250, 16, 240, '#b98e3f', 5) + circ(0, -254, 14, '#d9ac4e') + line(`M-150 ${-240 + d}L150 ${-240 - d}`, '#b98e3f', 12) + [[-150, d, trai], [150, -d, phai]].map(([a, b, k]) => line(`M${a} ${-240 + b}l-52 96M${a} ${-240 + b}l52 96`, '#c9b27a', 4) + g({ transform: `translate(${a} ${-148 + b})` }, k) + path(`M${a - 66} ${-146 + b}h132q-12 34-66 34t-66-34Z`, '#d9ac4e')).join('')); };
export const set = (x, y, s = 1, mau = '#ffd23f') => at(x, y, s, poly('10,-70 -34,10 -4,10 -14,70 36,-16 6,-16 26,-70', mau));
export const hop = (x, y, s = 1, mau = '#e0a55a') => at(x, y, s, rect(-60, -90, 120, 90, mau, 4) + rect(-60, -90, 120, 18, '#00000018') + rect(-12, -90, 24, 90, '#ffffff44'));
export const mua = (n = 22, mau = '#a9cbe6', hat = 3) => { let r = hat; return Array.from({ length: n }, () => { r = (r * 97 + 53) % 991; const x = (r / 991) * 920; r = (r * 97 + 53) % 991; const y = (r / 991) * 470; return line(`M${n1(x)} ${n1(y)}l-9 34`, mau, 5); }).join(''); };
export const thuyen = (x, y, s = 1, mau = '#b5552f') => at(x, y, s, rect(-4, -210, 9, 170, '#6d432b') + path('M10-204q100 60 90 146h-90Z', '#fff') + path('M-8-190q-66 50-66 128h66Z', '#ffe3b0') + path('M-130-46h260q-20 56-62 56h-140q-46 0-58-56Z', mau));
export const vong = (x, y, rx, ry, mau = C.do, w = 9) => oval(x, y, rx, ry, 'none', { stroke: mau, 'stroke-width': w });
export const songBien = (y, mau = '#4b93c5', nhat = '#7fb9de') => rect(0, y, 900, 600 - y, mau) + Array.from({ length: 9 }, (_, i) => line(`M${i * 104 - 20} ${y + 26 + (i % 3) * 26}q22-14 44 0t44 0`, nhat, 6)).join('');
