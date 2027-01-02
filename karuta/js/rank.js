// Chức vụ: lên theo số thẻ đã vững. Mỗi lần lên có một tờ 辞令 (quyết định bổ nhiệm).
export const RANKS = [
  { jp: '新人', kana: 'しんじん', from: 0 },
  { jp: '先輩', kana: 'せんぱい', from: 15 },
  { jp: '主任', kana: 'しゅにん', from: 40 },
  { jp: '係長', kana: 'かかりちょう', from: 65 },
  { jp: '課長', kana: 'かちょう', from: 90 },
  { jp: '部長', kana: 'ぶちょう', from: 115 },
  { jp: '社長', kana: 'しゃちょう', from: 140 },
  { jp: '会長', kana: 'かいちょう', from: 230 },
  { jp: '名誉会長', kana: 'めいよかいちょう', from: 320 },
];
export const rankAt = (solid) => RANKS.findLastIndex((r) => solid >= r.from);
export const nextRank = (i) => RANKS[i + 1] || null;
