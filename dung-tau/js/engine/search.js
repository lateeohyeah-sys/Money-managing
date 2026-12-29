// Tìm điểm đi/đến: ga, địa điểm, địa chỉ, loại địa điểm gần đây. Gõ Kanji, Kana, Romaji, tiếng Anh hoặc tiếng Việt.
// Chạy hoàn toàn trên máy; chỉ tải mảnh dữ liệu cần cho chữ đang gõ (~13 KB mỗi mảnh). Địa chỉ số nhà hỏi thêm 国土地理院 khi có mạng.
import { key, hashOf, roma, kanaRoma, romaKana, edit, editPrefix, plain, chome } from './text.js';
import { CATEGORY_WORDS, ALIASES, STATION_ALIASES, FOOD, OUTSIDE, CAT_NAME, SUBCAT, AIRPORTS } from './words.js';
const EAT = new Set(['restaurant', 'cafe', 'bar', 'fastfood', 'shop', 'supermarket']);
import { meters } from './network.js';
import { readAddress, wardRoma } from './addr.js';

// Tên ga viết bằng chữ hiếm mà bàn phím ra chữ thường dùng (麴町 gõ thành 麹町): chỉ gộp khi so tên ga, vì kho địa điểm đã đóng gói theo chữ gốc
// Bàn phím tiếng Trung cũng vậy (东京, 银座, 淺草).
const RARE = Object.fromEntries('麴麹鴬鶯藪薮东東银銀涩渋澀渋叶葉桥橋泽沢冈岡滨浜园園线線场場门門马馬见見乐楽铁鉄绫綾绿緑丰豊龟亀龙竜鸟鳥鹤鶴户戸广広关関宫宮岛島饭飯后後贝貝锦錦长長际際黑黒淺浅业業两両页頁芦蘆务務卫衛车車军軍华華无無县県庄荘飞飛鲛鮫鹰鷹尔爾泷滝'.match(/../g).map(p => [...p])), RX = new RegExp(`[${Object.keys(RARE).join('')}]`, 'g'), vk = k => k.replace(RX, c => RARE[c]);
// chữ đệm hay bị bỏ khi gõ: 四ツ谷 → 四谷, 市ヶ谷 → 市谷, 虎ノ門 → 虎門
const thin = k => k.replace(/([\u3400-\u9fff々])[がつの](?=[\u3400-\u9fff])/g, '$1');
const td = new TextDecoder();
const JP = /[\u3041-\u30ff\u3400-\u9fff]/, LATIN = /[a-z\u00c0-\u1ef9]/i;
// chữ người Việt, người Nhật hay gõ kèm khi hỏi đường: bỏ đi rồi mới tìm
const GO = /^(?:(?:làm sao|cách|muốn|tôi|mình|chỉ|đường)\s+)*(?:(?:đi\s+)?(?:mua đồ|mua sắm|chơi|tham quan|thăm|ghé|xem)(?:\s+(?:ở|tại|quanh))?|đi tới|đi đến|đi về|đi ra|đi|tới|đến|về|sang|từ|go to|to|from|di toi|di den|di|toi|den|ve|tu)\s+/i, IKU = /(?:まで|への?|に)?(?:行きたい|行き方|行く)$|まで$|へ$/;
const SAY = /(?:^|\s)(?:đi|đến|tới|ra|về|sang|từ|muốn|làm sao|cách|đường|chỉ|hỏi|kiểu|lúc|giờ|mấy|bằng|how|get to|go|going|way|want|please|train|from|lam sao|duong|muon|luc)(?=\s|$)/i;
const EMOJI = /[\p{Extended_Pictographic}\u{1f3fb}-\u{1f3ff}\u{1f1e6}-\u{1f1ff}\ufe0f\u20e3]/gu, LINK = /https?:\/\/\S+/gi;
export const GSI = 'https://msearch.gsi.go.jp/address-search/AddressSearch?q=';

// mã của một nơi: tên và toạ độ (16 bit mỗi chiều) như trong mảnh dữ liệu; phải ra cùng số với pipeline/place_check.py
const h32 = (s, a, b) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return Math.imul(Math.imul(h ^ a, 16777619) ^ b, 16777619) >>> 0; };
export function parseShard(buf, withPos, box) {
  const u = new Uint8Array(buf), m = new DataView(buf).getUint32(0, true); let o = 4; const take = () => { const a = u.subarray(o, o + m); o += m; return a; };
  const ah = take(), al = take(), bh = take(), bl = take(), cat = take(), sc = take(), pos = withPos ? take() : null, names = td.decode(u.subarray(o)).split('\n');
  const [a0, a1, b0, b1] = box, lat = new Float32Array(m), lon = new Float32Array(m), at = i => h32(names[i], ah[i] << 8 | al[i], bh[i] << 8 | bl[i]);
  for (let i = 0; i < m; i++) { lat[i] = a0 + (ah[i] << 8 | al[i]) / 65535 * (a1 - a0); lon[i] = b0 + (bh[i] << 8 | bl[i]) / 65535 * (b1 - b0); }
  return { n: m, lat, lon, cat, sc, pos, names, at, keys: new Array(m), odd: new Map() };
}

export class Search {
  // get(path) → ArrayBuffer đã giải nén, hoặc null nếu không tải được (mất mạng và chưa lưu)
  constructor({ net, tt, places, get, getTowns, getDoubt }) { this.getDoubt = getDoubt;
    this.net = net; this.pl = places; this.get = get; this.getTowns = getTowns; this.cache = new Map(); this.cells = new Set(places.cells); this.near = new Set(places.near);
    // độ lớn của ga = số lượt tàu rời ga trong ngày thường
    const T = new Float64Array(net.nSta), d = tt.day(1, true); for (let p = 0; p < tt.P; p++) { const c = d.trips(p); if (c) for (let i = 0; i < tt.len[p]; i++) T[net.sta[tt.nodes[tt.pOff[p] + i] >> 1]] += c; }
    this.trips = T; this.live = T.map(x => (x > 0 ? 1 : 0));
    this.st = Array.from({ length: net.nSta }, (_, s) => {
      const ja = net.meta.ja[s], en = net.meta.en[s], ka = net.meta.kana[s], w = en.split(/[-\s('"·・]+/).filter(Boolean).map(roma), suf = []; for (let i = 1; i < w.length; i++) suf.push(w.slice(i).join(''));
      return { ja: vk(key(ja)), nick: [], ka: key(ka), rw: plain(en).replace(/[^a-z0-9]/g, ''), ro: roma(en), rk: roma(kanaRoma(ka)), suf, codes: net.staStops[s].map(x => net.meta.codes[x].toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean), imp: Math.min(14, Math.log2(T[s] + 1) * 1.25) };
    });
    // tên gọi khác, coi như gọi đúng tên: 四谷 = 四ツ谷; お茶の水 = 御茶ノ水; ga 地下鉄X mà quanh đó không có ga X nào khác thì ai cũng gọi là X
    const own = new Map(this.st.map((x, s) => [x.ja, s])); this.st.forEach((x, s) => {
      for (const k of [thin(x.ja), x.ja.replace(/^御(?=茶)/, 'お'), x.ja.replace(/^御(?=茶)/, 'お').replace('の', '')]) if (k !== x.ja && !own.has(k)) x.nick.push(k);
      const k = x.ja.replace(/^地下鉄/, ''); if (k === x.ja) return; const twin = this.st.findIndex((y, o) => y.ja === k && this.live[o] && meters(net.sLat[s], net.sLon[s], net.sLat[o], net.sLon[o]) < 3000); if (twin < 0) { x.nick.push(k, key(net.meta.kana[s]).replace(/^ちかてつ/, '')); x.nr = x.suf[0]; }
    });
    this.byJa = new Map(); this.st.forEach((x, s) => { for (const k of new Set([x.ja, ...x.nick, x.ja.replace(/^(地下鉄|京成|京急|西武|東武|新|jr|つくばエクスプレス)/, '')])) if (k.length > 1 || x.ja === k) (this.byJa.get(k) || this.byJa.set(k, []).get(k)).push(s); });
    this.cw = []; for (const [c, w] of Object.entries(CATEGORY_WORDS)) for (const x of w.split('|')) this.cw.push([JP.test(x) ? key(x) : plain(x), c, JP.test(x)]); this.cw.sort((a, b) => b[0].length - a[0].length);
    this.al = new Map(); for (const [w, t] of Object.entries(ALIASES)) for (const x of w.split('|')) { const k = JP.test(x) ? key(x) : plain(x).replace(/[^a-z0-9]/g, ''); if (k) this.al.set(k, t.split('|')); }
    this.food = new Set(); for (const [w, t] of Object.entries(FOOD)) for (const x of w.split('|')) { const k = plain(x).replace(/[^a-z0-9]/g, ''); this.al.set(k, t.split('|')); this.food.add(k); }
    for (const [e, j] of Object.entries(places.brands)) if (!this.al.has(e)) this.al.set(e, [j]);
    this.sa = new Map(); for (const [w, t] of Object.entries(STATION_ALIASES)) for (const x of w.split('|')) this.sa.set(JP.test(x) ? key(x) : plain(x).replace(/[^a-z0-9]/g, ''), [...new Set(t.map(i => net.stopIx.get(i)).filter(i => i !== undefined).map(i => net.sta[i]))]);
  }

  // ---------- ga
  staScore(x, q) {
    const { r, r2, code } = q, k = vk(q.k); let b = 0; const up = v => { if (v > b) b = v; }; if (x.nick.length && (x.nick.includes(k) || r && r === x.nr)) up(99);
    if (k) { for (const f of [x.ja, x.ka]) { if (f === k) up(100); else if (f.startsWith(k)) up(86 - Math.min(14, (f.length - k.length) * 1.6)); else if (k.length > 1 && f.endsWith(k)) up(f.replace(/^(地下鉄|京成|京急|西武|東武|ちかてつ|けいせい|けいきゆう|せいぶ|とうぶ|しん|新)/, '') === k ? 84 : 58); else if (k.length > 2 && f.includes(k)) up(48); } }
    if (r && r.length > 1) { for (const f of [x.ro, x.rk]) { if (f === r) up(100); else if (f.startsWith(r)) up(86 - Math.min(16, (f.length - r.length) * 1.1)); } for (const s of x.suf) { if (s === r) up(84); else if (r.length > 2 && s.startsWith(r)) up(66 - Math.min(10, s.length - r.length)); } }
    if (code && x.codes.includes(code)) up(99);
    if (b < 64) { // gõ sai: so cả chuỗi gốc lẫn chuỗi đã rút gọn (ō/ou, shi/si…)
      if (r && r2.length > 4) { const m = r2.length > 7 ? 2 : 1, d = edit(r2, x.rw, m); if (d <= m) up(75 - d * 11); }
    }
    if (b < 45) {
      if (r && r.length > 3) { const m = r.length > 6 ? 2 : 1; for (const f of [x.ro, x.rk, ...x.suf]) { const d = edit(r, f, m); if (d <= m) up(74 - d * 11); else if (r.length > 4) { const e = editPrefix(r, f, 1); if (e <= 1) up(52); } } }
      if (k && k.length > 2) { const m = k.length > 5 ? 2 : 1; for (const f of [x.ja, x.ka]) { const d = edit(k, f, m); if (d <= m) up(68 - d * 10); } }
    }
    return b;
  }
  stations(q, ctx, limit = 8) {
    const out = [], port = this.terminal(q.t), alias = port || this.sa.get(q.k) || this.sa.get(q.r2) || [];
    for (let s = 0; s < this.st.length; s++) {
      if (!this.live[s]) continue; const x = this.st[s]; let b = alias.includes(s) ? 97 : this.staScore(x, q); if (b < 44) continue;
      const m = ctx.lat != null ? meters(ctx.lat, ctx.lon, this.net.sLat[s], this.net.sLon[s]) : 0; out.push({ kind: 'sta', sta: s, base: b, score: b + x.imp + (q.wantSta || port && alias.includes(s) ? 25 : 0) - Math.min(9, m / 9000) });
    }
    out.sort((a, b) => b.score - a.score || a.sta - b.sta); const top = out[0]?.score ?? 0; return out.filter(x => x.score > top - 45).slice(0, limit);
  }

  // "narita t2", "成田空港第3ターミナル", "sân bay haneda nhà ga 1": tên sân bay kèm số nhà ga, không kèm gì khác (tên một quán trong nhà ga thì không phải)
  terminal(t) {
    const p = plain(t.normalize('NFKC')).normalize('NFC').replace(/国際線|quoc te|international|\bintl\b/g, ' int '); if (p.length > 60) return null; const A = AIRPORTS.find(a => a.name.test(p)); if (!A) return null;
    const m = p.match(/(?:\bt|terminal|taminaru|ターミナル|第|nha ga|so)\s*([123])(?!\d)|([123])\s*(?:ターミナル|ビル|terminal)/), n = m ? m[1] || m[2] : / int /.test(p + ' ') ? A.int : null; if (!n) return null;
    return p.replace(new RegExp(A.name, 'g'), ' ').replace(/terminal|taminaru|ターミナル|旅客|ビル|空港|駅|第|airport|san bay|nha ga|station|\bint\b|\b(ga|so|t|o|tai|ben|den|toi)\b|\bt?[123]\b|[123・()\s-]/g, '') ? null : A.at[n].map(i => this.net.stopIx.get(i)).filter(i => i !== undefined).map(i => this.net.sta[i]);
  }
  // "新宿駅東口", "shinjuku east exit", "新宿三丁目 e2", "tuyến yurakucho": bỏ phần cửa ra, tên tuyến; phần còn lại đúng là tên một ga thì đó là ga khách hỏi
  bare(t) {
    const s = t.normalize('NFKC').trim(); if (this.known(s)?.kind === 'sta') return null; /* 新宿西口 cũng là tên một ga */ for (const x of [/(?:駅|站).{0,12}(?:口|改札|ホーム|番線)$/, /(?:駅|站)?[\s・]*(?:[東西南北]{1,2}|中央|新南|正面)?(?:出?口|改札口?|番出口)$/, /(?:駅|站)?[\s・]*(?:[a-z]\d{1,2}[a-z]?|\d{1,2}[a-z])(?:番?出口)?$/i, /(?:駅|站)?[\s・]*\d{1,2}番?出口$/, /\s+(?:(?:north|south|east|west|central|new south|main|hachiko)\s+)*(?:exit|gate|entrance)(?:\s+[a-z]?\d{1,2}[a-z]?)?$/i, /\s+(?:lối ra|cửa ra|cửa|lối|loi ra|cua ra|cua)(?:\s+.{1,24})?$/i, /\s+(?:line|sen)$/i, /站$/]) if (x.test(s)) { const w = s.replace(x, '').trim(); if (w && w !== s && this.known(w.replace(/^ga\s+/i, ''))?.kind === 'sta') return w; }
    const l = s.match(/^(?:tuyến|tuyen|line)\s+(.+)$/i)?.[1]; return l && this.known(l)?.kind === 'sta' ? l : null;
  }

  // câu nói thường: "đi đến ga shinjuku lúc 8h", "làm sao để ra sân bay narita" → cụm dài nhất trong câu đúng là tên một ga hay một nơi nổi tiếng
  said(t) {
    if (!SAY.test(t) || t.length > 80) return null; const w = t.split(/[\s,.?!;:]+/).filter(Boolean); if (w.length < 2 || w.length > 14) return null;
    for (let n = Math.min(5, w.length - 1); n > 0; n--) for (let i = w.length - n; i >= 0; i--) { const x = w.slice(i, i + n).join(' '); if (plain(x).replace(/[^a-z0-9]/g, '').length > 3 && !SAY.test(x) && this.known(x)) return x; } return null;
  }

  // ---------- nơi nổi tiếng: khớp thẳng tên Nhật, Anh, Việt (nằm sẵn trong máy)
  famous() { const lat1 = x => plain(x).replace(/[^a-z0-9]/g, ''); return this._mk ||= [...(this.pl.marks || []).map(([ja, en, vi, city, lat, lon, cat]) => { const o = [en, vi].filter(Boolean); return { ja: [key(ja)], al: o.map(lat1), row: { kind: 'poi', name: ja + (o.length ? ` (${o.join(' / ')})` : ''), city, lat, lon, cat } }; }),
      // cửa hàng: thêm bộ từ để khớp khi gõ đảo thứ tự ("COYSEIO PARCO SHIBUYA"); hint: chữ đầu của tên, phải có mặt
      ...(this.pl.shops || []).map(([name, al, city, lat, lon, cat, stop, gate]) => { const A = [name, ...al], L = A.filter(x => !JP.test(x)); return { shop: true, ja: A.filter(x => JP.test(x)).map(key), al: L.map(lat1), words: new Set(L.concat(city).flatMap(x => plain(x).split(/[^a-z0-9']+/)).map(lat1).filter(Boolean)), hint: L.map(x => lat1(x.split(/\s/)[0])), names: A.map(key), all: A.map(key).join('|') + '|' + key(city), row: stop && this.net.stopIx.has(stop) ? { kind: 'sta', sta: this.net.sta[this.net.stopIx.get(stop)], inside: { name, gate }, lat, lon } : { kind: 'poi', name: JP.test(name) && L.length ? `${name} (${L[0]})` : name, city, lat, lon, cat } }; })]; }
  marks(q, ctx, limit = 4) {
    const M = this.famous(), lat1 = x => plain(x).replace(/[^a-z0-9]/g, '');
    const out = [], jp = JP.test(q.t), w = jp ? q.k : q.r2, nick = new Set((this.al.get(w) || []).map(key)), ws = q.t.split(/[\s\u3000&()（）]+/).filter(Boolean); if (w.length < 2) return out;
    for (const m of M) {
      let off = false, b = m.ja.some(x => nick.has(x)) ? 98 : 0; if (!b) for (const n of nick) if (n.length > 2 && m.ja.some(x => x.startsWith(n))) b = Math.max(b, 78 - Math.min(16, m.ja[0].length - n.length));
      for (const f of jp ? m.ja : m.al) { if (f === w) b = 100; else if (w.length > 2 && f.startsWith(w)) b = Math.max(b, m.shop && (w.length > 4 || m.hint.includes(w)) ? 82 : 80 - Math.min(18, f.length - w.length)); else if (!m.shop && w.length > (jp ? 3 : 5) && f.includes(w)) b = Math.max(b, 66 - Math.min(14, f.length - w.length)); else if (w.length > (jp ? 2 : 5)) { const d = edit(w, f, w.length > 9 ? 2 : 1); if (d <= (w.length > 9 ? 2 : 1) && b < 72 - d * 10) { b = 72 - d * 10; off = true; } } }
      if (m.shop && b < 88 && ws.length > 1 && (jp ? ws.every(x => { const k = key(x).replace(/店$/, ''); return !k || m.all.includes(k); }) && m.all.split('|').some(x => x.startsWith(key(ws[0]))) : ws.every((x, i) => { const k = lat1(x); return !k || m.words.has(k) || i === ws.length - 1 && k.length > 2 && [...m.words].some(y => y.startsWith(k)); }) && ws.some(x => m.hint.includes(lat1(x))))) b = 88;
      if (b) out.push({ ...m.row, shop: m.names || null, off: off && b < 72, base: b, score: b + 10 - Math.min(6, ctx.lat != null ? meters(ctx.lat, ctx.lon, m.row.lat, m.row.lon) / 15000 : 0) });
    }
    return out.sort((a, b) => b.score - a.score).slice(0, out.some(x => x.shop) ? 8 : limit);
  }

  // ---------- mảnh dữ liệu địa điểm
  async shard(path, pos) {
    if (this.cache.has(path)) { const v = this.cache.get(path); this.cache.delete(path); this.cache.set(path, v); return v; }
    const p = Promise.all([this.get(path), this.loadDoubt()]).then(([b]) => (b ? this.settle(parseShard(b, pos, this.pl.box)) : null)).catch(() => null); this.cache.set(path, p); const v = await p; if (!v) { this.cache.delete(path); this.missed = true; }
    if (this.cache.size > 60) this.cache.delete(this.cache.keys().next().value); return v;
  }
  // nơi có toạ độ cãi lại chính địa chỉ của nó: đi theo địa chỉ, tới giữa khu phố, và báo là chưa chắc. S.odd: thứ tự → [quận, khu phố] (rỗng = địa chỉ trùng tên ở nhiều nơi, chỉ báo)
  loadDoubt() { return (this._dt ||= (this.getDoubt ? this.getDoubt() : Promise.resolve(null)).then(b => { if (!b) return; const n = new DataView(b).getUint32(0, true), H = new Uint32Array(b, 4, n), T = new Uint16Array(b, 4 + 4 * n, n); this.doubt = new Map(); H.forEach((h, i) => this.doubt.set(h, T[i])); }).catch(() => { this._dt = null; })); }
  settle(S) { const D = this.doubt, T = this.towns; if (D && T) for (let i = 0; i < S.n; i++) { const t = D.get(S.at(i)); if (t === undefined) continue; if (t === 65535) S.odd.set(i, ['', '']); else { S.odd.set(i, [T.meta.cities[T.city[t]][1], T.list[t]]); S.lat[i] = T.la[t]; S.lon[i] = T.lo[t]; } } return S; }
  k(S, i) { return S.keys[i] ??= key(S.pos && S.pos[i] ? S.names[i].slice(S.pos[i]) : S.names[i]); }
  city(la, lo) { const T = this.towns; if (!T) return ''; const [a0, a1, b0, b1] = T.meta.box, [R, C] = T.meta.grid, r = Math.floor((la - a0) / (a1 - a0) * R), c = Math.floor((lo - b0) / (b1 - b0) * C); if (r < 0 || c < 0 || r >= R || c >= C) return ''; const g = T.grid[r * C + c]; return g ? T.meta.cities[g - 1][1] : ''; }

  async byName(term, ctx, others, opt = {}) {
    const word = /^[a-z0-9]{1,3}$/.test(term) ? new RegExp(`^[\\s(（]*${term}(?![a-z])`, 'i') : null, long = opt.src?.includes('ー') && [...term].length < 4 ? opt.src.normalize('NFKC') : ''; // chữ quá ngắn: "GU" không phải Gucci, "ジーユー" không phải じゅ
    if ([...term].length < 2) return []; const S = await this.shard(`poi/s/${hashOf(term, this.pl.shards).toString(16).padStart(3, '0')}.bin.gz`, true); if (!S) return [];
    let lo = 0, hi = S.n; while (lo < hi) { const m = (lo + hi) >> 1; if (this.k(S, m) < term) lo = m + 1; else hi = m; }
    const out = []; const push = (i, base) => {
      const la = S.lat[i], ln = S.lon[i], nk = key(S.names[i]); let sc = base + S.sc[i] * 1.7 - (S.pos[i] ? 3 : 0) + (S.sc[i] === 15 ? 14 : 0), miss = 0;
      for (const w of others) { const d = w.lat != null ? meters(la, ln, w.lat, w.lon) / 1000 : 0; if (nk.includes(w.k)) sc += w.named ? 44 : w.lat != null && d < w.r * 2 ? 24 : 16; /* gõ cả "…店" thì đúng chi nhánh đứng trước */ else if (w.lat != null) { if (d < w.r) sc += 24 - 16 * d / w.r; else if (d < w.r * 4) sc -= 4; else miss++; } else if (w.r2 && roma(kanaRoma(S.names[i])).includes(w.r2)) sc += 10; else miss++; }
      if (S.odd.has(i)) sc -= 12; // chỗ chưa chắc vị trí thì nhường chỗ chắc
      if (S.names[i].startsWith('LUUP') && !term.startsWith('luup')) sc -= 25; // bãi xe điện thuê đặt theo tên toà nhà
      if (miss) sc -= 30 * miss + S.sc[i] * 1.2 + (S.sc[i] === 15 ? 14 : 0); /* chỉ trùng một phần câu thì nổi tiếng mấy cũng không được cộng điểm: "stussy harajuku" không phải phố Takeshita */ else if (!others.some(w => w.lat != null) && ctx.lat != null) sc += 15 * Math.exp(-meters(la, ln, ctx.lat, ctx.lon) / 7000);
      out.push({ kind: 'poi', name: S.names[i], lat: la, lon: ln, cat: this.pl.cats[S.cat[i]], score: sc, base, miss, sc: S.sc[i], city: S.odd.get(i)?.[0] || undefined, doubt: S.odd.get(i)?.join('') });
    };
    // "ヨドバシカメラ マルチメディアAkiba (Yodobashi …)": phần trong ngoặc là tên dịch, không tính vào độ dài
    for (let i = lo; i < S.n; i++) { const k = this.k(S, i); if (!k.startsWith(term)) break; let len = k.length; const nm = S.names[i], z = nm.indexOf(' ('), st = S.pos ? S.pos[i] : 0; if (word && !word.test(nm.slice(st).normalize('NFKC')) || long && !nm.normalize('NFKC').includes(long)) continue; if (len > term.length && z > st) { const w = key(nm.slice(st, z)).length; if (w >= term.length) len = w; } push(i, len === term.length ? 62 : 48 - Math.min(14, (len - term.length) * .7)); }
    if (out.length < 4 && term.length > 3 && !opt.exact) { const m = term.length > 7 ? 2 : 1, a = term[0], n = Math.min(S.n, 9000); for (let i = 0; i < n; i++) { const k = this.k(S, i); if (k[0] !== a || k.startsWith(term)) continue; const e = editPrefix(term, k, m); if (e <= m && e < term.length / 3) push(i, 40 - e * 7 - Math.min(8, Math.abs(k.length - term.length) * .5)); } }
    // nhiều nơi trùng hẳn tên (chuỗi cửa hàng) và không nói khu nào: nơi gần đứng trước, độ nổi tiếng chỉ để phân định
    if (ctx.lat != null && !others.length && !opt.sta) { const E = out.filter(x => x.base === 62); if (E.length > 7) for (const x of E) x.score = 62 + 40 * Math.exp(-meters(x.lat, x.lon, ctx.lat, ctx.lon) / 9000) + x.sc * .4; }
    return out.sort((x, y) => y.score - x.score).slice(0, 60);
  }
  // địa điểm thuộc một nhóm quanh một điểm
  async byCat(cat, at, limit = 14) {
    const [ca, co] = this.pl.cell, a = Math.floor(at.lat / ca), b = Math.floor(at.lon / co), [big, only] = SUBCAT[cat] || [cat], like = only || CAT_NAME[cat]; let out = [], sure = 0;
    for (const ring of [0, 1, 2]) {
      const P = []; for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) if (Math.max(Math.abs(i), Math.abs(j)) === ring && this.cells.has(`${a + i}_${b + j}`)) P.push(this.shard(`poi/n/${a + i}_${b + j}.bin.gz`, false));
      for (const S of await Promise.all(P)) if (S) for (let i = 0; i < S.n; i++) if (this.pl.cats[S.cat[i]] === big && !S.odd.has(i) && (!only || only.test(S.names[i].normalize('NFKC')))) { const m = meters(at.lat, at.lon, S.lat[i], S.lon[i]), fit = !like || like.test(S.names[i].normalize('NFKC')); if (fit) sure++; out.push({ kind: 'poi', name: S.names[i], lat: S.lat[i], lon: S.lon[i], cat: big, m, sc: S.sc[i], score: 60 - m / 250 + S.sc[i] * .5 - (fit ? 0 : 30), base: 55 }); }
      if (ring && sure >= limit) break;
    }
    // loại này thưa, cả vùng chỉ có vài chỗ: những nơi đã đối chiếu và nơi nhiều nguồn cùng ghi thì đứng trước, dù ở xa hơn; trang do người dùng tự lập ("橫濱八景島水族館" ở Shinjuku) thì bỏ
    if (only) {
      const L = this.famous().filter(k => k.row.cat === big && k.row.name && only.test(k.row.name)).map(k => { const m = meters(at.lat, at.lon, k.row.lat, k.row.lon); return { ...k.row, shop: k.names || null, m, score: 90 - m / 1000, base: 55 }; });
      out = [...L, ...out.filter(x => (x.sc >= 12 || x.sc >= 9 && /[都道府県市区町村]立|公園/.test(x.name)) && !L.some(y => meters(x.lat, x.lon, y.lat, y.lon) < 500)).map(x => ({ ...x, score: 90 - x.m / 1000 }))];
    }
    return out.sort((x, y) => y.score - x.score).slice(0, limit);
  }

  // ---------- địa chỉ và tên vùng
  async loadTowns() { if (this.towns) return this.towns; const t = await this.getTowns(); if (!t) return null; t.list = t.meta.names.split('\n'); t.keys = t.list.map(key); const rd = s => new Map(s ? s.split('\n').map(l => { const [i, h] = l.split('\t'); return [+i, h]; }) : []); t.kana = rd(t.meta.kana); t.en = rd(t.meta.en); t.ro = t.list.map((_, i) => { const h = t.kana.get(i), e = t.en.get(i); return h ? roma(kanaRoma(h)) : e ? roma(e) : ''; }); t.kk = t.list.map((_, i) => (t.kana.has(i) ? key(t.kana.get(i)) : ''));
    t.ck = t.meta.cities.map(c => [key(c[1]), key(c[1].replace(/^.*?郡/, '')), key(c[1].replace(/^.*?市(?=.+区$)/, '')), roma(kanaRoma(c[4])).replace(/(shi|ku|machi|cho|mura|son)$/, ''), roma(c[5])]); this.big = []; for (const [c, w, r] of [['横浜市', '中区', 'yokohama'], ['川崎市', '川崎区', 'kawasaki'], ['さいたま市', '浦和区', 'saitama'], ['千葉市', '中央区', 'chiba'], ['相模原市', '中央区', 'sagamihara'], ['静岡市', '葵区', 'shizuoka']]) { const i = t.meta.cities.findIndex(x => x[1] === c + w); if (i >= 0) this.big.push({ i, name: c, k: key(c), k2: key(c.slice(0, -1)), r: roma(r) }); } const [a0, a1, b0, b1] = t.meta.box; t.la = Float32Array.from(t.lat, x => a0 + x / 65535 * (a1 - a0)); t.lo = Float32Array.from(t.lon, x => b0 + x / 65535 * (b1 - b0)); this.towns = t; return t; }
  town(i, score) { const T = this.towns, c = T.meta.cities[T.city[i]]; return { kind: 'town', name: c[1] + T.list[i], pref: c[0], lat: T.la[i], lon: T.lo[i], cat: 'town', score, base: score }; }
  cityRow(i, score) { const c = this.towns.meta.cities[i]; return { kind: 'city', name: c[1], pref: c[0], lat: c[2], lon: c[3], cat: 'town', score, base: score }; }
  bigRow(b, score) { return { ...this.cityRow(b.i, score), name: b.name }; }
  address(raw, ctx) {
    const T = this.towns; if (!T) return []; let s = chome(raw).replace(/^〒?\s*\d{3}-?\d{4}\s*/, '').replace(/^(東京都|神奈川県|埼玉県|千葉県|茨城県|栃木県|群馬県)/, '').trim(); const k = key(s), out = []; if (k.length < 2) return []; for (const b of this.big) if (b.k === k || b.k2 === k) out.push(this.bigRow(b, 88));
    let cs = []; T.ck.forEach((c, i) => { for (const x of c.slice(0, 3)) if (x && k.startsWith(x)) { cs.push([i, x.length]); break; } }); const mx = Math.max(0, ...cs.map(c => c[1])); cs = cs.filter(c => c[1] === mx);
    const m = s.match(/^(.*?)(\d+)\s*(?:丁目|[-−ー‐]|番|の|$)/), base = m ? key(m[1]) : k, num = m ? m[2] : null;
    const find = (tk, only) => { const hit = []; if (!tk) return hit; const a = num ? tk + num + '丁目' : tk; for (let i = 0; i < T.keys.length; i++) { if (only && !only.has(T.city[i])) continue; const x = T.keys[i]; if (x === a) hit.push([i, 90]); else if (x === tk) hit.push([i, num ? 78 : 82]); else if (x.startsWith(a)) hit.push([i, 66 - Math.min(12, x.length - a.length)]); else if (num && x.startsWith(tk) && !x.includes('丁目')) hit.push([i, 50]); } return hit; };
    if (cs.length) { const only = new Set(cs.map(c => c[0])), rest = base.slice(mx); if (rest) for (const [i, b] of find(rest, only)) out.push(this.town(i, b + 6)); else if (!num) for (const c of cs) out.push(this.cityRow(c[0], 70)); }
    if (!out.length || !cs.length) for (const [i, b] of find(base, null)) { const r = this.town(i, b - 16 + Math.min(6, Math.log2(T.n[i] + 1) / 2)); if (ctx.lat != null) r.score += 8 * Math.exp(-meters(r.lat, r.lon, ctx.lat, ctx.lon) / 9000); out.push(r); }
    return out.sort((a, b) => b.score - a.score).slice(0, 12);
  }
  townsRoma(r, ctx) { const T = this.towns, out = []; if (!T || r.length < 3) return out; for (const b of this.big) if (b.r === r || b.r + 'shi' === r) out.push(this.bigRow(b, 71)); T.ck.forEach((c, i) => { if (c[3] === r || c[4] === r || roma(c[4]) === r) out.push(this.cityRow(i, 70)); else if (r.length > 3 && c[3].startsWith(r)) out.push(this.cityRow(i, 54)); }); for (let i = 0; i < T.ro.length; i++) { const x = T.ro[i]; if (x && x.startsWith(r)) { const t = this.town(i, (x === r ? 60 : 44) - Math.min(8, x.length - r.length)); if (ctx.lat != null) t.score += 8 * Math.exp(-meters(t.lat, t.lon, ctx.lat, ctx.lon) / 9000); out.push(t); } } return out.sort((a, b) => b.score - a.score).slice(0, 8); }
  /* Địa chỉ chép từ Google Maps → khu (丁目) trong bảng địa danh, kèm câu tiếng Nhật để hỏi số nhà. null: không phải địa chỉ, hoặc không nhận ra khu nào (thà tìm như thường còn hơn đoán). */
  postal(text) {
    const A = readAddress(text), T = this.towns; if (!A || !T) return null; const C = T.meta.cities, inPref = i => !A.pref || C[i][0] === A.pref, n = A.nums[0];
    this._base ||= T.list.map(x => x.replace(/\d+丁目$/, '')); const base = this._base, hit = []; // [khu, quận]
    if (A.rest) { const k = key(A.rest); C.forEach((c, i) => { if (!inPref(i)) return; for (const x of T.ck[i].slice(0, 2)) if (x && k.startsWith(x)) { const r = k.slice(x.length); for (let j = 0; j < T.list.length; j++) if (T.city[j] === i && key(base[j]) === r) hit.push(j); break; } }); }
    else {
      const kana = this._kana ||= this.readings(), bare = w => w.replace(/[\s-]*(?:city|ward|ku|shi|town)$/, ''), W = A.words.map(w => ({ w, r: roma(bare(w)), full: roma(w), city: /[\s-](?:city|ward|ku|shi)$/.test(w) })), cities = [];
      C.forEach((c, i) => { if (!inPref(i)) return; const r = roma(kanaRoma(c[4]) || wardRoma(c[1])), own = W.filter(x => x.r.length > 1 && (['ku', 'shi', 'machi', 'cho', 'mura', 'son'].some(e => r === x.r + e || r.endsWith('gun' + x.r + e)) || W.some(y => y !== x && r === roma(y.r + 'shi' + x.r + 'ku')))); if (own.length) cities.push([i, own]); });
      for (const [i, own] of cities) for (const x of W) if (own.length > 1 || own[0] !== x || W.filter(y => y.r === x.r).length > 1) for (const j of kana.get(i + '|' + x.full) || kana.get(i + '|' + x.r) || []) if (!hit.includes(j)) hit.push(j);
    }
    const right = n ? hit.filter(j => T.list[j] === base[j] + n + '丁目') : [], L = right.length ? right : hit.filter(j => !/丁目$/.test(T.list[j])); if (!L.length) return null;
    const j = L.reduce((a, b) => (T.n[a] >= T.n[b] ? a : b)), c = C[T.city[j]], num = right.length ? A.nums.slice(1) : A.nums; return { row: { ...this.town(j, 100), score: 100 }, ask: c[0] + c[1] + T.list[j] + num.join('-'), num };
  }
  // quận|cách đọc La-tinh của tên khu (không kèm 丁目) → các dòng trong bảng địa danh. Khu nào có một 丁目 biết cách đọc thì các 丁目 kia đọc y vậy.
  readings() {
    const T = this.towns, SAY = ['', 'いっ', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はっ', 'きゅう'], read = new Map(), at = new Map(), base = this._base;
    T.list.forEach((x, i) => { const n = x.match(/(\d+)丁目$/)?.[1], k = (T.kana.get(i) || '').replace(/\s/g, '') || (/^[ぁ-んァ-ヶー]+$/.test(base[i]) ? base[i] : ''); if (!k) return; const b = n && T.kana.get(i) ? k.replace(new RegExp(`(?:${n}|${SAY[n] || n}|いち|よ|し|しち|はち|く)(?:ちょうめ|丁目)$`), '') : k; if (n && T.kana.get(i) && b === k) return; const g = T.city[i] + '|' + base[i]; if (!read.has(g)) read.set(g, new Set()); read.get(g).add(roma(kanaRoma(b))); });
    T.list.forEach((x, i) => { for (const r of read.get(T.city[i] + '|' + base[i]) || []) { const g = T.city[i] + '|' + r; (at.get(g) || at.set(g, []).get(g)).push(i); } }); return at;
  }
  // chữ → vùng (ga, quận, thị trấn) dùng để lọc "スタバ 渋谷", "siêu thị Ikebukuro"
  area(w) {
    const k = key(w), r = LATIN.test(w) ? roma(w.replace(/^ga\s+/i, '')) : ''; let best = null; const nick = this.sa.get(k)?.[0]; if (nick !== undefined && this.live[nick]) return { s: nick, lat: this.net.sLat[nick], lon: this.net.sLon[nick], r: 1.5, name: this.net.meta.ja[nick], k };
    for (const s of this.byJa.get(vk(k)) || this.byJa.get(vk(k).replace(/駅$/, '')) || []) if (this.live[s] && (!best || this.trips[s] > this.trips[best.s])) best = { s, lat: this.net.sLat[s], lon: this.net.sLon[s], r: 1.5, name: this.net.meta.ja[s], k };
    if (!best && (r.length > 2 || (k.length > 2 && !JP.test(w)))) this.st.forEach((x, s) => { if (this.live[s] && (x.ro === r || x.rk === r) && (!best || this.trips[s] > this.trips[best.s])) best = { s, lat: this.net.sLat[s], lon: this.net.sLon[s], r: 1.5, name: this.net.meta.ja[s], k: x.ja }; });
    if (!best && JP.test(w)) this.st.forEach((x, s) => { if (this.live[s] && x.ka === k && (!best || this.trips[s] > this.trips[best.s])) best = { s, lat: this.net.sLat[s], lon: this.net.sLon[s], r: 1.5, name: this.net.meta.ja[s], k }; });
    if (!best && this.towns) { const i = this.towns.ck.findIndex(c => c[0] === k || c[1] === k || c[2] === k || c[0].slice(0, -1) === k || (r && (c[3] === r || c[4] === r))); if (i >= 0) { const c = this.towns.meta.cities[i]; best = { lat: c[2], lon: c[3], r: 5, name: c[1], k: key(c[1]) }; } }
    return best;
  }
  category(text) { // → {cat, rest} nếu câu gõ có từ chỉ loại địa điểm
    const p = plain(text), k = key(text);
    for (const [w, c, jp] of this.cw) {
      if (jp) { if (k === w) return { cat: c, rest: '' }; const t = text.normalize('NFKC').trim(), ws = t.split(/[\s\u3000]+|の(?=[^の]*$)/); if (ws.length > 1 && ws.some(x => key(x) === w)) return { cat: c, rest: ws.filter(x => key(x) !== w).join(' ') }; }
      else { const i = (' ' + p + ' ').indexOf(' ' + w + ' '); if (i >= 0) return { cat: c, rest: (p.slice(0, i) + ' ' + p.slice(i + w.length)).replace(/\b(gan day|gan nhat|gan toi|gan|o|tai|quanh day|quanh|near me|near|in|at|around|nearby|nearest|toi|here)\b/g, ' ').replace(/\s+/g, ' ').trim() }; }
    }
    return null;
  }
  parse(text, plainly = false) {
    let t = text.normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\ufeff\u0000-\u0008]/g, '').trim(), wantSta = false, link = false; const ll = plainly ? null : this.latlon(t.slice(0, 2000));
    if (!plainly) {
      if (LINK.test(t)) { LINK.lastIndex = 0; const u = t.match(LINK)[0], m = u.match(/\/maps\/(?:place|search)\/([^/@?]+)/) || u.match(/[?&](?:query|q|destination|daddr)=([^&]+)/), rest = t.replace(LINK, ' ').trim(); t = rest; if (!t && m) try { t = decodeURIComponent(m[1].replace(/\+/g, ' ')).trim(); } catch { t = ''; } link = !t; } // chia sẻ từ Google Maps: "Tên chỗ + đường dẫn"
      else if (/%[0-9a-f]{2}%/i.test(t)) try { t = decodeURIComponent(t); } catch { /* không phải chữ mã hoá */ }
      LINK.lastIndex = 0; t = t.replace(EMOJI, ' ').replace(/\s+/g, ' ').trim(); if ([...t].length > 80) t = [...t].slice(0, 80).join('');
      const g = t.match(GO), a = g ? t.slice(g[0].length).trim() : t.replace(IKU, '').trim(); if (a && a !== t && (g && /[đớếềừ]|chơi|thăm|ghé|xem/i.test(g[0]) || this.known(a))) t = a;
    }
    const z = plainly || !t || this.terminal(t) ? null : this.bare(t) || this.said(t); if (z) { t = z; wantSta = true; }
    const s = t.replace(/^(ga|nhà ga|station)\s+/i, '').replace(/\s*(駅|えき|\s(station|sta\.?|eki))$/i, ''); if (s !== t && s.trim()) { wantSta = true; t = s.trim(); }
    const p = plain(t), r2 = p.replace(/[^a-z0-9]/g, ''); return { raw: text, t, k: key(t), r: LATIN.test(t) && !JP.test(t) ? roma(t) : '', r2, code: /^[a-z]{1,3}\s?-?\s?\d{1,3}$/.test(p) ? p.replace(/[^a-z0-9]/g, '') : '', wantSta, ll, link };
  }
  // chữ này có đúng là tên một ga hay một nơi nổi tiếng không? trả dòng kết quả tốt nhất
  known(w) { const q = this.parse(w, true); if (q.k.length < 2 && !JP.test(w)) return null; const s = this.stations(q, {}, 1)[0], m = q.wantSta ? null : this.marks(q, {}, 1)[0]; return s?.base >= 97 ? s : m?.base >= 98 ? m : null; }
  /* Hai nơi trong một câu: "池袋から新宿まで", "từ ikebukuro đến shinjuku", "A → B". Chỉ nhận khi cả hai vế đều là ga hay nơi có tên.
     Ô "đi từ" thì vế đầu đứng trước, ô "đến" thì vế sau đứng trước. */
  pair(text, ctx) {
    const t = text.normalize('NFKC').replace(EMOJI, ' ').replace(/\s+/g, ' ').trim(); if (t.length > 80) return null;
    const m = t.match(/^(.+?)\s*(?:→|⇒|➡|->|=>|~|〜|\s[-–—]\s)\s*(.+)$/) || t.match(/^(.+?)から(.+?)(?:まで|への?|に)?(?:の?(?:行き方|ルート|乗換|乗り換え|電車)|行く)?$/) || t.match(/^(?:đi\s+)?(?:từ\s+)?(.+?)\s+(?:đi tới|đi đến|đi|đến|tới|sang|về|to)\s+(.+)$/i) || t.match(/^(?:di )?tu (.+?) (?:di toi|di den|den|toi|di|sang|ve) (.+)$/i);
    if (!m) return null; const a = this.known(m[1]), b = this.known(m[2]); if (!a || !b) return null; const [x, y] = ctx.w === 'from' ? [a, b] : [b, a]; return this.fin([{ ...x, score: 200 }, { ...y, score: 199 }], ctx, 2);
  }
  latlon(t) {
    const d = t.match(/(\d{1,2})[°度]\s*(\d{1,2})[′'分]\s*(\d{1,2}(?:\.\d+)?)(?:"|″|′′|''|秒)?\s*N?[,\s]*(\d{3})[°度]\s*(\d{1,2})[′'分]\s*(\d{1,2}(?:\.\d+)?)/); if (d) t = `${(+d[1] + d[2] / 60 + d[3] / 3600).toFixed(6)},${(+d[4] + d[5] / 60 + d[6] / 3600).toFixed(6)}`; // 35°43'46"N 139°42'39"E
    const n = t.match(/^[\s([{]*(?:geo:|lat(?:itude)?[:=\s]*|[NS](?=[\s\d]))?\s*(-?\d{2,3}\.\d+)\s*°?\s*[NSEW]?\s*[,;、\s]+(?:lon(?:gitude)?|lng|[EW])?[:=\s]*(-?\d{2,3}\.\d+)\s*°?\s*[NSEW]?[\s)\]}]*(?:\?.*)?$/i); if (n) t = `${n[1]},${n[2]}`; // (35.6586, 139.7454), geo:35.6586,139.7454, N35.6586 E139.7454
    const w = t.match(/^\s*(1[34]\d\.\d+)[,\s]+(3\d\.\d+)\s*$/); if (w) t = `${w[2]},${w[1]}`; // kinh độ viết trước
    const m = t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || t.match(/^\s*(-?\d{2}\.\d+)[,\s]+(-?\d{3}\.\d+)\s*$/) || t.match(/[?&](?:q|ll|query|destination)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i); return m && +m[1] > 30 && +m[1] < 40 && +m[2] > 135 && +m[2] < 145 ? { lat: +m[1], lon: +m[2] } : null;
  }

  quick(text, ctx = {}) { const q = this.parse(text), ll = q.ll; if (!q.t && !ll || !ll && readAddress(text.replace(LINK, ' '))) return []; const two = ll ? null : this.pair(text, ctx); if (two) return two; if (ll) return [{ kind: 'point', name: `${ll.lat.toFixed(5)}, ${ll.lon.toFixed(5)}`, ...ll, cat: 'pin', score: 200, city: this.city(ll.lat, ll.lon) }]; return this.fin([...this.stations(q, ctx), ...(q.wantSta ? [] : this.marks(q, ctx))], ctx, 10); }

  /* Kết quả đầy đủ. ctx: {lat, lon} điểm tham chiếu (vị trí hiện tại hoặc điểm đi), limit, online */
  async find(text, ctx = {}) {
    const q = this.parse(text), limit = ctx.limit || 20; this.missed = false; if (q.ll) return { list: this.quick(text, ctx) }; if (!q.t) return { list: [], link: q.link }; const two = this.pair(text, ctx); if (two) return { list: two };
    await this.loadTowns(); const adr = readAddress(text.replace(LINK, ' '));
    if (adr) { // cả địa chỉ: chỉ trả đúng chỗ đó, không trộn với những nơi có tên giống một chữ trong địa chỉ
      const P = this.postal(text.replace(LINK, ' ')); if (!P) { if (adr.zip) return { list: [], missed: this.missed }; }
      else { const nums = s => (chome(s).replace(/丁目/g, '-').match(/\d+/g) || []).map(Number), want = nums(P.ask), L = P.num.length && ctx.online !== false && ctx.fetchJson ? (await this.gsi(P.ask, ctx, true)).filter(x => { const n = nums(x.name); return n.length > want.length - P.num.length && n.every((v, i) => v === want[i]); }) : []; return { list: this.fin(L.length ? L.slice(0, 1) : [P.row], ctx, limit), gsi: L.length, near: !L.length && P.num.length > 0 }; }
    }
    let list = this.stations(q, ctx); const bestSta = list[0]?.base ?? 0;
    const mk = q.wantSta ? [] : this.marks(q, ctx); list.push(...mk);
    const c0 = this.category(q.t), cq = mk[0]?.base >= 100 || mk[0]?.shop && mk[0].base >= 82 && c0?.rest ? null : c0; let cat = null; // đúng tên một nơi nổi tiếng thì không coi là "loại chỗ + khu vực"; chỉ gõ mỗi tên loại ("thủy cung") thì vẫn là loại, dù có nơi mang tên bắt đầu bằng chữ đó
    if (cq && !q.wantSta) { const a = cq.rest ? this.area(cq.rest) : ctx.lat != null ? { lat: ctx.lat, lon: ctx.lon, name: null } : null; if (a) { const L = this.near.size && !this.near.has(SUBCAT[cq.cat]?.[0] || cq.cat) ? [] : await this.byCat(cq.cat, a); cat = L.length ? { cat: SUBCAT[cq.cat]?.[0] || cq.cat, at: a.name } : null; L.forEach((x, i) => { x.score = 118 - i * .5; x.near = a.name; }); if (L.length) { list = list.filter(x => x.base > 90).slice(0, 2); list.push(...L); } } else if (!cq.rest) cat = { cat: SUBCAT[cq.cat]?.[0] || cq.cat, need: true }; }
    if (!cat || cat.need) {
      const jobs = [], words = q.t.split(/[\s\u3000()]+/).filter(Boolean).slice(0, 6), full = q.k, food = this.food.has(q.r2) || !this.al.has(q.r2) && words.some((_, i) => this.food.has(plain(words.slice(0, i + 1).join('')).replace(/[^a-z0-9]/g, '')) || this.food.has(plain(words.slice(i).join('')).replace(/[^a-z0-9]/g, '')));
      const run = (term, others, plus = 0, opt) => jobs.push(this.byName(term, ctx, others, { ...opt, sta: bestSta >= 64 }).then(L => { if (food) L = L.filter(x => EAT.has(x.cat)); L.forEach(x => { x.score += plus; }); return L; }));
      const alias = w => this.al.get(JP.test(w) ? key(w) : plain(w).replace(/[^a-z0-9]/g, '')) || [], oth = w => { const a = this.area(w) || (/.(店|支店|本店)$/.test(w) ? this.area(w.replace(/(支|本)?店$/, '')) : null); return a ? /店$/.test(w) && w.length > 2 ? { ...a, k: key(w), named: true } : { ...a, k: a.k || key(w) } : { k: key(w), r2: LATIN.test(w) ? roma(w) : '' }; };
      if (full.length > 1 && !food) run(full, []); for (const a of alias(q.t)) run(key(a), [], 14, { src: a });
      if (q.r && !alias(q.t).length) { const h = romaKana(q.t); if (h && key(h).length > 1) run(key(h), [], -2); }
      if (words.length > 1) {
        for (let n = words.length - 1; n >= 1; n--) for (const [a, b] of [[words.slice(0, n), words.slice(n)], [words.slice(words.length - n), words.slice(0, words.length - n)]]) {
          const h = a.join(' '), A = alias(h), O = b.map(oth); for (const x of A) run(key(x), O, 10, { src: x }); if (key(h).length > 1 && (!A.length || JP.test(h))) run(key(h), O, 0); if (!A.length && LATIN.test(h) && !JP.test(h)) { const kn = romaKana(h); if (kn && key(kn).length > 2) run(key(kn), O, -4); }
        }
      }
      const done = []; const settle = async () => { for (const L of await Promise.all(jobs.splice(0))) done.push(...L); }; await settle();
      if (words.length === 1 && JP.test(q.t) && [...q.t].length > 3 && !alias(q.t).length && done.filter(x => x.base > 40).length < 3) { // viết liền: "渋谷スタバ", "スタバ渋谷"
        const c = [...q.t]; for (let n = c.length - 2; n >= 2; n--) { const a = c.slice(0, n).join(''), b = c.slice(n).join(''); if (this.byJa.has(vk(key(a))) && key(b).length > 1) { const O = [oth(a)]; run(key(b), O, -6); for (const x of alias(b)) run(key(x), O, 4); break; } } for (let n = 2; n <= c.length - 2; n++) { const a = c.slice(0, n).join(''), b = c.slice(n).join(''); if (this.byJa.has(vk(key(b))) && alias(a).length) { for (const x of alias(a)) run(key(x), [oth(b)], 4); break; } }
      }
      if (cq && !cat && !q.wantSta && this.near.size && !this.near.has(SUBCAT[cq.cat]?.[0] || cq.cat)) { const jw = this.cw.find(c => c[1] === cq.cat && c[2]), at = cq.rest ? this.area(cq.rest) : null; if (jw && (at || !JP.test(q.t))) run(jw[0], at ? [{ ...at, k: at.k || key(cq.rest) }] : [], 6); } // nhóm chỉ có trong mảnh tên
      await settle(); if (words.length > 1) for (const x of done) if (key(x.name.replace(/ \(.*$/, '')) === full) x.score += 25; list.push(...done); // đúng y cả cụm đã gõ
      const both = words.length === 2 && JP.test(q.t) ? words.map(w => this.byJa.get(vk(key(w)))?.find(s => this.live[s] && this.st[s].ja === vk(key(w)))) : []; if (both.length && both.every(s => s !== undefined)) both.forEach((s, i) => { if (!list.some(x => x.sta === s)) list.push({ kind: 'sta', sta: s, base: 90, score: 96 + i }); }); // "吉祥寺 井の頭公園": hai tên ga, tên sau cụ thể hơn
      // "… akihabara": không hiểu phần đầu thì ít nhất cũng đưa ra ga có trong câu
      if (words.length > 1 && !q.wantSta) for (let n = 1; n < words.length; n++) { const a = this.area(words.slice(n).join(' ')) || this.area(words.slice(0, n).join(' ')); if (a?.s !== undefined) { if (!list.some(x => x.sta === a.s)) list.push({ kind: 'sta', sta: a.s, base: 60, score: 58 }); break; } }
      list.push(...this.address(q.t, ctx)); if (q.r) list.push(...this.townsRoma(q.r, ctx));
    }
    const isAddr = /\d/.test(q.t) && /[市区町村丁番郡県都]|\d+\s*[-−ー‐]\s*\d+/.test(q.t.normalize('NFKC')) || /[都県].*[市区町村]/.test(q.t);
    let gsi = 0; if (ctx.online !== false && ctx.fetchJson && (isAddr || (JP.test(q.t) && list.filter(x => x.score > 45).length < 2))) { const L = await this.gsi(q.t, ctx, isAddr); gsi = L.length; list.push(...L); }
    // cửa hàng đã tra địa chỉ: bỏ bản trùng của kho Overture (cùng chỗ, tên trùng phần đầu; hoặc đúng cả tên chi nhánh mà toạ độ lại ở nơi khác)
    for (const m of mk.filter(x => x.shop)) list = list.filter(x => { if (x.shop || x.kind !== 'poi') return true; const k = key(x.name), d = meters(m.lat, m.lon, x.lat, x.lon), same = m.shop.includes(k), hit = same && (d < 1000 || k === m.shop[0] || k.endsWith('店')) || d < 260 && k.length > 2 && m.shop.some(n => n.startsWith(k) || k.startsWith(n)); if (hit) m.score = Math.max(m.score, x.score + .1); else if (same && m.base >= 100) x.score = Math.min(x.score, m.score - .5); return !hit; });
    // đúng từng chữ thì đứng trước chỗ chỉ na ná: "富岡八幡宮" không phải 鶴岡八幡宮 ở Kamakura, núi "御岳山" không phải ga 御嶽山
    if (list.some(x => x.kind === 'poi' && !x.off && !x.miss && x.base >= 62 && key(x.name.replace(/ \(.*$/, '')) === q.k)) for (const x of list) if (x.off) x.score -= 25;
    if (JP.test(q.t) && mk.some(x => x.name?.replace(/ \(.*$/, '') === q.t)) for (const x of list) if (x.kind === 'sta' && this.net.meta.ja[x.sta] !== q.t) x.score -= 8;
    // không có chỗ nào khớp trọn những chữ đã gõ: nói rõ đây chỉ là tên gần giống
    const weak = !cat && list.length > 0 && (adr && !JP.test(q.t) || !list.some(x => x.kind === 'sta' ? x.base >= 64 : x.kind !== 'poi' ? x.score > 45 : x.miss === undefined ? x.base >= 62 : !x.miss && x.base > 40));
    this._far ||= new Set(OUTSIDE.split('|').map(x => (JP.test(x) ? key(x) : plain(x).replace(/[^a-z0-9]/g, '')))); return { list: this.fin(list, ctx, limit), cat, missed: this.missed, gsi, bestSta, weak, outside: bestSta < 97 && (this._far.has(q.k) || this._far.has(q.r2)) };
  }
  async gsi(t, ctx, isAddr) {
    try {
      const R = await ctx.fetchJson(GSI + encodeURIComponent(t)); const KT = /^(東京都|神奈川県|埼玉県|千葉県|茨城県|栃木県|群馬県|静岡県|山梨県)/, out = [];
      // máy tra trả về cả nơi chỉ giống một phần: phần chữ (bỏ tỉnh, số nhà) không khớp thì xếp xuống dưới
      const core = s => key(s.normalize('NFKC').replace(KT, '').replace(/[〇一二三四五六七八九十]+(?=丁目)/g, '').replace(/丁目|番地|番|号|[\d\s\-−ー‐–の]+/g, '')), want = core(t), fit = s => { const a = core(s); return !!a && !!want && (a.includes(want) || want.includes(a)); };
      for (const f of (R || []).slice(0, 200)) { const [lon, lat] = f.geometry.coordinates, name = f.properties.title; if (!KT.test(name) && !(lat > 34.6 && lat < 37.2 && lon > 138.4 && lon < 141)) continue; const num = /[０-９\d]/.test(name); out.push({ kind: 'addr', name: name.normalize('NFKC').replace(/^東京都/, ''), lat, lon, cat: 'addr', src: 'gsi', base: 60, score: (!fit(name) ? 24 : isAddr ? 104 : 58) + (num ? 4 : 0) - out.length * 1.5 }); if (out.length > 7) break; }
      return out;
    } catch { return []; }
  }
  // gộp trùng, thêm thông tin phụ (quận, ga gần nhất, khoảng cách)
  fin(list, ctx, limit) {
    const net = this.net, out = [], seen = []; list.sort((a, b) => b.score - a.score || (a.name || '').length - (b.name || '').length || (a.lat || 0) - (b.lat || 0));
    for (const x of list) {
      if (x.kind === 'sta') { x.name = net.meta.ja[x.sta]; x.lat = net.sLat[x.sta]; x.lon = net.sLon[x.sta]; }
      const k = key(x.name || ''); if (seen.some(y => (y.k === k || (y.kind !== 'sta' && x.kind !== 'sta' && (y.k.startsWith(k) || k.startsWith(y.k)))) && y.kind !== 'sta' === (x.kind !== 'sta') && meters(y.lat, y.lon, x.lat, x.lon) < (y.k === k ? 260 : 60))) continue;
      seen.push({ k, lat: x.lat, lon: x.lon, kind: x.kind }); if (x.kind !== 'sta') { x.city ??= this.city(x.lat, x.lon); const n = net.around(x.lat, x.lon, 3000).find(z => this.live[z.sta]); if (n) { x.nearSta = n.sta; x.nearM = n.w; } }
      if (ctx.lat != null) x.dist = Math.round(meters(ctx.lat, ctx.lon, x.lat, x.lon)); out.push(x); if (out.length >= limit) break;
    }
    return out;
  }
}
