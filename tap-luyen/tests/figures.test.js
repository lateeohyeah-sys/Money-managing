// Hình minh hoạ và chữ trong thư viện động tác phải khớp nhau và khớp với dáng thật của người mẫu.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIGS, THUMB } from '../js/fig/figures.js';
import { renderFrame, renderThumb, frameView, frameJoints, betweenJoints, textWidth } from '../js/fig/stage.js';
import { ME, MASS, DIM, footPoints, solve, build } from '../js/fig/body.js';
import { EX, EX_IDS, GROUPS, exByGroup, searchEx } from '../js/exercises.js';
import { REFS } from '../js/docs.js';

const frames = Object.entries(FIGS).flatMap(([id, def]) => def.frames.map((fr, n) => ({ id, def, fr, n, name: `${id}[${n}] ${fr.label}` })));

test('người mẫu: tổng khối lượng 100%, cao khoảng 170 cm', () => {
  const m = MASS.head + MASS.trunkUp + MASS.trunkMid + MASS.trunkLow + 2 * (MASS.upper + MASS.fore + MASS.hand + MASS.thigh + MASS.shank + MASS.foot);
  assert.ok(Math.abs(m - 100) < 0.2, String(m));
  const J = build({ tr: 90, at: { feet: [0, 0] }, flat: 1 });
  const top = J.Hd[1] + 11;
  assert.ok(top > 164 && top < 176, `cao ${top.toFixed(1)}`);
  assert.ok(DIM.thigh > 38 && DIM.upper > 28);
});

// Hình lớn đủ nhãn khi xem trước; hình nhỏ chỉ có nhãn chính, chữ to hơn, khi đang tập
const SIZES = [
  ['lớn', {}],
  ['nhỏ', { marks: 'main', ls: 1.4, badge: false }],
];

test('mỗi khung vẽ được, nhãn nằm trong khung và không đè nhau, không che mặt', () => {
  for (const { def, fr, name: at } of frames) {
    for (const [size, o] of SIZES) {
      const name = `${at} (hình ${size})`;
      const [W, H] = def.size || [360, 270];
      const r = renderFrame(def, fr, { view: frameView(def, fr), uid: 'x', ...o });
      assert.match(r.svg, /^<svg /, name);
      assert.doesNotMatch(r.svg, /NaN|undefined|Infinity/, name);
      const B = r.boxes.slice();
      if (fr.ok !== undefined && o.badge !== false) B.push({ x: 10, y: 10, w: textWidth(fr.tag || (fr.ok ? 'Đúng' : 'Sai'), 13) + 34, h: 25, text: '[huy hiệu]' });
      for (const b of B) {
        assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5, `${name}: nhãn "${b.text}" ra ngoài khung`);
      }
      for (let i = 0; i < B.length; i++) {
        for (let j = i + 1; j < B.length; j++) {
          const [a, b] = [B[i], B[j]];
          const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          assert.ok(ox <= 0.5 || oy <= 0.5, `${name}: "${a.text}" đè "${b.text}"`);
        }
      }
      const hd = r.view.px(r.J.Hd);
      for (const b of B) assert.ok(!(hd[0] > b.x && hd[0] < b.x + b.w && hd[1] > b.y && hd[1] < b.y + b.h), `${name}: nhãn "${b.text}" che đầu`);
    }
  }
});

test('nhãn không che khớp, cung góc hay điểm mà các nhãn đang chỉ vào', () => {
  for (const { def, fr, name } of frames) {
    for (const [size, o] of SIZES) {
      const r = renderFrame(def, fr, { view: frameView(def, fr), uid: 'x', ...o });
      for (const { c, text } of r.pins) {
        for (const b of r.boxes) assert.ok(!(c[0] > b.x && c[0] < b.x + b.w && c[1] > b.y && c[1] < b.y + b.h), `${name} (hình ${size}): "${b.text}" che chỗ của "${text}"`);
      }
    }
  }
});

test('không bộ phận nào chìm dưới sàn', () => {
  for (const { def, fr, name } of frames) {
    if ((fr.view?.pitch ?? def.view?.pitch ?? 0) > 45) continue; // nhìn từ trên xuống
    const J = frameJoints(fr);
    for (const i of [0, 1]) {
      const f = footPoints(J, i);
      for (const [part, p, r] of [['mũi chân', f.toe, 1.3], ['gót', f.heel, 3], ['gối', J.K[i], 5.4], ['hông', J.H[i], 9], ['khuỷu', J.E[i], 3.8]]) {
        assert.ok(p[1] - r > -0.8, `${name}: ${part} thấp ${(p[1] - r).toFixed(1)} cm`);
      }
    }
  }
});

test('các thế giữ thăng bằng trên tay: trọng tâm nằm trên bàn tay', () => {
  const balanced = {
    tuck_para: [0], tuck_spot: [0], tuck_floor: [0], adv_tuck: [0], frog: [0], frog_lift: [2],
    lsit: [0, 1, 2], hop2: [0, 1, 2], hop: [0, 1, 2],
  };
  for (const [id, list] of Object.entries(balanced)) {
    for (const n of list) {
      const J = frameJoints(FIGS[id].frames[n]);
      const off = ME.balance(J);
      assert.ok(Math.abs(off) < 1, `${id}[${n}] lệch ${off.toFixed(1)} cm`);
    }
  }
  // Bản có chân chạm hờ: trọng tâm chỉ lùi vài cm (chân gánh rất nhẹ)
  for (const [id, n] of [['tuck_touch', 0], ['tuck_floor_touch', 0], ['tuck_chair', 0]]) {
    const off = ME.balance(frameJoints(FIGS[id].frames[n]));
    assert.ok(off <= 0.5 && off > -9, `${id} lệch ${off.toFixed(1)} cm`);
  }
});

test('planche đúng dáng: khuỷu khoá, hông ngang vai, vai vượt cổ tay; càng khó càng nghiêng', () => {
  for (const id of ['tuck_para', 'tuck_touch', 'tuck_chair', 'tuck_spot', 'tuck_floor', 'tuck_floor_touch', 'adv_tuck', 'adv_toe']) {
    const J = frameJoints(FIGS[id].frames[0]);
    assert.ok(ME.elbow(J) > 179, id);
    assert.ok(Math.abs(ME.level(J)) < 1, `${id} hông lệch ${ME.level(J)}`);
    assert.ok(ME.ahead(J) > 20, id);
  }
  const lean = (id, n = 0) => ME.lean(frameJoints(FIGS[id].frames[n]));
  assert.ok(lean('adv_tuck') > lean('tuck_floor') && lean('tuck_floor') > lean('tuck_para') - 0.1);
  // Hình "sai" của tuck: hông thấp hơn vai rõ rệt
  assert.ok(ME.level(frameJoints(FIGS.tuck_para.frames[1])) > 20);
});

test('chuyển động: các khung ở giữa vẫn hợp lệ, khuỷu không gãy ngược', () => {
  for (const [id, def] of Object.entries(FIGS)) {
    if (!def.anim) continue;
    const { path, sec, hold } = def.anim;
    assert.equal(sec.length, path.length - 1, id);
    if (hold) assert.ok(hold.length <= path.length, id);
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [def.frames[path[i - 1]], def.frames[path[i]]];
      assert.ok(a && b, id);
      for (const t of [0.25, 0.5, 0.75]) {
        const J = betweenJoints(a, b, t);
        for (const p of [...J.S, ...J.E, ...J.W, ...J.H, ...J.K, ...J.A, J.Hd]) assert.ok(p.every(Number.isFinite), `${id} t=${t}`);
        assert.doesNotMatch(renderFrame(def, b, { J, marks: 'main', uid: 'm', view: frameView(def, a) }).svg, /NaN/, id);
      }
    }
  }
});

test('hình nhỏ: có cho mọi động tác, sáng và tối', () => {
  for (const [id, def] of Object.entries(FIGS)) {
    const T = THUMB[id] || {};
    const fr = def.frames[T.f ?? 0];
    assert.ok(fr, `${id}: khung hình nhỏ`);
    for (const theme of ['light', 'dark']) {
      const svg = renderThumb(def, fr, { theme, box: T.box || null });
      assert.doesNotMatch(svg, /NaN|<text/, id);
    }
  }
});

test('giải cân bằng cho kết quả ổn định', () => {
  const fr = FIGS.tuck_para.frames[0];
  const a = solve(fr.pose, fr.rules);
  const b = solve(a, fr.rules);
  assert.ok(Math.abs(a.lean - b.lean) < 0.05);
});

// ---------- Thư viện động tác ----------

test('mỗi động tác có hình, mấu chốt, góc, cách làm, lỗi và nguồn', () => {
  assert.deepEqual([...EX_IDS].sort(), Object.keys(FIGS).sort(), 'động tác và hình khớp một – một');
  for (const [id, e] of Object.entries(EX)) {
    assert.ok(GROUPS[e.group], id);
    for (const f of ['name', 'key', 'short', 'why']) assert.ok(typeof e[f] === 'string' && e[f].length > 5 - (f === 'name' ? 2 : 0), `${id}.${f}`);
    assert.ok(e.short.length <= 52, `${id}: câu ngắn dài ${e.short.length} ký tự`);
    assert.ok(e.key.length <= 200, `${id}: mấu chốt quá dài`);
    assert.ok(e.angles.length >= 1 && e.steps.length >= 3 && e.wrong.length >= 1, id);
    for (const a of e.angles) assert.ok(a[0] && a[1] && a[2], `${id}: góc thiếu cách kiểm`);
    for (const w of e.wrong) assert.ok(w[0] && w[1], id);
    assert.ok(e.ref.length >= 1, `${id}: thiếu nguồn`);
    for (const r of e.ref) assert.ok(REFS[r], `${id}: nguồn không tồn tại ${r}`);
    for (const k of ['easier', 'harder']) if (Array.isArray(e[k])) for (const x of e[k]) assert.ok(EX[x], `${id}.${k}: ${x}`);
    for (const st of e.stages || []) assert.ok(st.name && FIGS[id].frames[st.frame], `${id}: bậc ${st.name}`);
    if (e.load) assert.ok(['kg', 'cm'].includes(e.load.unit) && e.load.step > 0 && e.load.top > 0 && e.load.label, id);
  }
  assert.equal(exByGroup().reduce((n, g) => n + g.items.length, 0), EX_IDS.length);
});

test('số độ và cm viết trong thư viện đúng bằng số đo trên hình', () => {
  let n = 0;
  for (const [id, e] of Object.entries(EX)) {
    for (const [part, value, , spec] of e.angles) {
      if (!spec) continue;
      // "góc@khung", thêm "~5" (sai số), "=0" (giá trị mong đợi) hoặc ">" (ít nhất bằng số ghi)
      const [, m, f, tol, want, least] = spec.match(/^(\w+)@(\d+)(?:~(\d+))?(?:=(-?\d+))?(>)?$/);
      const J = frameJoints(FIGS[id].frames[Number(f)]);
      const fn = m === 'shoulder' ? ME.open : ME[m];
      const got = fn(J);
      const target = want !== undefined ? Number(want) : Number(String(value).match(/\d+/)[0]);
      const limit = tol ? Number(tol) : target % 5 === 0 ? 2.6 : 1.1;
      assert.ok(least ? got >= target : Math.abs(got - target) <= limit, `${id} · ${part}: ghi ${value}, dáng đo ${got.toFixed(1)} (${spec})`);
      n++;
    }
  }
  assert.ok(n > 60, `chỉ đối chiếu ${n} số`);
});

test('câu mấu chốt nói "vai vượt cổ tay … cm" đúng với dáng', () => {
  const same = { tuck_para: [21], tuck_touch: [23], tuck_chair: [22], tuck_floor: [24], tuck_floor_touch: [26], adv_tuck: [32], adv_toe: [32], pppu: [34], pppu_para: [26, 43], lean: [15, 24, 32] };
  const frameOf = { pppu: [1], pppu_para: [0, 1], lean: [0, 1, 2] };
  for (const [id, list] of Object.entries(same)) {
    list.forEach((cm, i) => {
      assert.match(EX[id].key, new RegExp(`\\b${cm} cm`), id);
      const J = frameJoints(FIGS[id].frames[frameOf[id]?.[i] ?? 0]);
      assert.ok(Math.abs(ME.ahead(J) - cm) <= 1.1, `${id}: ${ME.ahead(J).toFixed(1)} và ${cm}`);
    });
  }
});

test('tìm động tác không cần gõ dấu', () => {
  assert.ok(searchEx('trong chuoi').includes('hs_open'));
  assert.equal(searchEx('ba lo')[0], 'row');
  assert.equal(searchEx('advanced')[0], 'adv_tuck');
  assert.equal(searchEx('').length, EX_IDS.length);
  assert.equal(searchEx('zzz').length, 0);
});
