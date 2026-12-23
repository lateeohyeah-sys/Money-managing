// Đo tìm địa điểm: đúng nơi có nằm trong 3 dòng đầu không?
// node tests/measure-places.mjs [hạt giống] [--json] [--all]   (không dùng mạng)
import fs from 'node:fs';
import { load, loadSearch } from './load.mjs';
import { rng } from './csa.mjs';
import { meters } from '../js/engine/network.js';
import { key, plain } from '../js/engine/text.js';
const seed = +process.argv.find(x => /^\d+$/.test(x)) || 1, json = process.argv.includes('--json'), R = rng(seed), e = await load(), { net, tt } = e, S = loadSearch(e); await S.loadTowns();
const pick = L => L[Math.floor(R() * L.length)], tokyo = { lat: 35.6812, lon: 139.7671, limit: 8, online: false }, out = {}, miss = [];
const live = []; for (let s = 0; s < net.nSta; s++) if (S.live[s]) live.push(s);
async function set(name, cases) { const r = out[name] = { n: 0, top1: 0, top3: 0 }, ms = []; for (const [q, ok, ctx] of cases) { const t = performance.now(), L = (await S.find(q, { ...tokyo, ...ctx })).list; ms.push(performance.now() - t); r.n++; const i = L.slice(0, 3).findIndex(ok); if (i === 0) r.top1++; if (i >= 0) r.top3++; else miss.push(`${name}: ${q} → ${L.slice(0, 3).map(x => `${x.name}(${x.city || x.kind})`).join(' / ') || 'không có gì'}`); } ms.sort((a, b) => a - b); r.ms = Math.round(ms[ms.length >> 1]); }
// 1. ga: chữ Hán, hiragana, romaji, romaji gõ sai một chữ
const isSta = s => x => x.kind === 'sta' && net.meta.ja[x.sta] === net.meta.ja[s], sample = n => Array.from({ length: n }, () => pick(live)), en = s => plain(net.meta.en[s] || '').replace(/[^a-z]/g, '');
const typo = w => { const i = 1 + Math.floor(R() * (w.length - 2)), k = R(); return k < .34 ? w.slice(0, i) + w.slice(i + 1) : k < .67 ? w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2) : w.slice(0, i) + 'aeiou'[Math.floor(R() * 5)] + w.slice(i + 1); };
await set('gaKanji', sample(150).map(s => [net.meta.ja[s], isSta(s)]));
await set('gaKana', sample(150).filter(s => net.meta.kana[s]).map(s => [net.meta.kana[s], isSta(s)]));
await set('gaRomaji', sample(150).filter(s => en(s)).map(s => [en(s), isSta(s)]));
await set('gaSaiChinhTa', sample(400).filter(s => en(s).length >= 7).slice(0, 150).map(s => [typo(en(s)), isSta(s)]));
// 2. nơi nổi tiếng: tên Nhật, Anh, Việt; vị trí đối chiếu với toạ độ tra địa chỉ của 国土地理院
const G = JSON.parse(fs.readFileSync(new URL('../pipeline/facts/landmark_gsi.json', import.meta.url))), P = fs.readFileSync(new URL('../pipeline/facts/landmarks.py', import.meta.url), 'utf8').split('\n').map(l => l.split('|')).filter(a => a.length >= 6 && G[a[0]] && /[0-9０-９一二三四五六七八九]/.test(G[a[0]][2])); // địa chỉ đối chiếu phải tới số nhà
const at = a => x => meters(G[a[0]][0], G[a[0]][1], x.lat, x.lon) < (/park|transport|university|themepark|nature/.test(a[4]) ? 2500 : 900); for (const [k, name] of [[0, 'noiNhat'], [1, 'noiAnh'], [2, 'noiViet']]) await set(name, P.filter(a => a[k]).map(a => [a[k], at(a)]));
// 3. quán, cửa hàng, phòng khám bất kỳ: gõ tên + tên quận
const shops = []; const cats = ['restaurant', 'cafe', 'convenience', 'clinic', 'supermarket', 'hotel', 'school', 'pharmacy', 'hospital', 'park'].filter(c => S.near.has(c)); while (shops.length < 200) { const s = pick(live), L = await S.byCat(pick(cats), { lat: net.sLat[s], lon: net.sLon[s] }); if (!L.length) continue; const x = pick(L), city = S.city(x.lat, x.lon); if (!city || key(x.name).length < 3) continue; shops.push([`${x.name} ${city}`, y => key(y.name.replace(/ \(.*\)$/, '')) === key(x.name.replace(/ \(.*\)$/, '')) && y.city === city]); } // chuỗi cửa hàng: chi nhánh nào cùng quận cũng đúng
await set('quanNho', shops);
// 4. địa chỉ tới cấp 丁目 (không cần mạng)
await set('diaChi', Array.from({ length: 150 }, () => { const x = S.town(Math.floor(R() * S.towns.list.length), 0); return [x.name + (R() < .5 ? `${1 + Math.floor(R() * 20)}-${1 + Math.floor(R() * 9)}` : ''), y => meters(x.lat, x.lon, y.lat, y.lon) < 700]; }));
const all = Object.values(out).reduce((a, r) => ({ n: a.n + r.n, top1: a.top1 + r.top1, top3: a.top3 + r.top3 }), { n: 0, top1: 0, top3: 0 });
if (json) console.log(JSON.stringify({ ...all, sets: out })); else { for (const [k, r] of Object.entries(out)) console.log(k.padEnd(14), `${r.top3}/${r.n} trong 3 dòng đầu (${(100 * r.top3 / r.n).toFixed(1)}%), dòng đầu ${(100 * r.top1 / r.n).toFixed(1)}%, giữa ${r.ms} ms`); console.log('tổng', all); console.log(miss.slice(0, process.argv.includes('--all') ? 999 : 60).join('\n')); }
