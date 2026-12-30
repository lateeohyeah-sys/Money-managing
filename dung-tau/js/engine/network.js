// Ga, tuyến, đường đổi tàu, sân ga, lối ra. Dữ liệu tĩnh, dùng chung cho mọi lần tìm.
export const kmh = v => v * 1000 / 60;            // km/h → m/phút
const RAD = Math.PI / 180;
export function meters(la1, lo1, la2, lo2) {
  const x = (lo2 - lo1) * RAD * Math.cos((la1 + la2) / 2 * RAD), y = (la2 - la1) * RAD;
  return Math.sqrt(x * x + y * y) * 6371008.8;
}
export const street = m => Math.round(m * (1.17 + 40 / (m + 400))); // mét đường bộ khi chỉ biết đường chim bay (đo trên 600.000 cặp ga–quán); chỉ dùng ở chỗ bảng đi bộ (WALK) không có số
/* Bảng đi bộ (data/walk.bin.gz, pipeline/build_walk.mjs): quanh mỗi ga có hai lưới ô vuông, mỗi ô ghi đường đi bộ thật dài gấp mấy lần đường chim bay
   (qua cầu, vòng đường ray, vòng công viên…). Ô số 15: không có đường nào trong ô. */
export const WALK = { ratio: [1, 1.12, 1.25, 1.4, 1.6, 1.85, 2.2, 2.7, 3.5, 5, 7.5], half: 10, cells: [100, 250], none: 15, near: 40, gate: { cell: 100, half: 8, near: 25 } };
/* Đổi sang một GA KHÁC là phải ra cổng, tìm đường, rồi vào cổng ga kia, dù nguồn gộp hai ga vào một khu (銀座一丁目 và 銀座, 京成船橋 và 船橋).
   Dấu hiệu: hai ga khác tên. JOINED: khác tên mà đi thẳng trong nhà, qua cổng nối là tới. STREET: cùng tên mà phải ra tận ngoài đường; [tên, tuyến đứng riêng] (蔵前: 大江戸線 và 浅草線 cách nhau 5–6 phút trên mặt đất). */
const JOINED = [['赤坂見附', '永田町'], ['国会議事堂前', '溜池山王'], ['後楽園', '春日'], ['浜松町', 'モノレール浜松町'], ['幕張本郷', '京成幕張本郷'], ['勝田台', '東葉勝田台'], ['京王永山', '小田急永山'], ['京王多摩センター', '小田急多摩センター'], ['羽田空港第1ターミナル', '羽田空港第1・第2ターミナル'], ['羽田空港第2ターミナル', '羽田空港第1・第2ターミナル']].map(p => p.sort().join('|'));
const STREET = [['蔵前', 'Toei.Oedo'], ['両国', 'Toei.Oedo'], ['本郷三丁目', 'Toei.Oedo'], ['中井', 'Toei.Oedo'], ['水道橋', 'Toei.Mita'], ['浅草橋', 'Toei.Asakusa'], ['秋葉原', 'TokyoMetro.Hibiya'], ['御茶ノ水', 'TokyoMetro.Marunouchi'], ['浜川崎', 'JR-East.NambuBranch'],
  ['早稲田', 'Toei.Arakawa'], ['浅草', 'MIR.TsukubaExpress'], ['弘明寺', 'Keikyu.Main'], ['天王洲アイル', 'TokyoMonorail.HanedaAirport']]; // hàng này còn cách nhau 250–700 m
// cùng hãng, cùng tên, nhưng giữa hai tuyến phải ra cổng rồi vào lại (trang のりかえ時間の注意事項 của Tokyo Metro)
const REGATE = [['上野', 'Ginza', 'Hibiya'], ['三越前', 'Ginza', 'Hanzomon'], ['渋谷', 'Ginza', 'Hanzomon'], ['渋谷', 'Ginza', 'Fukutoshin']].map(([n, a, b]) => [n, 'TokyoMetro.' + a, 'TokyoMetro.' + b]);
/* Cửa ra do chính cửa hàng chỉ trên trang của họ: [ga, vĩ độ, kinh độ, cửa]. Hai cửa cách nơi đến bằng nhau mà nằm hai bên một đường lớn thì số mét không phân biệt được.
   れんず屋 曙橋店 (lensya.com/top/shops/akobono2): A1 ở vỉa hè phía nam 靖国通り, tiệm ở phía bắc. */
const SHOWN = [['曙橋', 35.69374, 139.71843, 'A2']];
const plain = s => s.normalize('NFKC').replace(/[〈(<].*/, '').replace(/[ケヵ]/g, 'ヶ');
const OPEN = /^(?!.*(正面|連絡))[^0-9A-Za-z]+口$/;     // 東口, 北口…: tên chung của cả ga, hãng nào cũng gọi vậy
export const local = (la, lo, la0, lo0) => [(lo - lo0) * Math.cos(la0 * Math.PI / 180) * 111320, (la - la0) * 110950];

export class Network {
  constructor(pk) {
    this.pk = pk; const m = this.meta = pk.meta;
    this.nStops = pk.pSta.length; this.nNodes = this.nStops * 2; this.nSta = pk.sLat.length;
    this.sta = pk.pSta; this.line = pk.pLine; this.sLat = pk.sLat; this.sLon = pk.sLon; this.cx = pk.sCx;
    this.lines = m.lines.map(([id, op, ja, en, color, code, asc, desc, upd, first, count, loop]) => ({ id, op, ja, en, color, code, dirs: [asc, desc], upd, first, count, loop }));
    this.ops = m.ops.map(([id, ja, en]) => ({ id, ja, en })); this.types = m.types.map(([id, ja, en, paid]) => ({ id, ja, en, paid: !!paid }));
    this.terms = m.terms.map(([ja, en, stop]) => ({ ja, en, stop }));
    this.lineIx = new Map(this.lines.map((l, i) => [l.id, i]));
    this.stopId = i => this.lines[this.line[i]].id + '.' + m.ids[i];
    this.stopIx = new Map(Array.from({ length: this.nStops }, (_, i) => [this.stopId(i), i]));
    this.staStops = Array.from({ length: this.nSta }, () => []); for (let i = 0; i < this.nStops; i++) this.staStops[this.sta[i]].push(i);
    this.cxStops = new Map(); for (let i = 0; i < this.nStops; i++) { const c = this.cx[this.sta[i]]; (this.cxStops.get(c) || this.cxStops.set(c, []).get(c)).push(i); }
    // đổi tàu trong khu ga: danh sách kề theo ga×tuyến
    const n = this.nStops, off = new Uint32Array(n + 1); for (const a of pk.xA) off[a + 1]++; for (let i = 0; i < n; i++) off[i + 1] += off[i];
    this.xOff = off; const at = off.slice(); this.xTo = new Uint16Array(pk.xA.length); this.xMin = new Uint8Array(pk.xA.length);
    for (let i = 0; i < pk.xA.length; i++) { const k = at[pk.xA[i]]++; this.xTo[k] = pk.xB[i]; this.xMin[k] = pk.xM[i]; }
    this.near = new Map(); for (let i = 0; i < pk.nA.length; i++) this.near.set(pk.nA[i] * 65536 + pk.nB[i], pk.nK[i]);
    // hai số sân nằm ở hai mép của cùng một thềm (chỉ khi nguồn nói vậy)
    this.island = (stop, x, y) => !!m.isl[stop]?.some(p => p.includes(String(x)) && p.includes(String(y)));
    // khu sân của từng nút (地下ホーム, 京葉地下ホーム…), '' nếu nguồn không chia khu
    this.area = v => m.plat[v]?.[1].find(r => r[4])?.[4] || '';
    // hai ga×tuyến nằm đúng một chỗ trong nguồn (chung sân được); khác chỗ thì trùng số sân cũng là sân khác
    this.sameSpot = (a, b) => a === b || meters(pk.pLat[a], pk.pLon[a], pk.pLat[b], pk.pLon[b]) < 10;
    // lưới ga theo toạ độ (ô ~1,1 km)
    this.grid = new Map(); for (let i = 0; i < this.nSta; i++) { const k = this.cell(this.sLat[i], this.sLon[i]); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(i); }
    // exits: cửa đánh số. own: ga×tuyến → các cửa đánh số của chính nó (số cửa của Metro không phải số cửa của JR). side: cửa của những tuyến không có danh sách đánh số; không biết tên thì label rỗng.
    const E = Array.from(pk.eSta, (s, i) => ({ label: m.exits[i] === '出口' ? '' : m.exits[i], lat: pk.eLat[i], lon: pk.eLon[i] })), lift = i => /^EV/.test(m.exits[i]); this.exits = this.staStops.map(() => []); E.forEach((e, i) => { if (!lift(i)) this.exits[pk.eSta[i]].push(e); });
    this.own = Array.from({ length: this.nStops }, (_, v) => { const L = m.own?.[v]?.filter(i => !lift(i)); return L?.length ? L.map(i => E[i]) : undefined; }); this.side = this.staStops.map(() => []); pk.gSta?.forEach((s, i) => this.side[s].push({ label: m.gates[i], lat: pk.gLat[i], lon: pk.gLon[i], ops: m.gop[i] }));
  }
  // từ ga×tuyến a sang ga×tuyến b có phải ra khỏi ga để tìm một ga khác không (xem JOINED, STREET)
  other(a, b) {
    const M = this._ot ||= new Map(), k = a < b ? a * 65536 + b : b * 65536 + a; let r = M.get(k); if (r !== undefined) return r;
    const [x, y] = [a, b].map(s => plain(this.meta.ja[this.sta[s]])), [p, q] = [a, b].map(s => this.lines[this.line[s]].id);
    r = this.cx[this.sta[a]] !== this.cx[this.sta[b]] || (x !== y ? !JOINED.includes([x, y].sort().join('|')) : STREET.some(([n, l]) => n === x && (p === l) !== (q === l))); M.set(k, r); return r;
  }
  regate(a, b) { const n = plain(this.meta.ja[this.sta[a]]), [p, q] = [a, b].map(s => this.lines[this.line[s]].id); return REGATE.some(([m, x, y]) => m === n && (p === x && q === y || p === y && q === x)); }
  // đi bộ ngoài đường giữa chỗ đứng tàu của hai ga×tuyến, mét
  between(a, b) { const P = this.spot || { lat: this.pk.pLat, lon: this.pk.pLon }; return street(meters(P.lat[a], P.lon[a], P.lat[b], P.lon[b])); }
  // tuyến này đứng riêng một chỗ, cách ga cùng tên của các tuyến khác bao nhiêu mét (0: không, hoặc ngay sát bên)
  alone(s) { let m = Infinity; for (const t of this.staStops[this.sta[s]]) if (t !== s && this.alive.has(this.sta[t])) { if (!this.other(s, t)) { if (this.line[t] !== this.line[s]) return 0; } else m = Math.min(m, this.between(s, t)); } return m < Infinity && m >= 250 ? m : 0; }
  /* Ở ga giáp ranh, một đoàn tàu chạy suốt được ghi hai lần liền nhau: vào ga với tên tuyến cũ (nút a), rời ga với tên tuyến mới (nút b), nhưng nó chỉ
     đứng ở MỘT sân, là sân của b. Người xuống ở đó vì vậy bước ra sân của b (北千住: tàu Tōbu chạy sang Hibiya đứng ở sân 6–7 trên tầng 3, không phải sân
     3–4 ở tầng trệt), còn vé thì vẫn tính theo hãng của a. Bộ tìm đường dùng một nút riêng cho lần ghi đầu: tuyến, hãng và vé của a (orig), chỗ đứng của b (phys).
     tt.nodes giữ nguyên để hiển thị; tt.run là bản dành cho bộ tìm đường. */
  join(tt) {
    const at = Uint16Array.from(tt.nodes), W = new Map(), st = q => this.sta[tt.nodes[q] >> 1];
    this.ends = new Set(); this.alive = new Set(); for (let p = 0; p < tt.P; p++) { const o = tt.pOff[p], e = o + tt.len[p] - 1; this.ends.add(st(o)); this.ends.add(st(e)); for (let q = o; q <= e; q++) this.alive.add(st(q)); }
    this.crowd = new Map(); for (const s of this.alive) this.crowd.set(this.cx[s], (this.crowd.get(this.cx[s]) || 0) + 1);
    for (let p = 0; p < tt.P; p++) for (let o = tt.pOff[p], e = o + tt.len[p] - 1, q = o; q < e; q++) {
      let z = q; while (z < e && st(z + 1) === st(q)) z++; if (z === q) continue; const k = tt.nodes[q] * 65536 + tt.nodes[z];
      if (!W.has(k)) W.set(k, (this.nStops + W.size) * 2 + (tt.nodes[q] & 1)); at[q] = W.get(k);
    }
    const n = this.nStops + W.size, sta = new Uint16Array(n), line = new Uint16Array(n); sta.set(this.sta); line.set(this.line); this.nAll = n * 2;
    this.orig = Uint16Array.from({ length: n * 2 }, (_, v) => v); this.phys = this.orig.slice(); this.virt = this.staStops.map(() => []); this.like = new Map();
    for (const [k, w] of W) { const a = Math.floor(k / 65536), b = k % 65536; sta[w >> 1] = sta[a >> 1]; line[w >> 1] = line[a >> 1]; this.orig[w] = a; this.phys[w] = b; this.orig[w ^ 1] = this.phys[w ^ 1] = a ^ 1; this.virt[sta[a >> 1]].push(w); (this.like.get(b) || this.like.set(b, []).get(b)).push(w); }
    this.sta = sta; this.line = line; tt.run = { nodes: at, ...tt.index(at, n * 2) };
  }
  cell(la, lo) { return Math.floor(la * 100) * 100000 + Math.floor(lo * 90); }
  // các ga trong bán kính r mét (tính tới lối ra gần nhất nếu biết lối ra)
  around(la, lo, r) {
    const out = [], n = Math.ceil((r + 500) / 1000), a = Math.floor(la * 100), b = Math.floor(lo * 90);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const s of this.grid.get((a + i) * 100000 + b + j) || []) {
      const x = this.straight(s, la, lo); if (x.m <= r) out.push({ sta: s, ...x, w: this.walk(s, la, lo, x.m) });
    }
    return out.sort((x, y) => x.w - y.w || x.sta - y.sta);
  }
  // đường chim bay từ một điểm tới ga: tới lối ra gần nhất, không biết lối ra thì tới giữa ga
  straight(s, la, lo) {
    let m = meters(la, lo, this.sLat[s], this.sLon[s]), exit = null; const E = this.exits[s];
    for (const e of E) { const q = meters(la, lo, e.lat, e.lon); if (q < m || (!exit && E.length > 2)) { m = q; exit = e; } } return { m, exit };
  }
  // số mét đi bộ thật giữa một ga và một điểm; m: đường chim bay
  walk(s, la, lo, m = this.straight(s, la, lo).m) { const r = this.ratio(s, la, lo, m); return r ? Math.round(m * r) : street(m); }
  // từ điểm p tới điểm q đi ngang qua ga s: tới cửa gần p, băng qua ga, ra cửa gần q
  through(s, p, q) { const at = e => (e ? [e.lat, e.lon] : [this.sLat[s], this.sLon[s]]), [a, b] = [p, q].map(x => this.straight(s, ...x)); return this.walk(s, ...p, a.m) + 1.2 * meters(...at(a.exit), ...at(b.exit)) + this.walk(s, ...q, b.m); }
  ratio(s, la, lo, m) {
    let r = 0; if (this.wk && m >= WALK.near) { const [x, y] = local(la, lo, this.sLat[s], this.sLon[s]), H = WALK.half, W = 2 * H + 1; for (let k = 0; k < WALK.cells.length; k++) { const c = WALK.cells[k], i = Math.round(x / c), j = Math.round(y / c); if (Math.abs(i) > H || Math.abs(j) > H) continue; const v = this.wk[k][(s * W + j + H) * W + i + H]; if (v !== WALK.none) { r = WALK.ratio[v]; break; } } }
    return r;
  }
  // các cửa có bảng đường riêng: cửa đánh số (khi ga có từ ba cửa) rồi tới cửa của JR, tư nhân
  doorsOf(s) { return this.exits[s].length > 2 ? [...this.exits[s], ...this.side[s]] : this.side[s]; }
  /* Số mét đường phố từ một điểm tới từng cửa của ga (Map cửa → mét). Mỗi cửa có bảng riêng, vì hai cửa cách nhau vài chục mét có thể nằm hai bên đường ray:
     cửa gần theo đường chim bay mà ở bên kia thì phải đi vòng. */
  gates(s, la, lo) {
    const E = this.exits[s], r = this.ratio(s, la, lo, this.straight(s, la, lo).m), G = WALK.gate, H = G.half, W = 2 * H + 1, k = this.gate ? this.gateAt[s] : -1, [x, y] = local(la, lo, this.sLat[s], this.sLon[s]), i = Math.round(x / G.cell), j = Math.round(y / G.cell), at = k < 0 || Math.abs(i) > H || Math.abs(j) > H ? -1 : (j + H) * W + i + H;
    const far = e => { const m = meters(la, lo, e.lat, e.lon); return [m, r ? m * r : street(m)]; }, out = new Map(); if (E.length < 3) for (const e of E) out.set(e, far(e)[1]);
    this.doorsOf(s).forEach((e, n) => { const [m, x] = far(e), v = at < 0 || m < G.near ? WALK.none : this.gate[(k + n) * W * W + at]; out.set(e, v !== WALK.none ? m * WALK.ratio[v] : x); }); return out;
  }
  /* Từ một điểm tới sân của từng tuyến trong ga: đường phố tới cửa + quãng đi trong ga (sân dài 200 m nên 100 m đầu không tính), chọn cửa có tổng ngắn nhất.
     Trả [ga×tuyến, số mét, cửa, số tầng quá sâu hoặc quá cao so với thường]. Ga không biết đủ cửa thì coi như có cửa ngay trên sân.
     Tuyến không có danh sách cửa đánh số (JR, tư nhân) thì ra bằng cửa của chính nó (side); cửa đánh số của hãng khác trong cùng ga chỉ dùng để ước lượng quãng đường, không bao giờ nêu tên. */
  doors(s, la, lo) {
    const E = this.exits[s], r = this.ratio(s, la, lo, this.straight(s, la, lo).m), pk = this.pk, P = this.spot || { lat: pk.pLat, lon: pk.pLon }, out = this.gates(s, la, lo), shown = SHOWN.find(([n, a, b]) => meters(la, lo, a, b) < 30 && n === plain(this.meta.ja[s]))?.[3];
    return this.staStops[s].map(v => {
      const a = P.lat[v], b = P.lon[v], own = this.own[v], sum = e => out.get(e) + Math.max(0, meters(a, b, e.lat, e.lon) - 100) * 1.2; let m = Infinity, exit = null; if ((own || E).length < 3) { const d = meters(la, lo, a, b); m = r ? d * r : street(d); }
      for (const e of own || E) { const x = sum(e); if (x < m) { m = x; exit = e; } } const told = shown && (own || E).find(e => e.label === shown); if (told) { m = sum(told); exit = told; }
      if (!own) {
        if (exit && !OPEN.test(exit.label)) exit = { ...exit, label: '' }; const op = this.lines[this.line[v]].op, L = this.side[s].filter(e => e.ops.includes(op)).map(e => [sum(e), e]).sort((p, q) => p[0] - q[0]);
        // cửa chưa rõ tên mà có cửa đã rõ tên chỉ xa hơn vài chục mét thì chỉ cửa rõ tên, để khách còn biết đường tìm bảng. Cửa của chính tuyến này được ưu tiên hơn con số ước lượng, trừ khi phải vòng thêm hơn 60 m.
        const best = L.length && (L[0][1].label ? L[0] : L.find(([x, e]) => e.label && x <= L[0][0] + 40) || L[0]);
        if (best && best[0] <= m + 60) [m, exit] = best;
      }
      return [v, Math.round(m), exit, P.floor ? Math.max(0, Math.abs(P.floor[v]) - 2) : 0];
    });
  }
  setWalk(pk) { this.wk = [pk.near, pk.wide]; this.spot = pk.lat ? pk : null; if (pk.near.length !== this.nSta * (2 * WALK.half + 1) ** 2) throw Error('bảng đi bộ không khớp mạng lưới');
    this.gate = pk.gate || null; this.gateAt = new Int32Array(this.nSta).fill(-1); let n = 0; for (let s = 0; s < this.nSta; s++) { const L = this.doorsOf(s).length; if (L) { this.gateAt[s] = n; n += L; } } if (this.gate && this.gate.length !== n * (2 * WALK.gate.half + 1) ** 2) throw Error('bảng đi bộ từ cửa ga không khớp mạng lưới');
  }
  // từ ga này sang ga kia, giữa ga tới giữa ga (người đi còn phải ra cổng, vào cổng, nên không đo từ cửa gần nhất)
  leg(a, b) { const la = this.sLat[b], lo = this.sLon[b], m = meters(this.sLat[a], this.sLon[a], la, lo), r = this.ratio(a, la, lo, m); return r ? Math.round(m * r) : street(m); }
  apart(a, b) { return Math.min(this.leg(a, b), this.leg(b, a)); }
  // cặp ga khác khu nhưng đi bộ được với nhau (để tiết kiệm tiền hoặc thời gian); far: bỏ các đoạn dài từ `far` mét đường bộ trở lên
  walkLinks(max, far = Infinity) {
    this._wl ||= new Map(); const key = max + '|' + far; if (this._wl.has(key)) return this._wl.get(key);
    if (far < Infinity) { const L = this.walkLinks(max).map(x => x.filter(([, m]) => m < far)); this._wl.set(key, L); return L; }
    const L = Array.from({ length: this.nSta }, () => []);
    for (let s = 0; s < this.nSta; s++) for (const o of this.around(this.sLat[s], this.sLon[s], max)) if (o.sta !== s && this.cx[o.sta] !== this.cx[s]) L[s].push([o.sta, this.leg(s, o.sta)]);
    // ga cuối tuyến mà quanh đó chẳng nối với tuyến nào (中央前橋, 大川…): đi bộ sang ga gần nhất của tuyến khác, tới 1,2 km, là cách duy nhất để đi tiếp; luôn ghi "phải đi bộ dài"
    if (max >= 800 && this.ends) for (const s of this.ends) {
      if (L[s].some(([o]) => this.alive.has(o)) || this.crowd.get(this.cx[s]) > 1 || new Set(this.staStops[s].map(x => this.line[x])).size > 1) continue;
      const o = this.around(this.sLat[s], this.sLon[s], 1200).filter(x => x.sta !== s && this.alive.has(x.sta) && !this.staStops[x.sta].some(a => this.staStops[s].some(b => this.line[a] === this.line[b]))).map(x => [x.sta, this.leg(s, x.sta)]).sort((a, b) => a[1] - b[1])[0]; if (o && o[1] <= 1200) L[s].push(o);
    }
    // đi được chiều này thì đi được chiều kia, và xa bằng nhau (mỗi chiều đo từ lối ra của một ga nên lấy số ngắn hơn)
    const at = L.map(x => new Map(x)); L.forEach((x, s) => { for (const [o, m] of x) at[o].set(s, Math.min(m, at[o].get(s) ?? m)); }); L.forEach((_, s) => { L[s] = [...at[s]].map(([o, m]) => [o, Math.min(m, at[o].get(s))]); });
    this._wl.set(key, L); return L;
  }
  // khu ga của `k` ga kế trên tuyến, tính từ nút v theo chiều tàu chạy (back: ngược chiều, tức các ga vừa đi qua)
  ahead(v, k, back = false) {
    v = this.orig[v]; const s = v >> 1, L = this.lines[this.line[s]], step = (v & 1 ? -1 : 1) * (back ? -1 : 1), out = [];
    for (let i = 1, x = s - L.first; i <= k; i++) { x += step; if (L.loop) x = (x + L.count) % L.count; else if (x < 0 || x >= L.count) break; out.push(this.cx[this.sta[L.first + x]]); }
    return out;
  }
  /* Xuống ở nút u rồi lên ở nút v là quay đầu (折返し)? Tức là tàu sau chạy ngược lại chính đoạn vừa đi qua, kể cả bằng tuyến song song.
     Cùng tuyến và cùng chiều thì không bao giờ là quay đầu: 大江戸線 hình số 6, 新宿西口 → 都庁前 → 新宿 là đi tiếp, vẫn một vé. */
  turns(u, v) {
    this._tn ||= new Map(); const k = u * 65536 + v; let r = this._tn.get(k); if (r !== undefined) return r;
    const a = this.solid(this.orig[u]), b = this.solid(this.orig[v]), P = this.ahead(a, 3, true); r = u !== v && !(this.line[a >> 1] === this.line[b >> 1] && (a & 1) === (b & 1)) && this.ahead(b, 3).some(c => P.includes(c)); this._tn.set(k, r); return r;
  }
  // 成田スカイアクセス線 chung đường ray với 京成本線 từ 京成上野 tới 京成高砂 nhưng chỉ ghi vài ga: xét quay đầu thì phải nhìn theo 京成本線 mới thấy đủ các ga vừa đi qua
  solid(v) { const s = v >> 1; if (this.lines[this.line[s]].id !== 'Keisei.NaritaSkyAccess') return v; const m = this.staStops[this.sta[s]].find(x => this.lines[this.line[x]].id === 'Keisei.Main'); return m === undefined ? v : m * 2 + (v & 1); }
  staName(s) { return this.meta.ja[s]; }
  nodeName(v) { return this.meta.ja[this.sta[v >> 1]]; }
}
