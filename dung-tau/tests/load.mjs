// Nạp dữ liệu và máy tìm đường trong Node (dùng cho test, máy chủ và đo đạc).
import fs from 'node:fs';
import { readPack } from '../js/engine/pack.js';
import { Network } from '../js/engine/network.js';
import { Timetable } from '../js/engine/timetable.js';
import { Fares } from '../js/engine/fares.js';
import { Router } from '../js/engine/raptor.js';
export const read = f => { const b = fs.readFileSync(new URL('../data/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
export async function load() {
  const [a, b, c] = await Promise.all(['network', 'timetable', 'fares'].map(f => readPack(read(f + '.bin.gz'))));
  const net = new Network(a), tt = new Timetable(b, net.nNodes), fares = new Fares(c, net);
  return { net, tt, fares, router: new Router(net, tt, fares) };
}
