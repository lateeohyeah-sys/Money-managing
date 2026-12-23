// Đọc cách ghi chữ trong dữ liệu: {漢字|かんじ} là furigana, *…* là phần nhấn.

const RUBY = /\{([^|{}]*)\|([^{}]*)\}/g;

/** Chỉ mặt chữ, bỏ furigana và dấu nhấn. */
export const plain = (m) => m.replace(RUBY, '$1').replace(/\*/g, '');

/** Đọc hẳn ra kana. */
export const kana = (m) => m.replace(RUBY, '$2').replace(/\*/g, '');

/** Chuyển katakana sang hiragana để tìm kiếm không phân biệt. */
export const toHira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** Tách kana thành từng phách: きゃ là một, っ ん ー mỗi cái một. */
export const morae = (s) => s.match(/.[ゃゅょぁぃぅぇぉャュョァィゥェォ]?/g) || [];

/** "ねま'わし" → [[{t:'ね'}, {t:'ま', up:true}, {t:'わし'}]]: mỗi cụm chia thành đoạn thấp và đoạn cao. */
export const pitchRuns = (text) =>
  text.split(' ').map((phrase) => {
    const [a, b] = phrase.split("'");
    const high = morae(a);
    // Phách đầu thấp, trừ khi chính nó là chỗ hạ giọng (かど trong 角が立つ)
    const low = high.length > 1 ? high.shift() : '';
    return [low && { t: low }, { t: high.join(''), up: true, drop: Boolean(b) }, b && { t: b }].filter(Boolean);
  });

/** Tách "a*b*c" thành [[false,'a'],[true,'b'],[false,'c']] (bỏ mảnh rỗng). i là thứ tự mảnh theo dấu *. */
export function parts(m) {
  return m
    .split('*')
    .map((t, i) => ({ t, hl: i % 2 === 1, i }))
    .filter((p) => p.t);
}

/** Tách ruby: [{t:'漢字', r:'かんじ'}, {t:'かな'}] */
export function rubyRuns(m) {
  const out = [];
  let at = 0;
  for (const x of m.matchAll(RUBY)) {
    if (x.index > at) out.push({ t: m.slice(at, x.index) });
    out.push({ t: x[1], r: x[2] });
    at = x.index + x[0].length;
  }
  if (at < m.length) out.push({ t: m.slice(at) });
  return out;
}

const VN = { à: 'a', á: 'a', ả: 'a', ã: 'a', ạ: 'a' };
/** Bỏ dấu tiếng Việt, viết thường: để gõ "hau qua" vẫn tìm ra "hậu quả". */
export const fold = (s) =>
  s
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[àáảãạ]/g, (c) => VN[c]);

// ---------- Romaji (để gõ "nemawashi" tìm ra 根回し) ----------

const BASE = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko', さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to', な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo', ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo', だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo', ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
};
const SMALL = { ゃ: 'a', ゅ: 'u', ょ: 'o', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o' };

export function romaji(s) {
  let out = '';
  let double = false;
  for (const c of toHira(s)) {
    if (c === 'っ') {
      double = true;
      continue;
    }
    if (c === 'ー') continue;
    if (SMALL[c]) {
      const y = 'ゃゅょ'.includes(c) && !/(sh|ch|j)i$/.test(out) ? 'y' : '';
      out = out.replace(/[aiueo]$/, '') + y + SMALL[c];
      continue;
    }
    let r = BASE[c] || '';
    if (double && r) r = (r.startsWith('ch') ? 't' : r[0]) + r;
    double = false;
    out += r;
  }
  return out;
}
/** Gộp trường âm: "mikiri hassha", "tataki dai", "dankon" gõ kiểu nào cũng khớp. */
export const looseRomaji = (s) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/ou|oo/g, 'o').replace(/uu/g, 'u');
