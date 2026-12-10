import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  weekRange,
  weekDays,
  planWeek,
  weekTarget,
  dayTotals,
  setsText,
  recommend,
  videoDoneDate,
  lastTest,
  bestSet,
  weekHistory,
  streakWeeks,
  testDue,
} from '../js/plan.js';
import { addDays } from '../js/util.js';

// Tuần 7/12 (Thứ hai) – 13/12/2026 (Chủ nhật).
const MON = '2026-12-07';
const TUE = '2026-12-08';
const WED = '2026-12-09';
const THU = '2026-12-10';
const FRI = '2026-12-11';
const SAT = '2026-12-12';
const SUN = '2026-12-13';
const RANGE = { start: MON, end: SUN };

const hop = { id: 'hop', kind: 'reps', weeklyTarget: 60, perSet: 3, days: [1, 3, 5, 6], testable: true };
const hspu = { id: 'hspu', kind: 'reps', weeklyTarget: 20, perSet: 1, days: [1, 3, 5], testable: true };
const neg = { id: 'neg', kind: 'reps', weeklyTarget: 10, perSet: 2, days: [1, 3, 5] };
const video = { id: 'video', kind: 'count', weeklyTarget: 5, perSet: 1, days: [1, 2, 3, 4, 5] };
// Mục tiêu bạn chọn từ bản 1.1
const hop500 = { ...hop, weeklyTarget: 500 };
const hspu75 = { ...hspu, weeklyTarget: 75, perSet: 5 };

const totals = (o = {}) => Object.fromEntries(weekDays(RANGE).map((k) => [k, o[k] || 0]));
let n = 0;
const log = (activityId, date, reps, sets = 1, extra = {}) => ({ id: `l${++n}`, activityId, date, reps, sets, ...extra });

test('tuần bắt đầu Thứ hai hoặc Chủ nhật', () => {
  assert.deepEqual(weekRange(THU, 1), { start: MON, end: SUN });
  assert.deepEqual(weekRange(SUN, 1), { start: MON, end: SUN });
  assert.deepEqual(weekRange(MON, 1), { start: MON, end: SUN });
  assert.deepEqual(weekRange(THU, 0), { start: '2026-12-06', end: SAT });
  assert.deepEqual(weekRange(SUN, 0), { start: SUN, end: '2026-12-19' });
  // qua năm mới
  assert.deepEqual(weekRange('2027-01-01', 1), { start: '2026-12-28', end: '2027-01-03' });
});

test('đầu tuần: chia đều mục tiêu cho các buổi tập', () => {
  const p = planWeek(hop, totals(), RANGE, MON);
  assert.equal(p.target, 60);
  assert.equal(p.firstWeek, false);
  assert.deepEqual(p.planned, [MON, WED, FRI, SAT]);
  assert.equal(p.perSession, 15);
  assert.equal(p.cap, 23); // 1,5 × 15 làm tròn lên
  assert.equal(p.todayGoal, 15);
  assert.equal(p.todayLeft, 15);
  assert.equal(p.status, 'todo');
  assert.equal(p.shortfall, 0);
});

test('làm đúng kế hoạch thì mỗi buổi vẫn 15 hop', () => {
  const p = planWeek(hop, totals({ [MON]: 15 }), RANGE, WED);
  assert.equal(p.todayGoal, 15);
  assert.equal(p.weekLeft, 45);
});

test('lỡ buổi: phần thiếu dồn sang các buổi sau nhưng không quá 1,5 lần', () => {
  // Lỡ Thứ hai: 60 chia cho 3 buổi còn lại
  assert.equal(planWeek(hop, totals(), RANGE, WED).todayGoal, 20);
  // Lỡ cả Thứ hai và Thứ tư: 30/buổi nhưng chặn ở 23, báo trước phần không kịp
  const p = planWeek(hop, totals(), RANGE, FRI);
  assert.equal(p.todayGoal, 23);
  assert.equal(p.shortfall, 60 - 23 * 2);
});

test('trạng thái: đã đủ hôm nay, ngày nghỉ, đủ tuần, lỡ, không đặt mục tiêu', () => {
  assert.equal(planWeek(hop, totals({ [MON]: 15 }), RANGE, MON).status, 'today-done');
  const rest = planWeek(hop, totals({ [MON]: 15 }), RANGE, TUE);
  assert.equal(rest.status, 'rest');
  assert.equal(rest.todayGoal, 0);
  assert.equal(planWeek(hop, totals({ [MON]: 30, [WED]: 30 }), RANGE, THU).status, 'done');
  const missed = planWeek(hop, totals({ [MON]: 20, [WED]: 20 }), RANGE, SUN);
  assert.equal(missed.status, 'missed');
  assert.equal(missed.weekLeft, 20);
  assert.equal(planWeek({ ...hop, weeklyTarget: 0 }, totals(), RANGE, MON).status, 'free');
});

test('làm vượt phần hôm nay thì các buổi sau nhẹ đi', () => {
  const p = planWeek(hop, totals({ [MON]: 30 }), RANGE, WED);
  assert.equal(p.todayGoal, 10); // còn 30 chia 3 buổi
  // làm bù cả tuần trong một hôm vẫn tính đủ
  assert.equal(planWeek(hop, totals({ [MON]: 60 }), RANGE, MON).status, 'done');
});

test('tuần đầu tiên bắt đầu giữa tuần: mục tiêu theo tỉ lệ số buổi còn lại', () => {
  // Bắt đầu Thứ năm: hop còn Thứ sáu, Thứ bảy (2/4 buổi)
  const p = planWeek(hop, totals(), RANGE, THU, THU);
  assert.equal(p.firstWeek, true);
  assert.equal(p.fullTarget, 60);
  assert.equal(p.target, 30);
  assert.deepEqual(p.planned, [FRI, SAT]);
  assert.equal(p.status, 'rest'); // Thứ năm không phải ngày tập, và không bị coi là lỡ
  assert.equal(planWeek(hop, totals(), RANGE, FRI, THU).todayGoal, 15);
  // HSPU còn 1/3 buổi, hạ chậm 1/3, video còn 2/5 ngày
  assert.equal(planWeek(hspu, totals(), RANGE, THU, THU).target, 7);
  assert.equal(planWeek(neg, totals(), RANGE, THU, THU).target, 3);
  assert.equal(planWeek(video, totals(), RANGE, THU, THU).target, 2);
  // Bắt đầu Chủ nhật: tuần này không còn buổi nào
  const none = planWeek(hop, totals(), RANGE, SUN, SUN);
  assert.equal(none.target, 0);
  assert.equal(none.status, 'free');
  // Bắt đầu từ tuần trước (hoặc đúng Thứ hai): đủ mục tiêu
  assert.equal(planWeek(hop, totals(), RANGE, THU, '2026-12-01').target, 60);
  assert.equal(planWeek(hop, totals(), RANGE, THU, MON).firstWeek, false);
});

test('weekTarget khớp với planWeek', () => {
  for (const a of [hop, hspu, neg, video, { ...hop, days: [] }, { ...hop, weeklyTarget: 0 }]) {
    for (let i = -8; i < 12; i++) {
      const start = addDays(MON, i);
      assert.equal(weekTarget(a, RANGE, start), planWeek(a, totals(), RANGE, THU, start).target, `${a.id} ${start}`);
    }
    assert.equal(weekTarget(a, RANGE), a.weeklyTarget);
  }
  // Tuần trước khi bắt đầu dùng app: 0
  assert.equal(weekTarget(hop, RANGE, '2026-12-20'), 0);
});

test('tổng theo ngày: số hiệp × số cái; video chỉ đếm số lượng', () => {
  const logs = [log('hop', MON, 3, 4), log('hop', MON, 2), log('hop', '2026-12-06', 9), log('hspu', MON, 1, 5)];
  const t = dayTotals(hop, logs, RANGE);
  assert.equal(t[MON], 14);
  assert.equal(Object.values(t).reduce((s, v) => s + v, 0), 14);
  const vlogs = [log('video', TUE, 1), log('video', TUE, 2), log('video', WED, 1), log('video', '2026-12-14', 1), log('hop', TUE, 3)];
  const tv = dayTotals(video, vlogs, RANGE);
  assert.equal(tv[TUE], 3);
  assert.equal(tv[WED], 1);
  assert.equal(Object.values(tv).reduce((s, v) => s + v, 0), 4);
});

test('mục tiêu mới: hop 500/tuần, HSPU 3 buổi × 5 hiệp × 5 cái', () => {
  // Hop: 4 buổi → 125 cái mỗi buổi
  const h = planWeek(hop500, totals(), RANGE, MON);
  assert.equal(h.perSession, 125);
  assert.equal(h.todayGoal, 125);
  assert.equal(setsText(h.todayGoal, hop500.perSet), '41 hiệp × 3 + 1 hiệp × 2');
  // HSPU: đúng 5 hiệp × 5 mỗi buổi
  const p = planWeek(hspu75, totals(), RANGE, MON);
  assert.deepEqual(p.planned, [MON, WED, FRI]);
  assert.equal(p.perSession, 25);
  assert.equal(setsText(p.todayGoal, hspu75.perSet), '5 hiệp × 5');
  // Buổi Thứ hai chỉ làm được 10 cái (chia hiệp nhỏ): 65 cái còn lại chia cho 2 buổi, tối đa 1,5 lần một buổi
  const later = planWeek(hspu75, totals({ [MON]: 10 }), RANGE, WED);
  assert.equal(later.todayGoal, 33);
  assert.equal(later.cap, 38);
  // Tuần đầu bắt đầu Thứ năm: hop còn 2/4 buổi = 250, HSPU còn 1/3 buổi = 25
  assert.equal(planWeek(hop500, totals(), RANGE, THU, THU).target, 250);
  assert.equal(planWeek(hspu75, totals(), RANGE, THU, THU).target, 25);
});

test('ngày xong video (bản 1.0) = ngày của bước xong sau cùng, chỉ khi đủ 4 bước', () => {
  assert.equal(videoDoneDate(null), null);
  assert.equal(videoDoneDate({ nosub: MON, sub: MON, analyze: TUE, relisten: null }), null);
  assert.equal(videoDoneDate({ nosub: MON, sub: MON, analyze: WED, relisten: TUE }), WED);
  assert.equal(videoDoneDate({ nosub: MON, sub: TUE, analyze: TUE, relisten: THU }), THU);
});

test('cách chia hiệp', () => {
  assert.equal(setsText(0, 3), '');
  assert.equal(setsText(2, 3), '1 hiệp × 2');
  assert.equal(setsText(3, 3), '1 hiệp × 3');
  assert.equal(setsText(9, 3), '3 hiệp × 3');
  assert.equal(setsText(10, 3), '3 hiệp × 3 + 1 hiệp × 1');
  assert.equal(setsText(5, 0), '5 hiệp × 1');
});

test('đề xuất mục tiêu từ lần kiểm tra mức tối đa', () => {
  // Mức hiện tại của bạn: 2 HSPU, 4 hop → đúng bằng mục tiêu mặc định
  assert.deepEqual(recommend({ hspuMax: 2, hopMax: 4 }), {
    hspu: { weeklyTarget: 20, perSet: 1 },
    neg: { weeklyTarget: 10, perSet: 2 },
    hop: { weeklyTarget: 60, perSet: 3 },
  });
  // Chưa làm được HSPU nào: chỉ tập hạ chậm
  assert.deepEqual(recommend({ hspuMax: 0 }), { hspu: { weeklyTarget: 0, perSet: 1 }, neg: { weeklyTarget: 15, perSet: 3 } });
  assert.deepEqual(recommend({ hspuMax: 5 }).hspu, { weeklyTarget: 50, perSet: 3 });
  assert.deepEqual(recommend({ hspuMax: 5 }).neg, { weeklyTarget: 6, perSet: 2 });
  assert.deepEqual(recommend({ hspuMax: 8 }).hspu, { weeklyTarget: 60, perSet: 4 });
  assert.deepEqual(recommend({ hopMax: 1 }).hop, { weeklyTarget: 40, perSet: 2 });
  assert.deepEqual(recommend({ hopMax: 5 }).hop, { weeklyTarget: 80, perSet: 4 });
  assert.deepEqual(recommend({ hopMax: 12 }).hop, { weeklyTarget: 120, perSet: 8 });
  assert.deepEqual(recommend({}), {});
  assert.deepEqual(recommend({ hspuMax: 1.5, hopMax: -1 }), {});
});

test('lần kiểm tra gần nhất và hiệp tốt nhất', () => {
  const logs = [
    log('hspu', MON, 2, 1, { test: true, createdAt: '2026-12-07T10:00:00Z' }),
    log('hspu', WED, 1, 3),
    log('hspu', WED, 3, 1, { test: true, createdAt: '2026-12-09T10:00:00Z' }),
    log('hspu', WED, 1, 1, { test: true, createdAt: '2026-12-09T09:00:00Z' }),
  ];
  assert.deepEqual(lastTest(logs, 'hspu'), { date: WED, reps: 3 });
  assert.equal(lastTest(logs, 'hop'), null);
  assert.deepEqual(bestSet(logs, 'hspu'), { date: WED, reps: 3 });
  assert.equal(bestSet([], 'hspu'), null);
});

test('lịch sử 8 tuần và chuỗi tuần đạt mục tiêu', () => {
  const logs = [];
  // 3 tuần trước tuần này đều đủ 60 hop
  for (let w = 1; w <= 3; w++) logs.push(log('hop', addDays(MON, -7 * w), 60));
  logs.push(log('hop', MON, 30));
  const hist = weekHistory(hop, logs, THU, 1, 8);
  assert.equal(hist.length, 8);
  assert.equal(hist[7].current, true);
  assert.deepEqual(hist.map((h) => h.done), [0, 0, 0, 0, 60, 60, 60, 30]);
  assert.equal(streakWeeks(hop, logs, THU), 3);
  logs.push(log('hop', WED, 30));
  assert.equal(streakWeeks(hop, logs, THU), 4);
  // tuần trước thiếu: chuỗi đứt
  const gap = logs.filter((l) => l.date !== addDays(MON, -7));
  assert.equal(streakWeeks(hop, gap, THU), 1);
  assert.equal(streakWeeks({ ...hop, weeklyTarget: 0 }, logs, THU), 0);
});

test('chuỗi tuần: tuần đầu tiên so với mục tiêu đã chia theo tỉ lệ', () => {
  // Bắt đầu Thứ năm tuần trước, làm đủ 30 hop của 2 buổi còn lại; tuần này đủ 60
  const start = addDays(THU, -7);
  const logs = [log('hop', addDays(FRI, -7), 15), log('hop', addDays(SAT, -7), 15), log('hop', MON, 60)];
  assert.equal(streakWeeks(hop, logs, THU, 1, start), 2);
  assert.equal(streakWeeks(hop, logs, THU, 1, null), 1);
  // tuần trước ngày bắt đầu (mục tiêu 0) không được tính là đạt
  assert.equal(streakWeeks(hop, [log('hop', MON, 60)], THU, 1, MON), 1);
});

test('nhắc kiểm tra lại mức tối đa', () => {
  assert.equal(testDue(neg, [log('neg', '2026-11-01', 2)], THU), null); // không phải bài kiểm tra
  assert.equal(testDue(hspu, [], THU), null); // chưa tập gì
  // chưa kiểm tra lần nào, tập từ 2 tuần trước
  assert.deepEqual(testDue(hspu, [log('hspu', '2026-11-26', 1)], THU), { reason: 'first', days: 14 });
  assert.equal(testDue(hspu, [log('hspu', '2026-11-27', 1)], THU), null);
  // kiểm tra 14 ngày trước
  assert.deepEqual(testDue(hspu, [log('hspu', '2026-11-26', 2, 1, { test: true })], THU), { reason: 'time', days: 14 });
  assert.equal(testDue(hspu, [log('hspu', '2026-11-27', 2, 1, { test: true })], THU), null);
  // kiểm tra đầu tuần trước rồi đạt mục tiêu cả tuần trước lẫn tuần này: nhắc sớm
  const strong = [log('hspu', '2026-11-30', 2, 1, { test: true }), log('hspu', '2026-12-02', 20), log('hspu', MON, 20)];
  assert.deepEqual(testDue(hspu, strong, THU), { reason: 'streak', days: 10 });
  // kiểm tra giữa tuần trước thì chưa tính
  const mid = [log('hspu', '2026-12-02', 2, 1, { test: true }), log('hspu', '2026-12-03', 20), log('hspu', MON, 20)];
  assert.equal(testDue(hspu, mid, THU), null);
});
