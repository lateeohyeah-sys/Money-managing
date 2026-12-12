// Gom toàn bộ nhân vật.
import { HONG_HUNG_1 } from './hong-hung-1.js';
import { HONG_HUNG_2 } from './hong-hung-2.js';
import { PHAN_BO } from './phan-bo.js';
import { DONG_ANH } from './dong-anh.js';
import { DOC_XA } from './doc-xa.js';
import { KHAC } from './khac.js';

export const CHARACTERS = [...HONG_HUNG_1, ...HONG_HUNG_2, ...PHAN_BO, ...DONG_ANH, ...DOC_XA, ...KHAC];

export const BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));
