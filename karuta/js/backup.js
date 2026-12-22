// Sao lưu và khôi phục tiến độ bằng một file JSON nhỏ.
import { APP_VERSION } from './version.js';
import { isoDay } from './days.js';
import { cleanState, mergeStates } from './state.js';

const APP = 'karuta-cong-so';

export const fileName = (day) => `karuta-cong-so-${isoDay(day)}.json`;

export function pack(st) {
  const { session, aside, ...rest } = st;
  return JSON.stringify({ app: APP, version: APP_VERSION, saved: new Date(st.at || Date.now()).toISOString(), data: rest });
}

/** Đọc file sao lưu. Ném lỗi tiếng Việt nếu không phải file của app. */
export function unpack(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('File này không đọc được. Hãy chọn file karuta-cong-so-….json đã lưu trước đó.');
  }
  if (raw?.app !== APP || typeof raw.data !== 'object' || raw.data === null) {
    throw new Error('Đây không phải file sao lưu của Karuta công sở.');
  }
  const st = cleanState(raw.data);
  st.session = null;
  st.aside = null;
  return st;
}

export const count = (st) => Object.keys(st.cards).length;
export { mergeStates };
