/* Đọc địa chỉ chép từ Google Maps, viết kiểu nào cũng được:
     日本、〒150-0001 東京都渋谷区神宮前４丁目２５−３ AG神宮前 1A
     4 Chome-25-3 Jingumae, Shibuya, Tokyo 150-0001
     Nhật Bản, 〒150-0001 Tokyo, Shibuya, Jingumae, 4-chōme−25−3
   Trả {pref, nums: [丁目, 番, 号], rest} hoặc {pref, nums, words} (chữ La-tinh, từ khu nhỏ tới khu lớn); không phải địa chỉ thì null. Tra tên khu ở search.js. */
import { chome, plain } from './text.js';
export const PREF = { tokyo: '東京都', kanagawa: '神奈川県', saitama: '埼玉県', chiba: '千葉県', ibaraki: '茨城県', tochigi: '栃木県', gunma: '群馬県', shizuoka: '静岡県', yamanashi: '山梨県' };
// cách đọc tên quận của các thành phố lớn (bảng địa danh không có)
const WARDS = { 横浜市: ['yokohama', '鶴見 tsurumi 神奈川 kanagawa 西 nishi 中 naka 南 minami 港南 konan 保土ケ谷 hodogaya 旭 asahi 磯子 isogo 金沢 kanazawa 港北 kohoku 緑 midori 青葉 aoba 都筑 tsuzuki 戸塚 totsuka 栄 sakae 泉 izumi 瀬谷 seya'], 川崎市: ['kawasaki', '川崎 kawasaki 幸 saiwai 中原 nakahara 高津 takatsu 宮前 miyamae 多摩 tama 麻生 asao'], 相模原市: ['sagamihara', '緑 midori 中央 chuo 南 minami'],
  さいたま市: ['saitama', '西 nishi 北 kita 大宮 omiya 見沼 minuma 中央 chuo 桜 sakura 浦和 urawa 南 minami 緑 midori 岩槻 iwatsuki'], 千葉市: ['chiba', '中央 chuo 花見川 hanamigawa 稲毛 inage 若葉 wakaba 緑 midori 美浜 mihama'] };
// "横浜市西区" → "yokohamashinishiku"; '' nếu không phải quận của thành phố lớn
export const wardRoma = c => { const m = c.match(/^(.+?市)(.+)区$/), w = m && WARDS[m[1]]; if (!w) return ''; const L = w[1].split(' '), i = L.indexOf(m[2]); return i < 0 ? '' : `${w[0]}shi${L[i + 1]}ku`; };
const JPREF = new RegExp(`^(${Object.values(PREF).join('|')})`), DASH = '[-‐‑‒–—−ー－]', CITY = /[\u3400-\u9fffぁ-んァ-ヶ]+?(?:市|区|町|村)/;
const ZIP = /〒?\s*\b\d{3}[-‐‑–−ー－]\d{4}\b/, HOME = /^(?:日本|japan|nh[aậ]t\s*b[aả]n)$/i;

export function readAddress(raw) {
  let s = chome(raw.normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '').replace(/\s+/g, ' ')).trim(); const zip = ZIP.test(s); s = s.replace(ZIP, ' ').trim();
  const jp = s.replace(/^日本\s*[、,]?\s*/, '').trim(), at = jp.search(new RegExp(Object.values(PREF).join('|')));
  if (at >= 0 || zip && CITY.test(jp)) { // chữ Nhật: bỏ tên quán đứng trước và tên toà nhà đứng sau
    let t = at > 0 ? jp.slice(at) : jp; const pref = t.match(JPREF)?.[1] || ''; t = t.slice(pref.length).trim(); const m = t.match(new RegExp(`^(\\D{2,30}?)\\s*(\\d+)\\s*(?:丁目|番地?|号|${DASH}|の)?\\s*(\\d+)?\\s*(?:番地?|号|${DASH}|の)?\\s*(\\d+)?`));
    if (!m || !CITY.test(m[1])) return null; const town = /^\d+\s*丁目/.test(t.slice(m[1].length).trim()); return { pref, rest: m[1].replace(/\s/g, ''), nums: [m[2], m[3], m[4]].filter(Boolean).map(Number), chome: town };
  }
  if (/[\u3040-\u30ff\u3400-\u9fff]/.test(s.split(/[,、]/).slice(0, 1).join('')) && !/chome/i.test(plain(s))) return null;
  // chữ La-tinh: "4 Chome-25-3 Jingumae", "4-chōme−25−3 AG神宮前 1A", "12-3 Ichigayadaimachi"
  const parts = s.split(/[,、]/).map(x => plain(x.normalize('NFKC')).replace(new RegExp(DASH, 'g'), '-').trim()).filter(x => x && !HOME.test(x)); let pref = '', nums = null, isChome = false; const words = [];
  for (const p of parts) {
    const w = p.replace(/\s*(?:-?(?:to|ken)|prefecture|metropolis)$/, ''), c = p.match(/(\d+)\s*-?\s*cho-?me(?:\s*-?\s*(\d+))?(?:\s*-\s*(\d+))?\s*/), n = !c && (p.match(/^(\d+)(?:-(\d+))?(?:-(\d+))?(?:\s+|$)/) || zip && p.match(/\s(\d+)-(\d+)(?:-(\d+))?\s+(?=[a-z' -]+$)/)); // sau tên quán: "Shibuya Parco 15-1 Udagawacho"
    if (PREF[w] && (pref === '' || zip)) { if (!pref) { pref = PREF[w]; continue; } }
    if ((c || n) && !nums) { const m = c || n; nums = [m[1], m[2], m[3]].filter(Boolean).map(Number); isChome = !!c; const a = p.slice(0, m.index).trim(), b = p.slice(m.index + m[0].length).trim(); if (a) words.push(a); if (/^[a-z][a-z' -]*$/.test(b)) words.push(b); continue; }
    words.push(p);
  }
  if (!words.length || words.length > 7 || !(nums && (isChome || zip || pref || words.length > 1 && words.some(w => / (city|ward)$/.test(w))) || zip && pref)) return null;
  return { pref, nums: nums || [], chome: isChome, words, zip };
}
