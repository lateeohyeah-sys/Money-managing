// Gom toàn bộ nhân vật, theo thứ tự phe (danh sách và nút trước/sau dùng thứ tự này).
import { HONG_HUNG_1 } from './hong-hung-1.js';
import { HONG_HUNG_2 } from './hong-hung-2.js';
import { HONG_HUNG_3 } from './hong-hung-3.js';
import { PHAN_BO } from './phan-bo.js';
import { DONG_ANH } from './dong-anh.js';
import { DONG_ANH_2 } from './dong-anh-2.js';
import { DOC_XA } from './doc-xa.js';
import { DOC_XA_2 } from './doc-xa-2.js';
import { KHAC } from './khac.js';
import { JA_HONG_HUNG_1 } from './ja-hong-hung-1.js';
import { JA_HONG_HUNG_2 } from './ja-hong-hung-2.js';
import { JA_HONG_HUNG_3 } from './ja-hong-hung-3.js';
import { JA_PHAN_BO } from './ja-phan-bo.js';
import { JA_DONG_ANH } from './ja-dong-anh.js';
import { JA_DONG_ANH_2 } from './ja-dong-anh-2.js';
import { JA_DOC_XA } from './ja-doc-xa.js';
import { JA_DOC_XA_2 } from './ja-doc-xa-2.js';
import { JA_KHAC } from './ja-khac.js';
import { JA_KHAC_2 } from './ja-khac-2.js';

export const CHARACTERS = [
  ...HONG_HUNG_1,
  ...HONG_HUNG_2,
  ...HONG_HUNG_3,
  ...PHAN_BO,
  ...DONG_ANH,
  ...DONG_ANH_2,
  ...DOC_XA,
  ...DOC_XA_2,
  ...KHAC,
];

export const BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));

// Bản tiếng Nhật kể kiểu nói chuyện với bạn bè, theo mã nhân vật (xem chú thích đầu các file ja-*.js).
export const JA = {
  ...JA_HONG_HUNG_1,
  ...JA_HONG_HUNG_2,
  ...JA_HONG_HUNG_3,
  ...JA_PHAN_BO,
  ...JA_DONG_ANH,
  ...JA_DONG_ANH_2,
  ...JA_DOC_XA,
  ...JA_DOC_XA_2,
  ...JA_KHAC,
  ...JA_KHAC_2,
};
