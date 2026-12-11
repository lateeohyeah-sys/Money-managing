// Sao lưu / khôi phục JSON và xuất CSV. Kiểm tra kỹ dữ liệu trước khi khôi phục.

import { isValidKey, cleanText } from './util.js';
import { MAX_AMOUNT } from './expr.js';

export const BACKUP_APP = 'vi-yen';
export const BACKUP_VERSION = 1;
export const MAX_FILE_BYTES = 30 * 1024 * 1024;

const LIMITS = { accounts: 200, categories: 500, transactions: 500000, recurring: 1000, goals: 200 };
const TX_TYPES = ['expense', 'income', 'transfer'];
const ACC_TYPES = ['cash', 'bank', 'credit', 'ic', 'savings', 'other'];
const FREQS = ['weekly', 'monthly', 'yearly'];

export function buildBackup(snap) {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    note: 'Bản sao lưu Ví Yên. Chứa dữ liệu tài chính cá nhân — hãy cất giữ cẩn thận.',
    data: {
      accounts: snap.accounts,
      categories: snap.categories,
      transactions: snap.transactions,
      recurring: snap.recurring,
      goals: snap.goals,
      settings: pickSettings(snap.settings),
    },
  };
}

function pickSettings(s) {
  const { expectedIncome, savingsTarget, monthStartDay, theme, warnThreshold, lastBackupAt, lastAccount, lastCategory, createdAt } = s;
  return { expectedIncome, savingsTarget, monthStartDay, theme, warnThreshold, lastBackupAt, lastAccount, lastCategory, createdAt };
}

// ---------- Kiểm tra ----------

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v);
const isColor = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
const isInt = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
const isIso = (v) => typeof v === 'string' && v.length <= 40 && !Number.isNaN(Date.parse(v));

class Collector {
  constructor() {
    this.errors = [];
  }
  add(msg) {
    if (this.errors.length < 15) this.errors.push(msg);
  }
  get full() {
    return this.errors.length >= 15;
  }
}

function text(v, max, { required = false } = {}) {
  if (v === undefined || v === null) return required ? null : '';
  if (typeof v !== 'string') return null;
  const s = cleanText(v, max);
  if (required && !s) return null;
  return s;
}

function icon(v) {
  return typeof v === 'string' && v.trim().length >= 1 && v.length <= 16 ? v.trim() : null;
}

/**
 * Kiểm tra và làm sạch bản sao lưu.
 * @returns {{ok:true, data, summary} | {ok:false, errors:string[]}}
 */
export function validateBackup(obj) {
  const c = new Collector();
  if (!isObj(obj)) return { ok: false, errors: ['File không phải bản sao lưu Ví Yên.'] };
  if (obj.app !== BACKUP_APP) return { ok: false, errors: ['File này không được tạo bởi Ví Yên.'] };
  if (!Number.isInteger(obj.version) || obj.version < 1) return { ok: false, errors: ['Thiếu thông tin phiên bản.'] };
  if (obj.version > BACKUP_VERSION) return { ok: false, errors: ['Bản sao lưu đến từ phiên bản mới hơn. Hãy cập nhật ứng dụng.'] };
  const d = obj.data;
  if (!isObj(d)) return { ok: false, errors: ['Thiếu phần dữ liệu.'] };
  for (const k of Object.keys(LIMITS)) {
    if (!Array.isArray(d[k])) {
      // Thiếu vài danh sách nhưng có dữ liệu ở danh sách khác → đây là file "nhập thêm", không phải bản sao lưu đầy đủ
      const partial = Object.keys(LIMITS).some((x) => Array.isArray(d[x]) && d[x].length > 0);
      return { ok: false, partial, errors: [`Thiếu danh sách "${k}".`] };
    }
    if (d[k].length > LIMITS[k]) return { ok: false, errors: [`Quá nhiều mục trong "${k}" (${d[k].length}).`] };
  }

  const seen = new Set();
  const uniq = (id, where) => {
    if (seen.has(where + id)) {
      c.add(`${where}: trùng mã ${id}`);
      return false;
    }
    seen.add(where + id);
    return true;
  };

  // Tài khoản
  const accounts = [];
  d.accounts.forEach((a, i) => {
    const w = `Tài khoản #${i + 1}`;
    if (!isObj(a) || !isId(a.id)) return c.add(`${w}: mã không hợp lệ`);
    if (!uniq(a.id, 'acc')) return;
    const name = text(a.name, 40, { required: true });
    if (name === null) return c.add(`${w}: thiếu tên`);
    if (!ACC_TYPES.includes(a.type)) return c.add(`${w}: loại không hợp lệ`);
    if (!isInt(a.initialBalance ?? 0, -MAX_AMOUNT * 10, MAX_AMOUNT * 10)) return c.add(`${w}: số dư không hợp lệ`);
    accounts.push({
      id: a.id, name, type: a.type, icon: icon(a.icon) || '👛', color: isColor(a.color) ? a.color : '#3a3a3c',
      initialBalance: a.initialBalance ?? 0, archived: a.archived === true,
      order: Number.isFinite(a.order) ? a.order : i, createdAt: isIso(a.createdAt) ? a.createdAt : new Date().toISOString(),
    });
  });
  if (!accounts.length && !c.errors.length) c.add('Cần ít nhất một tài khoản.');
  const accIds = new Set(accounts.map((a) => a.id));

  // Danh mục
  const categories = [];
  d.categories.forEach((x, i) => {
    const w = `Danh mục #${i + 1}`;
    if (!isObj(x) || !isId(x.id)) return c.add(`${w}: mã không hợp lệ`);
    if (!uniq(x.id, 'cat')) return;
    const name = text(x.name, 40, { required: true });
    if (name === null) return c.add(`${w}: thiếu tên`);
    if (x.kind !== 'expense' && x.kind !== 'income') return c.add(`${w}: loại không hợp lệ`);
    if (!isInt(x.budget ?? 0, 0, MAX_AMOUNT)) return c.add(`${w}: ngân sách không hợp lệ`);
    categories.push({
      id: x.id, name, kind: x.kind, icon: icon(x.icon) || '📦', color: isColor(x.color) ? x.color : '#8e8e93',
      essential: x.essential === true, fixed: x.fixed === true, budget: x.budget ?? 0, archived: x.archived === true,
      order: Number.isFinite(x.order) ? x.order : i, createdAt: isIso(x.createdAt) ? x.createdAt : new Date().toISOString(),
    });
  });
  const catKind = new Map(categories.map((x) => [x.id, x.kind]));

  // Dùng chung cho giao dịch và khoản định kỳ
  const checkMoney = (o, w) => {
    if (!TX_TYPES.includes(o.type)) return `${w}: loại giao dịch không hợp lệ`;
    if (!isInt(o.amount, 1, MAX_AMOUNT)) return `${w}: số tiền không hợp lệ`;
    if (!accIds.has(o.accountId)) return `${w}: tài khoản không tồn tại`;
    if (o.type === 'transfer') {
      if (!accIds.has(o.toAccountId)) return `${w}: tài khoản nhận không tồn tại`;
      if (o.toAccountId === o.accountId) return `${w}: chuyển vào chính tài khoản đó`;
    } else if (catKind.get(o.categoryId) !== o.type) return `${w}: danh mục không hợp lệ`;
    return null;
  };

  // Khoản định kỳ
  const recurring = [];
  d.recurring.forEach((r, i) => {
    const w = `Khoản định kỳ #${i + 1}`;
    if (!isObj(r) || !isId(r.id)) return c.add(`${w}: mã không hợp lệ`);
    if (!uniq(r.id, 'rule')) return;
    const err = checkMoney(r, w);
    if (err) return c.add(err);
    if (!FREQS.includes(r.freq)) return c.add(`${w}: tần suất không hợp lệ`);
    if (!isValidKey(r.startDate)) return c.add(`${w}: ngày bắt đầu không hợp lệ`);
    if (r.endDate != null && (!isValidKey(r.endDate) || r.endDate < r.startDate)) return c.add(`${w}: ngày kết thúc không hợp lệ`);
    if (r.lastPosted != null && !isValidKey(r.lastPosted)) return c.add(`${w}: ngày ghi gần nhất không hợp lệ`);
    recurring.push({
      id: r.id, type: r.type, amount: r.amount, accountId: r.accountId,
      toAccountId: r.type === 'transfer' ? r.toAccountId : null, categoryId: r.type === 'transfer' ? null : r.categoryId,
      note: text(r.note, 200) ?? '', freq: r.freq, startDate: r.startDate, endDate: r.endDate ?? null,
      active: r.active !== false, lastPosted: r.lastPosted ?? null,
      createdAt: isIso(r.createdAt) ? r.createdAt : new Date().toISOString(),
    });
  });
  const ruleIds = new Set(recurring.map((r) => r.id));

  // Giao dịch
  const transactions = [];
  for (let i = 0; i < d.transactions.length && !c.full; i++) {
    const t = d.transactions[i];
    const w = `Giao dịch #${i + 1}`;
    if (!isObj(t) || !isId(t.id)) {
      c.add(`${w}: mã không hợp lệ`);
      continue;
    }
    if (!uniq(t.id, 'tx')) continue;
    const err = checkMoney(t, w);
    if (err) {
      c.add(err);
      continue;
    }
    if (!isValidKey(t.date)) {
      c.add(`${w}: ngày không hợp lệ`);
      continue;
    }
    const note = text(t.note, 200);
    if (note === null) {
      c.add(`${w}: ghi chú không hợp lệ`);
      continue;
    }
    transactions.push({
      id: t.id, type: t.type, amount: t.amount, accountId: t.accountId,
      toAccountId: t.type === 'transfer' ? t.toAccountId : null, categoryId: t.type === 'transfer' ? null : t.categoryId,
      date: t.date, note, recurringId: ruleIds.has(t.recurringId) ? t.recurringId : null,
      createdAt: isIso(t.createdAt) ? t.createdAt : `${t.date}T00:00:00.000Z`,
      updatedAt: isIso(t.updatedAt) ? t.updatedAt : new Date().toISOString(),
    });
  }

  // Mục tiêu
  const goals = [];
  d.goals.forEach((g, i) => {
    const w = `Mục tiêu #${i + 1}`;
    if (!isObj(g) || !isId(g.id)) return c.add(`${w}: mã không hợp lệ`);
    if (!uniq(g.id, 'goal')) return;
    const name = text(g.name, 40, { required: true });
    if (name === null) return c.add(`${w}: thiếu tên`);
    if (!isInt(g.target, 1, MAX_AMOUNT)) return c.add(`${w}: số tiền mục tiêu không hợp lệ`);
    if (!isInt(g.saved ?? 0, 0, MAX_AMOUNT)) return c.add(`${w}: số đã tiết kiệm không hợp lệ`);
    if (g.deadline != null && !isValidKey(g.deadline)) return c.add(`${w}: hạn không hợp lệ`);
    goals.push({
      id: g.id, name, icon: icon(g.icon) || '🎯', color: isColor(g.color) ? g.color : '#257de0',
      target: g.target, saved: g.saved ?? 0, deadline: g.deadline ?? null,
      accountId: accIds.has(g.accountId) ? g.accountId : null,
      createdAt: isIso(g.createdAt) ? g.createdAt : new Date().toISOString(),
    });
  });

  // Cài đặt — chỉ nhận các khoá đã biết
  const s = isObj(d.settings) ? d.settings : {};
  const settings = {};
  if (isInt(s.expectedIncome, 0, MAX_AMOUNT)) settings.expectedIncome = s.expectedIncome;
  if (isInt(s.savingsTarget, 0, MAX_AMOUNT)) settings.savingsTarget = s.savingsTarget;
  if (isInt(s.monthStartDay, 1, 28)) settings.monthStartDay = s.monthStartDay;
  if (['auto', 'light', 'dark'].includes(s.theme)) settings.theme = s.theme;
  if (isInt(s.warnThreshold, 50, 100)) settings.warnThreshold = s.warnThreshold;
  if (isIso(s.lastBackupAt)) settings.lastBackupAt = s.lastBackupAt;
  if (isIso(s.createdAt)) settings.createdAt = s.createdAt;
  const pickRef = (o, keys, ok) => {
    const out = {};
    if (isObj(o)) for (const k of keys) if (ok(o[k])) out[k] = o[k];
    return out;
  };
  settings.lastAccount = pickRef(s.lastAccount, ['expense', 'income', 'transfer', 'transferTo'], (v) => accIds.has(v));
  settings.lastCategory = pickRef(s.lastCategory, ['expense', 'income'], (v) => catKind.has(v));

  if (c.errors.length) return { ok: false, errors: c.errors };

  const dates = transactions.map((t) => t.date).sort();
  return {
    ok: true,
    data: { accounts, categories, transactions, recurring, goals, settings },
    summary: {
      exportedAt: isIso(obj.exportedAt) ? obj.exportedAt : null,
      accounts: accounts.length,
      categories: categories.length,
      transactions: transactions.length,
      recurring: recurring.length,
      goals: goals.length,
      from: dates[0] || null,
      to: dates[dates.length - 1] || null,
    },
  };
}

// ---------- Nhập thêm (gộp, không xoá gì) ----------

const MERGE_KEYS = ['accounts', 'categories', 'transactions', 'recurring', 'goals'];

/**
 * Gộp file vào dữ liệu hiện có: mục trùng mã thì thay bằng bản trong file, mục mới thì thêm vào,
 * mục chỉ có trên máy thì giữ nguyên. Cài đặt trên máy không bị đổi.
 * File có thể chỉ chứa một vài danh sách (ví dụ chỉ giao dịch và khoản định kỳ).
 * @returns {{ok:true, items, summary} | {ok:false, errors:string[]}}
 */
export function validateMerge(current, obj) {
  if (!isObj(obj) || obj.app !== BACKUP_APP) return { ok: false, errors: ['File này không được tạo cho Ví Yên.'] };
  if (!Number.isInteger(obj.version) || obj.version < 1) return { ok: false, errors: ['Thiếu thông tin phiên bản.'] };
  if (obj.version > BACKUP_VERSION) return { ok: false, errors: ['File đến từ phiên bản mới hơn. Hãy cập nhật ứng dụng.'] };
  const d = obj.data;
  if (!isObj(d)) return { ok: false, errors: ['Thiếu phần dữ liệu.'] };
  const incoming = {};
  for (const k of MERGE_KEYS) {
    const list = d[k] ?? [];
    if (!Array.isArray(list)) return { ok: false, errors: [`Danh sách "${k}" không hợp lệ.`] };
    if (list.length > LIMITS[k]) return { ok: false, errors: [`Quá nhiều mục trong "${k}" (${list.length}).`] };
    const seenIds = new Set();
    const dup = list.map((x) => (isObj(x) ? x.id : undefined)).find((id) => seenIds.size === seenIds.add(id).size);
    if (dup !== undefined) return { ok: false, errors: [`Danh sách "${k}" có mã bị trùng: ${String(dup).slice(0, 64)}`] };
    incoming[k] = list;
  }
  if (!MERGE_KEYS.some((k) => incoming[k].length)) return { ok: false, errors: ['File không có mục nào để nhập.'] };

  // Ghép thử rồi kiểm tra cả khối như một bản sao lưu đầy đủ (tham chiếu tài khoản/danh mục được kiểm tra trên dữ liệu đã gộp)
  const combined = {};
  const counts = {};
  for (const k of MERGE_KEYS) {
    const list = [...current[k]];
    const at = new Map(list.map((x, i) => [x.id, i]));
    let added = 0;
    let updated = 0;
    for (const item of incoming[k]) {
      const id = isObj(item) ? item.id : undefined;
      if (at.has(id)) {
        list[at.get(id)] = item;
        updated++;
      } else {
        at.set(id, list.length);
        list.push(item);
        added++;
      }
    }
    combined[k] = list;
    counts[k] = { added, updated };
  }
  const r = validateBackup({ app: BACKUP_APP, version: BACKUP_VERSION, data: { ...combined, settings: {} } });
  if (!r.ok) return r;

  const items = {};
  for (const k of MERGE_KEYS) {
    const ids = new Set(incoming[k].map((x) => x.id));
    items[k] = r.data[k].filter((x) => ids.has(x.id));
  }
  // Khoản định kỳ đã có trên máy: giữ mốc "đã ghi đến ngày" mới hơn, để nhập lại cùng file không ghi bù trùng
  const oldRule = new Map(current.recurring.map((x) => [x.id, x]));
  items.recurring = items.recurring.map((x) => {
    const prev = oldRule.get(x.id)?.lastPosted;
    return prev && (!x.lastPosted || prev > x.lastPosted) ? { ...x, lastPosted: prev } : x;
  });
  const oldRules = new Set(oldRule.keys());
  return {
    ok: true,
    items,
    summary: {
      exportedAt: isIso(obj.exportedAt) ? obj.exportedAt : null,
      counts,
      newRules: items.recurring.filter((x) => !oldRules.has(x.id)),
    },
  };
}

export function parseMergeText(current, textContent) {
  let obj;
  try {
    obj = JSON.parse(textContent);
  } catch {
    return { ok: false, errors: ['File không đúng định dạng JSON.'] };
  }
  return validateMerge(current, obj);
}

export function parseBackupText(textContent) {
  let obj;
  try {
    obj = JSON.parse(textContent);
  } catch {
    return { ok: false, errors: ['File không đúng định dạng JSON.'] };
  }
  return validateBackup(obj);
}

// ---------- CSV ----------

function csvCell(v, isText) {
  let s = String(v ?? '');
  // Chống "CSV injection" khi mở bằng Excel/Numbers
  if (isText && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(snap) {
  const cat = new Map(snap.categories.map((x) => [x.id, x]));
  const acc = new Map(snap.accounts.map((x) => [x.id, x]));
  const TYPE = { expense: 'Chi tiêu', income: 'Thu nhập', transfer: 'Chuyển tiền' };
  const header = ['Ngày', 'Loại', 'Số tiền (JPY)', 'Danh mục', 'Tài khoản', 'Đến tài khoản', 'Ghi chú', 'Thiết yếu', 'Định kỳ'];
  const rows = [...snap.transactions]
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .map((t) => {
      const c = cat.get(t.categoryId);
      return [
        csvCell(t.date),
        csvCell(TYPE[t.type]),
        csvCell(t.amount),
        csvCell(c?.name || '', true),
        csvCell(acc.get(t.accountId)?.name || '', true),
        csvCell(t.type === 'transfer' ? acc.get(t.toAccountId)?.name || '' : '', true),
        csvCell(t.note, true),
        csvCell(t.type === 'expense' ? (c?.essential ? 'Có' : 'Không') : ''),
        csvCell(t.recurringId ? 'Có' : ''),
      ].join(',');
    });
  return '﻿' + [header.join(','), ...rows].join('\r\n');
}

// ---------- Lưu file (chỉ trên thiết bị — chia sẻ/lưu vào Tệp) ----------

export async function saveFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  // iPhone: bảng chia sẻ hệ thống cho phép "Lưu vào Tệp" (hoạt động cả khi mở từ màn hình chính).
  // Một số phiên bản iOS chỉ nhận chia sẻ file văn bản, nên thử thêm text/plain.
  if (typeof File === 'function' && navigator.canShare) {
    for (const type of [mime, 'text/plain']) {
      const file = new File([content], filename, { type });
      let can = false;
      try {
        can = navigator.canShare({ files: [file] });
      } catch {
        can = false;
      }
      if (!can) continue;
      try {
        await navigator.share({ files: [file], title: filename });
        return 'shared';
      } catch (e) {
        if (e?.name === 'AbortError') return 'cancelled';
        break; // lỗi khác: chuyển sang tải xuống
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return 'downloaded';
}
