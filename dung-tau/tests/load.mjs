// Nạp dữ liệu và máy tìm đường trong Node (dùng cho test, máy chủ và đo đạc).
import fs from 'node:fs';
import { readPack } from '../js/engine/pack.js';
import { Network } from '../js/engine/network.js';
import { Timetable } from '../js/engine/timetable.js';
import { Fares } from '../js/engine/fares.js';
import { Router } from '../js/engine/raptor.js';
import { Planner } from '../js/engine/planner.js';
import { Trains } from '../js/engine/trains.js';
import { View, Shapes } from '../js/engine/view.js';
export const read = f => { const b = fs.readFileSync(new URL('../data/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
export async function load() {
  const [a, b, c, d, w] = await Promise.all(['network', 'timetable', 'fares', 'shapes', 'walk'].map(f => readPack(read(f + '.bin.gz'))));
  const net = new Network(a), tt = new Timetable(b, net.nNodes), fares = new Fares(c, net); net.setWalk(w);
  const e = { net, tt, fares, router: new Router(net, tt, fares) }; e.planner = new Planner(e); e.trains = new Trains(e); e.shapes = new Shapes(d); e.view = new View(e); return e;
}
import { gunzip } from '../js/engine/pack.js';
import { Search } from '../js/engine/search.js';
// bộ tìm địa điểm đọc thẳng tệp trong data/ (không cần mạng)
export function loadSearch(e) {
  const get = async p => { try { return await gunzip(read(p)); } catch { return null; } };
  return new Search({ net: e.net, tt: e.tt, places: JSON.parse(fs.readFileSync(new URL('../data/places.json', import.meta.url))), get, getTowns: async () => readPack(read('towns.bin.gz')), getDoubt: () => gunzip(read('doubt.bin.gz')) });
}

import { Core } from '../js/engine/core.js';
// đúng bộ máy mà điện thoại chạy, đọc file từ đĩa
export async function loadCore(json = null) {
  const file = async (p, optional) => { try { const b = fs.readFileSync(new URL('../' + p, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } catch (e) { if (optional) return null; throw e; } };
  const c = new Core({ file, json }); await c.init(); return c;
}
