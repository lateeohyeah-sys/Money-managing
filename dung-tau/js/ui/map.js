// Bản đồ: chọn một điểm, hoặc xem đường đi. Nền OpenStreetMap tải từ OpenFreeMap khi có mạng;
// đường ray và ga lấy từ dữ liệu có sẵn nên mất mạng vẫn thấy.
import { h, put, icon, toast } from './dom.js';
import { t, metersText, dur } from '../i18n.js';
import { S } from '../store.js';
import { app, dec, getPlan } from '../state.js';
import { call } from '../rpc.js';
import { bar, iconBtn, spinner, hm } from './parts.js';
import { back, go } from '../nav.js';
import { choose, placeRow } from './picker.js';
import { pickRoute } from './detail.js';
import { locate, refPoint } from '../geo.js';

const FREE = 'https://tiles.openfreemap.org', OSRM = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/';
let lib = null;
function load() {
  return (lib ||= new Promise((ok, no) => {
    document.head.append(h('link', { rel: 'stylesheet', href: 'vendor/maplibre-gl/maplibre-gl.css' }));
    document.head.append(h('script', { src: 'vendor/maplibre-gl/maplibre-gl-csp.js', onload: () => { const m = window.maplibregl; if (!m) return no(new Error('maplibre')); m.setWorkerUrl(new URL('vendor/maplibre-gl/maplibre-gl-csp-worker.js', document.baseURI).href); ok(m); }, onerror: () => { lib = null; no(new Error('maplibre')); } }));
  }));
}
const dark = () => (S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches));
const blank = d => ({ version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': d ? '#1b1f27' : '#eef0f3' } }] });
async function style() { // kiểu bản đồ; không tải được thì nền trống
  if (!S.net.map || navigator.onLine === false) return [blank(dark()), false];
  const c = new AbortController(), k = setTimeout(() => c.abort(), 6000); try { const r = await fetch(`${FREE}/styles/${dark() ? 'dark' : 'positron'}`, { signal: c.signal, credentials: 'omit' }); if (!r.ok) throw 0; return [await r.json(), true]; } catch { return [blank(dark()), false]; } finally { clearTimeout(k); }
}
const line = c => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } }), coll = f => ({ type: 'FeatureCollection', features: f });
// nhãn vẽ bằng thẻ HTML để chữ Nhật hiện được cả khi không có bộ chữ của bản đồ
const pin = (text, cls, sub, lead) => h('div', { class: 'mk ' + cls }, h('i'), text ? h('span', { lang: 'ja' }, lead ? h('small', { class: 'ld' }, lead) : null, text, sub ? h('small', null, sub) : null) : null);

// nhãn không đè lên nhau: thử lần lượt bên phải, trái, dưới, trên; hết chỗ thì chỉ để lại chấm tròn
function tidy(map, marks) {
  const W = map.getContainer().clientWidth, used = [];
  for (const { el, at } of marks) {
    const s = el.querySelector('span'), p = map.project(at), w = s.offsetWidth, k = s.offsetHeight, side = [['', 12, -k / 2], ['lf', -12 - w, -k / 2], ['dn', -w / 2, 12], ['up', -w / 2, -12 - k]].find(([, x, y]) => {
      const r = [p.x + x, p.y + y, p.x + x + w, p.y + y + k]; if (r[0] < 2 || r[2] > W - 2 || used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1])) return false; used.push(r); return true; });
    el.classList.remove('lf', 'dn', 'up'); if (side?.[0]) el.classList.add(side[0]); s.style.visibility = side ? '' : 'hidden';
  }
}

async function make(box, opt) {
  const [m, [st, net]] = await Promise.all([load(), style()]); const map = new m.Map({ container: box, style: st, attributionControl: false, dragRotate: false, pitchWithRotate: false, maxZoom: 18, minZoom: 6, maxBounds: [[137.2, 33.6], [142.2, 38]], ...opt });
  map.touchZoomRotate.disableRotation(); map.addControl(new m.AttributionControl({ compact: true, customAttribution: net ? '' : '© Mini Tokyo 3D' }), 'bottom-left'); map.addControl(new m.NavigationControl({ showCompass: false }), 'bottom-right');
  if (!net) toast(t('mapOffline')); await new Promise(r => (map.loaded() ? r() : map.once('load', r))); return { m, map };
}
async function rails(map, faint) {
  const n = await call('network'); map.addSource('rail', { type: 'geojson', data: coll(n.lines.map(L => ({ ...line(L.coords), properties: { c: L.color } }))) }); map.addSource('sta', { type: 'geojson', data: coll(n.stations.map(s => ({ type: 'Feature', properties: { ja: s[2], id: s[4] }, geometry: { type: 'Point', coordinates: [s[0], s[1]] } }))) });
  map.addLayer({ id: 'rail', type: 'line', source: 'rail', layout: { 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': ['interpolate', ['linear'], ['zoom'], 8, .8, 14, 3], 'line-opacity': faint ? .35 : .8 } });
  map.addLayer({ id: 'sta', type: 'circle', source: 'sta', minzoom: 10.5, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10.5, 1.6, 15, 6], 'circle-color': dark() ? '#1b1f27' : '#fff', 'circle-stroke-color': dark() ? '#cfd6e0' : '#2a3442', 'circle-stroke-width': 1.4 } }); return n;
}

function pickView(el, w, r) {
  let dead = false, map = null, seq = 0; const box = h('div', { class: 'mapbox' }), info = h('div', { class: 'mapinfo' }, h('p', { class: 'hint' }, t('moveMap'))); let cur = null;
  const upd = async () => { const c = map.getCenter(), k = ++seq, p = await call('place', +c.lat.toFixed(6), +c.lng.toFixed(6)).catch(() => null); if (k !== seq || dead || !p) return; cur = { name: p.city ? `${t('point')} · ${p.city}` : t('point'), lat: p.lat, lon: p.lon, city: p.city }; const near = await call('near', p.lat, p.lon, 2).catch(() => []); if (k !== seq || dead) return; put(info, h('button', { class: 'btn pri big', onclick: () => choose(w, cur, 2, r) }, icon('check'), t('setHere')), p.city ? h('p', { class: 'hint', lang: 'ja' }, p.city) : null, h('ul', { class: 'plain' }, near.map(s => placeRow(s, x => choose(w, x, 2, r))))); };
  el.append(h('div', { class: 'mapview' }, bar(t('pickMap'), back, iconBtn('gps', t('here'), async () => { toast(t('locating')); const p = await locate(); if (p.error) toast(p.error, 4500); else map?.flyTo({ center: [p.lon, p.lat], zoom: 16 }); })), h('div', { class: 'mapwrap' }, box, h('div', { class: 'xhair', 'aria-hidden': 'true' }, icon('pin', 40))), info));
  const at = refPoint(w === 'lich' ? app.near : app.form[w] || app.form[w === 'to' ? 'from' : 'to']);
  make(box, { center: [at.lon || 139.7454, at.lat || 35.702], zoom: at.lat ? 14.5 : 11 }).then(async r => { if (dead) { r.map.remove(); return; } map = r.map; await rails(map); map.on('moveend', upd); map.on('click', 'sta', e => map.flyTo({ center: e.features[0].geometry.coordinates, zoom: Math.max(15, map.getZoom()) })); upd(); }).catch(() => { put(box, h('p', { class: 'hint center' }, t('mapFail'))); });
  return () => { dead = true; map?.remove(); };
}

async function osrm(a, b) { // đường đi bộ thật, chỉ khi người dùng cho phép và đang có mạng
  if (!S.net.walk || navigator.onLine === false) return null; const c = new AbortController(), k = setTimeout(() => c.abort(), 6000);
  try { const r = await fetch(`${OSRM}${a.map(x => x.toFixed(5))};${b.map(x => x.toFixed(5))}?overview=full&geometries=geojson`, { signal: c.signal, credentials: 'omit' }), j = await r.json(), x = j.routes?.[0]; return x ? { m: Math.round(x.distance), coords: x.geometry.coordinates } : null; } catch { return null; } finally { clearTimeout(k); }
}
function routeView(el, raw, key, at) {
  const q = dec(raw || ''); if (!q) { go('', {}, true); return null; } let dead = false, map = null; const box = h('div', { class: 'mapbox' }, spinner(t('loading'))), info = h('div', { class: 'mapinfo slim' }); el.append(h('div', { class: 'mapview' }, bar(t('map'), back), h('div', { class: 'mapwrap' }, box), info));
  (async () => {
    const p = await getPlan(q, { at }), i = pickRoute(p, key); if (dead) return; if (i < 0) { go('kq', { q: encodeURIComponent(raw) }, true); return; } const R = p.routes[i], tr = await call('track', p.id, i); put(box); const r = await make(box, { center: tr.rides[0].coords[0], zoom: 11 }); if (dead) { r.map.remove(); return; } map = r.map; const { m } = r, B = new m.LngLatBounds(), marks = [], mark = (e, at, rank) => { new m.Marker({ element: e, anchor: 'center' }).setLngLat(at).addTo(map); if (e.querySelector('span')) marks.push({ el: e, at, rank }); }; await rails(map, true);
    // mỗi ga đổi một nhãn, và nhãn ga xuống được giành chỗ trước: đó là thứ người ta mở bản đồ ra để tìm
    const rides = R.segs.filter(z => z.kind === 'ride'), stop = (x, k, s, j) => { const end = j === x.stops.length - 1, fin = end && k === rides.length - 1; if (!end && (j || (k && tr.rides[k - 1].stops.at(-1).ja === s.ja))) return pin('', j ? 'mid' : 'end'); return pin(s.ja, fin ? 'end off' : 'end', hm(end ? rides[k].arr : rides[k].dep), end ? t(fin ? 'getOff' : 'chAt') : ''); };
    tr.rides.forEach((x, k) => { map.addSource('r' + k, { type: 'geojson', data: line(x.coords) }); map.addLayer({ id: 'c' + k, type: 'line', source: 'r' + k, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': dark() ? '#000' : '#fff', 'line-width': 10 } }); map.addLayer({ id: 'l' + k, type: 'line', source: 'r' + k, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': x.color, 'line-width': 6 } }); x.coords.forEach(c => B.extend(c)); x.stops.forEach((s, j) => mark(stop(x, k, s, j), s.at, j < x.stops.length - 1 ? 3 : k === rides.length - 1 ? 1 : 2)); });
    const walks = []; for (const [k, f] of tr.foot.entries()) { B.extend(f.a); B.extend(f.b); map.addSource('w' + k, { type: 'geojson', data: line([f.a, f.b]) }); map.addLayer({ id: 'w' + k, type: 'line', source: 'w' + k, layout: { 'line-cap': 'round' }, paint: { 'line-color': '#3b82f6', 'line-width': 5, 'line-dasharray': [.2, 1.8] } }); osrm(f.a, f.b).then(x => { if (!x || dead) return; map.getSource('w' + k)?.setData(line([f.a, ...x.coords, f.b])); walks[k] = x.m; const total = walks.reduce((s, z) => s + (z || 0), 0); put(info, h('p', null, icon('walk', 18), ` ${metersText(total)} · ${dur(Math.ceil(total / (S.speedKmh * 1000 / 60)))} `, h('small', { class: 'hint' }, t('osrm')))); }); }
    for (const [pt, c] of [[q.from, 'from'], [q.to, 'to']]) if (Number.isFinite(pt.lat) && !pt.id) { mark(pin(pt.here ? t('here') : pt.name, c), [pt.lon, pt.lat], 0); B.extend([pt.lon, pt.lat]); }
    map.fitBounds(B, { padding: { top: 50, bottom: 60, left: 50, right: 70 }, maxZoom: 15.5, duration: 0 }); marks.sort((a, b) => a.rank - b.rank); tidy(map, marks); map.on('moveend', () => tidy(map, marks));
  })().catch(() => { if (!dead) put(box, h('p', { class: 'hint center' }, t('mapFail'))); });
  return () => { dead = true; map?.remove(); };
}
export const mapScreen = (el, p) => (p.w ? pickView(el, p.w === 'from' || p.w === 'lich' ? p.w : 'to', p.r) : routeView(el, p.q, p.k, p.a));
