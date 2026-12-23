// Nhận diện tàu tại sân ga: chuyến nào LÊN ĐƯỢC, chuyến nào ĐỪNG LÊN và vì sao.
// Mọi kết luận lấy từ danh sách ga dừng thật của từng chuyến, không suy từ bản đồ tuyến.

export const WHY = { short: 'short', skip: 'skip', branch: 'branch', paid: 'paid' };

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
    const { tt, net } = this, p = tt.tripPat[trip], o = tt.pOff[p], v = tt.nodes[o + i], e = net.meta.plat[v]; if (!e) return null;
    const [status, rows] = e, L = tt.legAt(trip, i), ty = net.types[L.type], paid = ty.paid || /特急/.test(ty.ja), start = i === 0 || (i === 1 && net.sta[tt.nodes[o] >> 1] === net.sta[v >> 1]);
    if (rows.length === 1) return { nums: rows[0][0], alt: [], status };
    const fut = new Set(); for (let q = i + 1; q < tt.len[p]; q++) fut.add(net.sta[tt.nodes[o + q] >> 1]); for (const s of this.dest(trip, i).sta) if (s >= 0) fut.add(s);
    let C = rows.map(r => { const f = r[2] || 0; return { n: r[0], f, m: r[1].length ? r[1].filter(s => fut.has(s)).length / r[1].length : -0.01, ty: r[3] || '' }; });
    const keep = g => { const x = C.filter(g); if (x.length) C = x; };
    keep(c => paid && ty.paid ? c.f & 2 : !(c.f & 2)); keep(c => start ? c.f & 1 : !(c.f & 1));
    if (C.some(c => c.ty)) keep(c => !c.ty || c.ty.includes(ty.ja) || (/^(普通|各駅停車)$/.test(ty.ja) && /普通|各駅停車|各停/.test(c.ty)));
    const top = Math.max(...C.map(c => c.m)); if (top > 0) C = C.filter(c => c.m >= top - .001);
    const main = C.filter(c => !(c.f & 4)), pick = main.length ? main : C, nums = [...new Set(pick.flatMap(c => c.n))].sort((a, b) => a - b), alt = [...new Set(C.flatMap(c => c.n))].filter(x => !nums.includes(x));
    return { nums, alt, status };
  }

  /* Phân loại một chuyến tại vị trí i với đích là ga B. vp: đường đi của chuyến mẫu tới B */
  judge(trip, i, B, vp, allowPaid) {
    const { tt, net } = this, p = tt.tripPat[trip], o = tt.pOff[p], n = tt.len[p];
    for (let j = i + 1; j < n; j++) if (net.sta[tt.nodes[o + j] >> 1] === B) { const paid = tt.desc[tt.pk.desc[trip]].some(l => l.i0 <= j && net.types[l.type].paid); return paid && !allowPaid ? { ok: false, why: WHY.paid, j } : { ok: true, j }; }
    const path = this.path(trip, i); if (path.some(x => x.sta === B)) return { ok: false, why: WHY.skip, at: B };
    const on = new Set(vp.map(x => x.sta)), end = path[path.length - 1].sta; if (on.has(end)) return { ok: false, why: WHY.short, at: end };
    let y = path[0].sta, line = path[0].line; for (const x of path) { if (on.has(x.sta)) y = x.sta; else { line = x.line; break; } }
    return { ok: false, why: WHY.branch, at: y, toLine: line };
  }

  /* Bảng tàu cho chặng k của hành trình j.
     Trả {valid:[nhóm], invalid:[nhóm], board:[từng chuyến theo giờ], platforms, …} */
  board(ctx, j, k, { from = null, span = 100, limit = 40 } = {}) {
    const { tt, net, pl } = this, [a, b] = j.pairs[k], ride = j.rides[k], day = tt.day(ctx.sd.bit, true), A = net.sta[a >> 1], B = net.sta[b >> 1];
    const vp = this.path(ride.id, ride.i, ride.j), P0 = this.platform(ride.id, ride.i), nums = new Set(P0 ? [...P0.nums, ...P0.alt] : []);
    // các nút cùng sân: cùng tuyến cùng hướng, hoặc cùng hãng và trùng số sân
    const V = new Set(pl.twins(a)); V.add(a); const op = v => net.lines[net.line[v >> 1]].op;
    for (const s of net.staStops[A]) for (const v of [s * 2, s * 2 + 1]) {
      const e = net.meta.plat[v]; if (!e || !nums.size) continue; const near = op(v) === op(a) || [...pl.twins(a)].some(x => op(x) === op(v));
      if (near && e[1].some(r => r[0].some(x => nums.has(x)))) V.add(v);
    }
    const t0 = from ?? (k ? j.rides[k - 1].arr + j.links[k - 1].min : ride.dep), // từ lúc hành khách có mặt ở sân
       seen = new Set(), all = [];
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
      const u = `${dep}|${L.line}|${L.type}|${D.ja}|${pk}`; if (seen.has(u)) continue; seen.add(u);
      rows.push({ dep, id, i, line: L.line, type: L.type, dest: D.ja, destEn: D.en, name: tt.names[L.name] || '', pf, ...g, arr: g.ok ? tt.times(id)[2 * g.j] : null });
    }
    const group = ok => { const G = new Map(); for (const r of rows) if (r.ok === ok) { const key = `${r.type}|${r.dest}|${r.line}|${ok ? '' : r.why + r.at}`; let g = G.get(key); if (!g) G.set(key, g = { line: r.line, type: r.type, dest: r.dest, destEn: r.destEn, why: r.why, at: r.at, toLine: r.toLine ?? null, plats: new Set(), times: [], ids: [] }); r.pf?.nums.forEach(x => g.plats.add(x)); g.times.push(r.dep); g.ids.push(r.id); } return [...G.values()].map(g => ({ ...g, plats: [...g.plats].sort((x, y) => x - y), next: g.times.filter(t => t >= t0 && t <= t0 + span).slice(0, 5), first: g.times[0], last: g.times[g.times.length - 1], count: g.times.length })); };
    const own = g => g.ids.includes(ride.id), soon = (x, y) => own(y) - own(x) || (y.next.length > 0) - (x.next.length > 0) || y.count - x.count;
    const board = rows.filter(r => r.dep >= t0 && r.dep <= t0 + span).slice(0, limit);
    return { from: A, to: B, platform: P0, nodes: [...V], valid: group(true).sort(soon).map(g => ({ ...g, own: own(g) })), invalid: group(false).sort(soon), board };
  }
  // tàu đổi tên tuyến/hãng giữa đường mà khách vẫn ngồi yên: [{sta, line, type, dest}]
  through(ride) {
    const d = this.tt.desc[this.tt.pk.desc[ride.id]], out = []; let prev = this.tt.legAt(ride.id, ride.i);
    for (const l of d) if (l.i0 > ride.i && l.i0 < ride.j) { if (l.line !== prev.line || l.type !== prev.type) out.push({ sta: this.net.sta[this.tt.nodes[this.tt.pOff[ride.p] + l.i0] >> 1], line: l.line, type: l.type, pos: l.i0, sameLine: l.line === prev.line }); prev = l; }
    return out;
  }
}
