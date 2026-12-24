// Nhận diện tàu tại sân ga: chuyến nào LÊN ĐƯỢC, chuyến nào ĐỪNG LÊN và vì sao.
// Mọi kết luận lấy từ danh sách ga dừng thật của từng chuyến, không suy từ bản đồ tuyến.

// away: ngay từ ga đang đứng đã chạy hướng khác (hướng ngược lại, hoặc tuyến khác) – khác với branch: đi chung vài ga rồi mới rẽ
export const WHY = { short: 'short', skip: 'skip', branch: 'branch', away: 'away', paid: 'paid' };

export class Trains {
  constructor({ net, tt, planner }) { this.net = net; this.tt = tt; this.pl = planner; }

  dest(trip, i) { // ga cuối ghi trên bảng/đầu tàu khi tàu rời vị trí i
    const L = this.tt.legAt(trip, i), T = this.net.terms;
    if (L.dest.length) return { ja: L.dest.map(d => T[d].ja).join('・'), en: L.dest.map(d => T[d].en).join(' / '), sta: L.dest.map(d => T[d].stop >= 0 ? this.net.sta[T[d].stop] : -1) };
    const l = this.net.lines[L.line]; if (l.loop) { const n = l.dirs[L.dir]; return { ja: n ? n[0] : '', en: n ? n[1] : '', loop: true, sta: [] }; }
    const p = this.tt.tripPat[trip], v = this.tt.nodes[this.tt.pOff[p] + this.tt.len[p] - 1]; const s = this.net.sta[v >> 1]; return { ja: this.net.meta.ja[s], en: this.net.meta.en[s], sta: [s] };
  }
  // các ga tàu đi qua kể từ vị trí i, gồm cả ga chạy thẳng: [{sta, stop: bool, line}]
  path(trip, i, to = 255) {
    const { tt, net } = this, p = tt.tripPat[trip], o = tt.pOff[p], n = Math.min(tt.len[p], to + 1), out = [];
    for (let q = i; q < n; q++) {
      const s = tt.nodes[o + q] >> 1;
      if (q > i) {
        const a = tt.nodes[o + q - 1] >> 1;
        if (net.line[a] === net.line[s]) {
          const L = net.lines[net.line[s]], d = tt.nodes[o + q] & 1 ? -1 : 1; let k = a + d, g = 0;
          if (L.loop || (s - a) * d > 0) for (; g < L.count; g++, k += d) { if (k >= L.first + L.count) k = L.first; else if (k < L.first) k = L.first + L.count - 1; if (k === s) break; out.push({ sta: net.sta[k], stop: false, line: net.line[k] }); }
        }
      }
      const last = out[out.length - 1]; if (last && last.stop && last.sta === net.sta[s]) { last.line = net.line[s]; continue; }
      out.push({ sta: net.sta[s], stop: true, line: net.line[s] });
    }
    return out;
  }

  // số sân của một chuyến tại vị trí i: {nums, alt, status} — status: 2 hai nguồn khớp, 1 một nguồn, 0 hai nguồn lệch nhau
  platform(trip, i) {
    const { tt, net } = this, p = tt.tripPat[trip], o = tt.pOff[p], v = tt.nodes[o + i], e = net.meta.plat[v];
    if (i + 1 < tt.len[p] && net.sta[tt.nodes[o + i + 1] >> 1] === net.sta[v >> 1]) { const x = this.platform(trip, i + 1); if (x) return x; } // ga giáp ranh: tàu đứng ở sân của lần ghi sau (Network.join)
    if (!e) return null;
    const [status, all] = e, rows = all.filter(r => !(r[2] & 8)); if (!rows.length) return null; const L = tt.legAt(trip, i), ty = net.types[L.type], paid = ty.paid || /特急/.test(ty.ja), start = i === 0 || (i === 1 && net.sta[tt.nodes[o] >> 1] === net.sta[v >> 1]);
    if (rows.length === 1) return { nums: rows[0][0], alt: [], status, area: rows[0][4] || '' };
    const fut = new Set(); for (let q = i + 1; q < tt.len[p]; q++) fut.add(net.sta[tt.nodes[o + q] >> 1]); for (const s of this.dest(trip, i).sta) if (s >= 0) fut.add(s);
    let C = rows.map(r => { const f = r[2] || 0; return { n: r[0], f, ar: r[4] || '', fr: r[5], m: r[1].length ? r[1].filter(s => fut.has(s)).length / r[1].length : -0.01, ty: r[3] || '' }; });
    const keep = g => { const x = C.filter(g); if (x.length) C = x; };
    keep(c => paid && ty.paid ? c.f & 2 : !(c.f & 2)); const some = C.filter(c => (c.f & 5) === 5); // "một số tàu xuất phát tại đây dùng sân 2": không có sân nào ghi hẳn cho tàu xuất phát thì sân thường vẫn là chính
    if (start && some.length && !C.some(c => (c.f & 5) === 1)) keep(c => !(c.f & 1) || some.includes(c)); else keep(c => start ? c.f & 1 : !(c.f & 1));
    if (C.some(c => c.fr)) { // cùng tuyến cùng hướng nhưng tàu từ hai ngả vào hai sân khác nhau (練馬, 代々木上原, 大宮…): xem ga dừng ngay trước
      let q = i - 1; while (q >= 0 && net.sta[tt.nodes[o + q] >> 1] === net.sta[v >> 1]) q--; const from = q >= 0 ? net.sta[tt.nodes[o + q] >> 1] : -1;
      const hit = C.filter(c => c.fr?.includes(from)); if (hit.length) C = hit; else keep(c => !c.fr);
    }
    if (C.some(c => c.ty)) { // so cả chữ: 急行 không phải 快速急行
      const say = x => x.split(/[■□\/・、\s()（）「」]+/), slow = /^(普通|各駅停車)$/.test(ty.ja); keep(c => !c.ty || say(c.ty).some(x => x === ty.ja || (slow && /^(普通|各駅停車|各停)$/.test(x))));
    }
    for (const c of C) if (c.ty.includes(ty.ja + '(一部')) c.f |= 4; // "■急行(一部列車)"
    if (C.some(c => c.m > 0)) C = C.filter(c => c.m > 0); // bỏ sân chỉ ghi những nơi tàu này không tới; bảng ghi nhiều hay ít ga đến thì không nói lên điều gì (西新井, 品川)
    const main = C.filter(c => !(c.f & 4)), pick = main.length ? main : C, nums = [...new Set(pick.flatMap(c => c.n))].sort((a, b) => a - b), alt = [...new Set(C.flatMap(c => c.n))].filter(x => !nums.includes(x));
    return { nums, alt, status, area: pick.every(c => c.ar === pick[0].ar) ? pick[0].ar : '' };
  }

  /* Số sân lúc XUỐNG tàu ở vị trí j. Tàu còn chạy tiếp thì là sân nó rời ga. Tàu hết ở đây thì khác: nó hay vào sân riêng (大崎: 山手線 hết ở sân 2, 4; đi tiếp ở sân 1, 3),
     bảng のりば lại chỉ ghi sân để LÊN tàu, nên chỉ nói khi biết: có ghi sân dành cho tàu hết ở đây (cờ 8); hoặc cả tuyến kết thúc ở ga này – khi đó gộp thêm các sân
     mà tàu chiều ngược lại xuất phát. Còn lại trả null: không biết thì không nói. */
  arrival(trip, j) {
    const { tt, net } = this, p = tt.tripPat[trip], o = tt.pOff[p], v = tt.nodes[o + j]; if (j < tt.len[p] - 1) return this.platform(trip, j);
    const e = net.meta.plat[v], back = net.meta.plat[v ^ 1]?.[1].filter(r => !(r[2] & 10)) || [], rev = back.some(r => !r[5]) ? back.filter(r => !r[5]) : back, own = e?.[1].filter(r => r[2] & 8); if (own?.length) return { nums: [...new Set(own.flatMap(r => r[0]))], alt: [], status: 1, area: this.net.area(v) };
    if (!this._go) { this._go = new Uint8Array(net.nNodes); for (let q = 0; q < tt.P; q++) for (let i = tt.pOff[q], z = i + tt.len[q] - 1; i < z; i++) if (net.sta[tt.nodes[i] >> 1] !== net.sta[tt.nodes[i + 1] >> 1]) this._go[tt.nodes[i]] = 1; }
    const P = this._go[v] ? null : this.platform(trip, j); if (!P) return null;
    const has = [...P.nums, ...P.alt], num = R => [...new Set(R.flatMap(r => r[0]))].sort((a, b) => a - b), S = rev.filter(r => (r[2] & 5) === 1), M = rev.filter(r => !(r[2] & 4)), B = num(S.length ? S : M.length ? M : rev); if (!B.some(x => has.includes(x))) return net.virt[net.sta[v >> 1]].some(w => net.orig[w] === v) ? null : P;
    if (S.length) return { ...P, nums: B, alt: num(rev.filter(r => (r[2] & 5) === 5)).filter(x => !B.includes(x)) }; const nums = [...new Set([...P.nums, ...B])].sort((a, b) => a - b); return nums.length > Math.max(3, P.nums.length) ? null : { ...P, nums, alt: P.alt.filter(x => !nums.includes(x)) };
  }

  // hai lượt trong dữ liệu cùng rời một ga một lúc: rẽ khác nhau ở ga nào (tàu tách đôi)? null = lượt này chỉ là phần đầu của lượt kia (vẫn một đoàn tàu)
  fork(a, i, b, k) {
    const { tt, net } = this, pa = tt.tripPat[a], pb = tt.tripPat[b], oa = tt.pOff[pa], ob = tt.pOff[pb], st = (o, q) => net.sta[tt.nodes[o + q] >> 1]; let at = st(oa, i);
    for (;;) { i++; k++; while (i < tt.len[pa] && st(oa, i) === at) i++; while (k < tt.len[pb] && st(ob, k) === at) k++; if (i >= tt.len[pa] || k >= tt.len[pb]) return null; if (st(oa, i) !== st(ob, k)) return at; at = st(oa, i); }
  }
  // chuyến của khách có tách đôi trước khi tới ga xuống không: {at: ga tách, end: ga cuối của nửa cần ngồi}
  split(ride, day) {
    const { tt, net } = this, v = tt.nodes[tt.pOff[ride.p] + ride.i], dep = tt.times(ride.id)[2 * ride.i + 1], L = tt.legAt(ride.id, ride.i), on = new Set(this.path(ride.id, ride.i, ride.j - 1).map(x => x.sta));
    for (let x = tt.nOff[v]; x < tt.nOff[v + 1]; x++) {
      const p = tt.nPat[x], i = tt.nPos[x], n = tt.len[p]; if (i >= n - 1) continue;
      for (let q = day.tStart[p]; q < day.tStart[p + 1]; q++) {
        const id = day.ids[q]; if (id === ride.id || day.dep[day.base[p] + (q - day.tStart[p]) * n + i] !== dep) continue; const M = tt.legAt(id, i); if (M.line !== L.line || M.type !== L.type || M.dest.join() !== L.dest.join()) continue;
        const at = this.fork(ride.id, ride.i, id, i); if (at !== null && on.has(at)) return { at, end: net.sta[tt.nodes[tt.pOff[ride.p] + tt.len[ride.p] - 1] >> 1] };
      }
    }
    return null;
  }
  // sang tuyến khác tàu có thể đổi loại (直通先の種別): tuyến và loại tàu trên đoạn có ga B, nếu khác lúc lên
  as(trip, i, line, pos) { const { tt } = this, L = tt.legAt(trip, i), d = tt.desc[tt.pk.desc[trip]], l = pos != null ? tt.legAt(trip, pos) : d.find(x => x.line === line && x.i0 >= L.i0) || L; return l.type !== L.type || l.line !== L.line ? { line: l.line, type: l.type, same: l.type === L.type } : null; }

  /* Phân loại một chuyến tại vị trí i với đích là ga B. vp: đường đi của chuyến mẫu tới B */
  judge(trip, i, B, vp, allowPaid) {
    const { tt, net } = this, p = tt.tripPat[trip], o = tt.pOff[p], n = tt.len[p];
    for (let j = i + 1; j < n; j++) if (net.sta[tt.nodes[o + j] >> 1] === B) { const paid = tt.desc[tt.pk.desc[trip]].some(l => l.i0 <= j && net.types[l.type].paid); return paid && !allowPaid ? { ok: false, why: WHY.paid, j } : { ok: true, j, as: this.as(trip, i, 0, j - 1) }; }
    const path = this.path(trip, i), by = path.find(x => x.sta === B); if (by) return { ok: false, why: WHY.skip, at: B, as: this.as(trip, i, by.line) };
    const on = new Set(vp.map(x => x.sta)), end = path[path.length - 1].sta; if (on.has(end)) return { ok: false, why: WHY.short, at: end };
    let y = 0, line = path[0].line; for (let q = 0; q < path.length; q++) if (on.has(path[q].sta)) y = q; else { line = path[q].line; break; }
    const at = path[y].sta, k = vp.findIndex(x => x.sta === at); return { ok: false, why: y ? WHY.branch : WHY.away, at, toLine: line === vp[k].line || line === vp[k + 1]?.line ? null : line }; // rẽ mà vẫn cùng tên tuyến thì không nói "rẽ sang tuyến"
  }

  /* Bảng tàu cho chặng k của hành trình j.
     Trả {valid:[nhóm], invalid:[nhóm], board:[từng chuyến theo giờ], platforms, …} */
  board(ctx, j, k, { from = null, span = 100, limit = 40 } = {}) {
    const { tt, net, pl } = this, [a, b] = j.pairs[k], ride = j.rides[k], day = tt.day(ctx.sd.bit, true), A = net.sta[a >> 1], B = net.sta[b >> 1];
    const vp = this.path(ride.id, ride.i, ride.j), P0 = this.platform(ride.id, ride.i), nums = new Set(P0 ? [...P0.nums, ...P0.alt] : []);
    // các nút cùng sân: cùng tuyến cùng hướng, hoặc cùng hãng và trùng số sân
    const V = new Set(pl.twins(a)); V.add(a); const op = v => net.lines[net.line[v >> 1]].op;
    for (const s of net.staStops[A]) for (const v of [s * 2, s * 2 + 1]) {
      const e = net.meta.plat[v]; if (!e || !nums.size) continue; const near = (op(v) === op(a) || pl.twins(a).some(x => op(x) === op(v))) && net.sameSpot(s, a >> 1) && (!P0.area || !net.area(v) || net.area(v) === P0.area);
      if (near && e[1].some(r => !(r[2] & 8) && r[0].some(x => nums.has(x)))) V.add(v);
    }
    const t0 = from ?? (k ? j.rides[k - 1].arr + j.links[k - 1].min : ride.dep), // từ lúc hành khách có mặt ở sân
       seen = new Map(), all = [];
    for (const v of V) for (let x = tt.nOff[v]; x < tt.nOff[v + 1]; x++) {
      const p = tt.nPat[x], i = tt.nPos[x], n = tt.len[p]; if (i >= n - 1) continue;
      if (net.sta[tt.nodes[tt.pOff[p] + i + 1] >> 1] === A && i + 1 < n - 1) continue; // ga giáp ranh lặp: tính ở sự kiện sau
      if (net.sta[tt.nodes[tt.pOff[p] + i + 1] >> 1] === A) continue;
      for (let q = day.tStart[p]; q < day.tStart[p + 1]; q++) { const id = day.ids[q]; all.push([day.dep[day.base[p] + (q - day.tStart[p]) * n + i], id, i, v]); }
    }
    all.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const memo = new Map(), rows = [];
    for (const [dep, id, i, v] of all) {
      const L = tt.legAt(id, i), D = this.dest(id, i), pf = this.platform(id, i), pk = pf ? pf.nums.join(',') : '';
      const kk = tt.tripPat[id] * 256 + i + '|' + tt.pk.desc[id]; let g = memo.get(kk); if (!g) memo.set(kk, g = this.judge(id, i, B, vp, ctx.o.paid));
      if (nums.size && pf && !pf.nums.some(x => nums.has(x)) && !pf.alt.some(x => nums.has(x)) && !g.ok) continue; // tàu không đỗ ở sân này
      const u = `${dep}|${L.line}|${L.type}|${D.ja}|${pk}`, old = seen.get(u); if (old && (old.ok || !g.ok)) { old.mine ||= id === ride.id; if (old.ok && !g.ok) old.split ??= this.fork(old.id, old.i, id, i); continue; }
      // một đoàn tàu có thể ghi thành hai lượt (tàu vòng, tàu tách đôi): có lượt tới được thì chuyến đó lên được
      const row = { mine: id === ride.id || !!old?.mine, split: old ? this.fork(id, i, old.id, old.i) : null,  dep, id, i, line: L.line, type: L.type, dest: D.ja, destEn: D.en, name: tt.names[L.name] || '', pf, ...g, arr: g.ok ? tt.times(id)[2 * g.j] : null };
      if (old) rows[rows.indexOf(old)] = row; else rows.push(row); seen.set(u, row);
    }
    // cùng chữ trên bảng mà có chuyến tới được, có chuyến không: tách nhóm theo loại tàu về sau và báo phải nhìn đúng giờ
    const sign = r => `${r.type}|${r.dest}|${r.line}`, can = new Set(rows.filter(r => r.ok).map(sign)), mixed = new Set(rows.filter(r => !r.ok && can.has(sign(r))).map(sign));
    const group = ok => { const G = new Map(); for (const r of rows) if (r.ok === ok) { const mix = mixed.has(sign(r)), key = `${sign(r)}|${ok ? '' : r.why + r.at}|${mix && r.as ? r.as.type + '/' + r.as.line : ''}`; let g = G.get(key); if (!g) G.set(key, g = { mine: false, line: r.line, type: r.type, dest: r.dest, destEn: r.destEn, why: r.why, at: r.at, toLine: r.toLine ?? null, mixed: mix, as: mix ? r.as || null : null, split: r.split ?? null, plats: new Set(), times: [], ids: [] }); r.pf?.nums.forEach(x => g.plats.add(x)); g.times.push(r.dep); g.ids.push(r.id); g.mine ||= r.mine; } return [...G.values()].map(g => ({ ...g, plats: [...g.plats].sort((x, y) => x - y), next: g.times.filter(t => t >= t0 && t <= t0 + span).slice(0, 5), first: g.times[0], last: g.times[g.times.length - 1], count: g.times.length })); };
    const own = g => g.mine, soon = (x, y) => own(y) - own(x) || (y.next.length > 0) - (x.next.length > 0) || y.count - x.count;
    const board = rows.filter(r => r.dep >= t0 && r.dep <= t0 + span).slice(0, limit);
    return { from: A, to: B, platform: P0, nodes: [...V], valid: group(true).sort(soon).map(g => ({ ...g, own: own(g) })), invalid: group(false).sort(soon), board };
  }
  /* Tên chạy suốt mà bảng ở ga ghi thay cho tên tuyến: tàu 高崎線・宇都宮線・常磐線 đi thẳng 上野–東京 là 上野東京ライン (đứng ở 上野 đi 品川 thì không có bảng nào ghi 高崎線).
     Chỉ khi đoạn đó còn ở phía trước. */
  sign(ride) {
    const { tt, net } = this, o = tt.pOff[ride.p], [U, T] = this._ut ||= ['JR-East.Takasaki.Ueno', 'JR-East.Takasaki.Tokyo'].map(x => net.sta[net.stopIx.get(x)]); if (U === undefined || T === undefined) return null;
    const joban = net.lines[tt.legAt(ride.id, ride.i).line].id === 'JR-East.JobanRapid'; // tàu 常磐線 đã qua 上野, chạy 東京–品川: chữ trên tàu vẫn là 上野東京ライン
    for (let q = joban ? 0 : ride.i; q + 1 < tt.len[ride.p]; q++) { const a = net.sta[tt.nodes[o + q] >> 1], b = net.sta[tt.nodes[o + q + 1] >> 1]; if ((a === U && b === T && (q >= ride.i || joban)) || (a === T && b === U && q >= ride.i)) return { ja: '上野東京ライン', en: 'Ueno-Tokyo Line' }; } return null;
  }
  // tàu đổi tên tuyến/hãng giữa đường mà khách vẫn ngồi yên: [{sta, line, type, dest}]
  through(ride) {
    const d = this.tt.desc[this.tt.pk.desc[ride.id]], out = []; let prev = this.tt.legAt(ride.id, ride.i);
    for (const l of d) if (l.i0 > ride.i && l.i0 < ride.j) { if (l.line !== prev.line || l.type !== prev.type) out.push({ sta: this.net.sta[this.tt.nodes[this.tt.pOff[ride.p] + l.i0] >> 1], line: l.line, type: l.type, pos: l.i0, sameLine: l.line === prev.line }); prev = l; }
    return out;
  }
}
