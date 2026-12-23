// Chuẩn hoá chữ để tìm kiếm: Kanji/Kana/Romaji/Anh/Việt. Bản Python tương ứng: pipeline/lib/text.py (test so khớp hai bản).
const OLD = '澤沢邊辺邉辺廣広濱浜﨑崎髙高國国學学齋斎齊斎斉斎龍竜櫻桜壽寿榮栄嶋島會会醫医藥薬驛駅圓円澁渋瀧滝檜桧靜静鐵鉄豐豊條条惠恵眞真嶽岳曾曽籠篭鷗鴎冨富峯峰舘館壺壷澪澪圖図實実對対德徳繪絵藝芸讀読賣売臺台灣湾萬万與与礒磯埜野埼崎';
const MAP = new Map(); for (let i = 0; i < OLD.length; i += 2) MAP.set(OLD[i], OLD[i + 1]);
'ぁあぃいぅうぇえぉおっつゃやゅゆょよゎわぢじづずゐいゑえゔぶ'.match(/../g).forEach(p => MAP.set(p[0], p[1]));
const GA = /([\u3400-\u9fff々])[ヶケヵカがゖけか](?=[\u3400-\u9fff])/g;
export function key(s) {
  s = s.normalize('NFKC').replace(/𠮷/gu, '吉').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/đ/g, 'd').replace(GA, '$1が');
  let o = '';
  for (let c of s) {
    const u = c.codePointAt(0);
    if (u >= 0x30a1 && u <= 0x30f6) c = String.fromCharCode(u - 0x60);
    c = MAP.get(c) || c; const v = c.codePointAt(0);
    if ((v >= 48 && v <= 57) || (v >= 97 && v <= 122) || (v >= 0x3041 && v <= 0x3096) || (v >= 0x3400 && v <= 0x9fff) || v === 0x3005 || v > 0xffff || (v >= 0xac00 && v <= 0xd7a3)) o += c;
  }
  return o;
}
export const hashOf = (k, n) => { const a = [...k]; return ((a[0].codePointAt(0) * 131 + (a[1] ? a[1].codePointAt(0) : 0)) * 2654435761 % 4294967296 >>> 8) % n; };

// romaji về một dạng chung: Shimbashi = Shinbashi, Ohmiya = Ōmiya = Omiya, sinjyuku = shinjuku…
export function roma(s) {
  s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
  return s.replace(/cch|tch/g, 'ch').replace(/l/g, 'r').replace(/sch/g, 'sh').replace(/zy|jy/g, 'j').replace(/zi/g, 'ji').replace(/zu|du|dzu/g, 'zu').replace(/di/g, 'ji').replace(/sy/g, 'sh').replace(/ty|cy/g, 'ch').replace(/si/g, 'shi').replace(/ti/g, 'chi').replace(/(^|[^s])tu/g, '$1tsu').replace(/(^|[^cs])hu/g, '$1fu')
    .replace(/o[uo]+/g, 'o').replace(/oh(?![aeiou])/g, 'o').replace(/uu/g, 'u').replace(/m(?=[bpm])/g, 'n').replace(/([a-z])\1+/g, '$1');
}
// hiragana → romaji (Hepburn), rồi về dạng chung
const K = { あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko', さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so', た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to', な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho', ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo', ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', を: 'o', ん: 'n', が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo', だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo', ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po', ゔ: 'vu', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o' };
export function kanaRoma(s) {
  s = s.normalize('NFKC').replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)); let o = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i], n = s[i + 1];
    if (c === 'っ') { const k = K[n]; if (k) o += k[0] === 'c' ? 't' : k[0]; continue; }
    if (c === 'ー') continue;
    if ('ゃゅょ'.includes(n) && K[c]) { const y = { ゃ: 'ya', ゅ: 'yu', ょ: 'yo' }[n], b = K[c]; o += /^(shi|chi|ji)$/.test(b) ? b.slice(0, -1) + y[1] : b.slice(0, -1) + y; i++; continue; }
    if ('ぁぃぅぇぉ'.includes(n) && 'ふうてでとどしじちゔ'.includes(c)) { const v = K[n]; o += ({ ふ: 'f', う: 'w', て: 't', で: 'd', と: 't', ど: 'd', し: 'sh', じ: 'j', ち: 'ch', ゔ: 'v' })[c] + v; i++; continue; }
    if (K[c]) o += K[c]; else if (/[a-z0-9]/i.test(c)) o += c;
  }
  return o;
}
// romaji → hiragana (đủ dùng để tìm tên cửa hàng viết kana); null nếu có đoạn không phải romaji
const RK = new Map(Object.entries(K).filter(([k]) => !'ぁぃぅぇぉぢづを'.includes(k)).map(([k, v]) => [v, k]));
for (const [b, k] of [['k', 'き'], ['g', 'ぎ'], ['n', 'に'], ['h', 'ひ'], ['b', 'び'], ['p', 'ぴ'], ['m', 'み'], ['r', 'り']]) for (const [v, y] of [['a', 'ゃ'], ['u', 'ゅ'], ['o', 'ょ']]) RK.set(b + 'y' + v, k + y);
for (const [b, k] of [['sh', 'し'], ['ch', 'ち'], ['j', 'じ']]) { for (const [v, y] of [['a', 'ゃ'], ['u', 'ゅ'], ['o', 'ょ'], ['e', 'ぇ']]) RK.set(b + v, k + y); }
for (const [r, k] of [['si', 'し'], ['ti', 'ち'], ['tu', 'つ'], ['hu', 'ふ'], ['zi', 'じ'], ['fa', 'ふぁ'], ['fi', 'ふぃ'], ['fe', 'ふぇ'], ['fo', 'ふぉ'], ['wi', 'うぃ'], ['we', 'うぇ'], ['va', 'ゔぁ'], ['vi', 'ゔぃ'], ['la', 'ら'], ['li', 'り'], ['lu', 'る'], ['le', 'れ'], ['lo', 'ろ'], ['sya', 'しゃ'], ['syu', 'しゅ'], ['syo', 'しょ'], ['tya', 'ちゃ'], ['tyu', 'ちゅ'], ['tyo', 'ちょ'], ['jya', 'じゃ'], ['jyu', 'じゅ'], ['jyo', 'じょ'], ['wo', 'を']]) RK.set(r, k);
export function romaKana(s) {
  s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, ''); let o = '';
  for (let i = 0; i < s.length;) {
    if (i + 1 < s.length && s[i] === s[i + 1] && !'aiueon'.includes(s[i])) { o += 'っ'; i++; continue; }
    let hit = 0; for (const n of [3, 2, 1]) { const k = RK.get(s.slice(i, i + n)); if (k && s.length >= i + n) { o += k; i += n; hit = 1; break; } }
    if (hit) continue; if (s[i] === 'n' || (s[i] === 'm' && 'bpm'.includes(s[i + 1]))) { o += 'ん'; i++; continue; }
    if (i >= s.length - 2 && o.length > 1 && !/[aiueo]/.test(s.slice(i))) return o; return null; // chữ cuối đang gõ dở
  }
  return o;
}
// khoảng cách sửa chữ (thêm/bớt/thay/đảo hai chữ kề nhau), dừng sớm khi vượt max
export function edit(a, b, max) {
  const n = a.length, m = b.length; if (Math.abs(n - m) > max) return max + 1; let p2 = null, p = Array.from({ length: m + 1 }, (_, i) => i);
  for (let i = 1; i <= n; i++) { const c = [i]; let lo = i; for (let j = 1; j <= m; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c[j] = v; if (v < lo) lo = v; } if (lo > max) return max + 1; p2 = p; p = c; }
  return p[m];
}
// số nhỏ nhất phải sửa để a khớp với phần ĐẦU của b (gõ dở)
export function editPrefix(a, b, max) {
  const n = a.length, m = Math.min(b.length, n + max); let p = Array.from({ length: m + 1 }, (_, i) => i), p2 = null;
  for (let i = 1; i <= n; i++) { const c = [i]; let lo = i; for (let j = 1; j <= m; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c[j] = v; if (v < lo) lo = v; } if (lo > max) return max + 1; p2 = p; p = c; }
  return Math.min(...p);
}
export const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
const KN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
export const kanjiNum = s => { let v = 0, c = 0; for (const x of s) { if (x === '十') { v += (c || 1) * 10; c = 0; } else c = KN[x] || 0; } return v + c; };
// "五丁目" → "5丁目"
export const chome = s => s.normalize('NFKC').replace(/([一二三四五六七八九十]+)(?=丁目)/g, m => String(kanjiNum(m)));
