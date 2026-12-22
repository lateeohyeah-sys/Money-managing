import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  position,
  programWeekMonday,
  defaultProgram,
  defaultStart,
  makeEnv,
  buildDay,
  buildWeek,
  markDone,
  dayTargets,
  dayAlerts,
  checkSchedule,
  timeline,
  evalGate,
  latestMaxes,
  hspuDose,
  DEFAULT_SCHEDULE,
} from '../js/program.js';
import { addDays } from '../js/util.js';

// Cài Sổ Tập 2.0 vào Thứ sáu 18/12/2026 → tuần 0 là 14–20/12, tuần 1 bắt đầu Thứ hai 21/12.
const TODAY = '2026-12-18';
const START = '2026-12-21';
const prog = (extra = {}) => ({ ...defaultProgram(TODAY), ...extra });
const env = (days = [], p = prog(), today = TODAY) => makeEnv({ prog: p, days, today });
const titles = (s) => s.items.map((i) => i.key);
const itemOf = (day, type, key) => day.sessions.find((s) => s.type === type)?.items.find((i) => i.key === key);

test('tuần 1 bắt đầu Thứ hai tuần sau; tuần này là tuần 0', () => {
  assert.equal(defaultStart(TODAY), START);
  assert.equal(defaultStart('2026-12-21'), '2026-12-28'); // cài vào Thứ hai cũng có 1 tuần 0
  const p = prog();
  assert.equal(position('2026-12-14', p).phase, 'week0');
  assert.equal(position('2026-12-20', p).phase, 'week0');
  assert.equal(position('2026-12-13', p).phase, 'before');
  const w1 = position(START, p);
  assert.deepEqual([w1.phase, w1.pweek, w1.cycle, w1.wib, w1.deload], ['program', 1, 0, 1, false]);
  const w4 = position('2027-01-16', p);
  assert.deepEqual([w4.pweek, w4.wib, w4.deload, w4.testWeek], [4, 4, true, true]);
  const w5 = position('2027-01-18', p);
  assert.deepEqual([w5.pweek, w5.cycle, w5.wib], [5, 1, 1]);
  assert.equal(programWeekMonday(4, p), '2027-01-11');
  assert.equal(programWeekMonday(12, p), '2027-03-08');
});

test('tuần tạm nghỉ và tuần giảm tải khẩn không làm tăng số tuần', () => {
  const p = prog({ weeks: { '2026-12-28': 'off', '2027-01-11': 'deload' } });
  const off = position('2026-12-30', p);
  assert.equal(off.override, 'off');
  assert.equal(off.pweek, 2); // tuần 2 bị hoãn
  assert.equal(position('2027-01-04', p).pweek, 2);
  const dl = position('2027-01-12', p);
  assert.deepEqual([dl.override, dl.deload, dl.testWeek, dl.pweek], ['deload', true, false, 3]);
  assert.equal(position('2027-01-18', p).pweek, 3);
  assert.equal(programWeekMonday(4, p), '2027-01-25');
  const offDay = buildDay('2026-12-28', env([], p));
  assert.equal(offDay.kind, 'off');
  assert.equal(offDay.sessions.length, 0);
});

test('lịch tuần mặc định: A T2, B T4, breaking nhẹ T5, C sáng T7 + breaking chính chiều T7', () => {
  const week = buildWeek(START, env([{ id: '2026-12-19', test: { kind: 'entry', tuckPara: 2, nowMax: 16, hspu: 2 } }]));
  const plan = week.map((d) => d.sessions.map((s) => `${s.type} ${s.time}`).join(' + ') || d.kind);
  assert.deepEqual(plan, ['A 18:40', 'rest', 'B 18:40', 'BL 18:40', 'rest', 'C 09:30 + BM 16:00', 'rest']);
  assert.deepEqual(checkSchedule(DEFAULT_SCHEDULE), []);
});

test('buổi A tuần 1, khối 1: thứ tự bài và liều theo tuần', () => {
  const e = env([{ id: '2026-12-19', test: { kind: 'entry', tuckPara: 2, nowMax: 16, hspu: 2 } }]);
  const d = buildDay(START, e);
  const a = d.sessions[0];
  assert.equal(a.name, 'Planche A');
  assert.equal(a.end, '19:45');
  assert.deepEqual(titles(a), ['warm', 'primer', 'next', 'now', 'pppu', 'row', 'core', 'protect', 'stretch']);
  assert.equal(itemOf(d, 'A', 'next').title, 'Mức tiếp · Tuck trên para');
  assert.equal(itemOf(d, 'A', 'next').dose, '6 × 2–3 s');
  assert.equal(itemOf(d, 'A', 'now').title, 'Mức hiện tại · Tuck mũi chân chạm nhẹ');
  assert.equal(itemOf(d, 'A', 'now').dose, '4 × 8 s'); // 50% của 16 s
  assert.equal(itemOf(d, 'A', 'pppu').dose, '3 × 5');
  // tuần 3: 8 × 2–4 s, 5 × 70%
  const w3 = buildDay('2027-01-04', e);
  assert.equal(itemOf(w3, 'A', 'next').dose, '8 × 2–4 s');
  assert.equal(itemOf(w3, 'A', 'now').dose, '5 × 11 s');
  // chưa có test: hiện theo % max
  assert.equal(itemOf(buildDay(START, env()), 'A', 'now').dose, '4 × 50% max');
  // bản 30 phút
  const q = buildDay(START, env([{ id: START, quick: true }]));
  assert.deepEqual(titles(q.sessions[0]), ['warm', 'next', 'now']);
  assert.equal(q.sessions[0].minutes, 30);
});

test('buổi B: lean và HSPU theo tuần và theo max', () => {
  const e = (hspu) => env(hspu == null ? [] : [{ id: '2026-12-19', test: { kind: 'entry', hspu } }]);
  const b1 = buildDay('2026-12-23', e(2));
  assert.deepEqual(titles(b1.sessions[0]), ['warm', 'lean', 'hspu', 'pike', 'row', 'hollow', 'protect', 'stretch']);
  assert.equal(itemOf(b1, 'B', 'lean').dose, '4 × 15 s');
  assert.equal(itemOf(b1, 'B', 'hspu').dose, '5 × 1 + 3 lần hạ chậm 5 s');
  assert.deepEqual(itemOf(b1, 'B', 'hspu').counter, { act: 'hspu', target: 5, perSet: 1 });
  assert.equal(itemOf(buildDay('2026-12-30', e(2)), 'B', 'hspu').dose, '6 × 1 + 3 lần hạ chậm 5 s');
  assert.equal(itemOf(buildDay('2027-01-06', e(2)), 'B', 'hspu').dose, '6 × 1'); // tuần 3, max vẫn 2
  assert.equal(itemOf(buildDay('2027-01-06', e(3)), 'B', 'hspu').dose, '5 × 2');
  assert.equal(itemOf(buildDay('2027-01-06', e(null)), 'B', 'hspu').dose, '6 × 1');
  assert.deepEqual(hspuDose(1, 6), { sets: 5, reps: 3, neg: 0 });
});

test('tuần giảm tải: A thêm HSPU 3 × 1, B rất nhẹ, C là buổi test, breaking không hand hop', () => {
  const w = buildWeek('2027-01-11', env());
  const [mon, , wed, thu, , sat] = w;
  assert.equal(mon.sessions[0].name, 'Planche A · giảm tải');
  assert.equal(itemOf(mon, 'A', 'next').dose, '4 × 2 s');
  assert.equal(itemOf(mon, 'A', 'now').dose, '3 × 50% max');
  assert.equal(itemOf(mon, 'A', 'hspu').dose, '3 × 1');
  assert.equal(mon.sessions[0].minutes, 50);
  assert.deepEqual(titles(wed.sessions[0]), ['warm', 'lean', 'wrist', 'hollow', 'stretch']);
  assert.ok(!itemOf(wed, 'B', 'hspu'));
  assert.equal(thu.sessions[0].name, 'Breaking nhẹ · không hand hop');
  assert.ok(!itemOf(thu, 'BL', 'hop'));
  assert.equal(sat.sessions[0].name, 'Test cổng 1');
  assert.equal(sat.sessions[0].items.find((i) => i.key === 'test').action, 'test');
  assert.ok(!itemOf(sat, 'BM', 'hop'), 'chiều T7 sau test: không hand hop');
  // Giảm tải khẩn (không có test): C nhẹ, breaking chính vẫn hop 7–10 phút
  const p = prog({ weeks: { '2026-12-28': 'deload' } });
  const sat2 = buildDay('2027-01-02', env([], p));
  assert.equal(sat2.sessions[0].name, 'Planche C · giảm tải');
  assert.equal(itemOf(sat2, 'BM', 'hop').counter.target, 12);
});

test('hand hop T5 chỉ khi khuỷu sáng nay ≤ 2/10; T7 bỏ khi trên 3/10', () => {
  const thu = '2026-12-24';
  assert.equal(itemOf(buildDay(thu, env()), 'BL', 'hop').blocked.need, 'pain');
  assert.equal(itemOf(buildDay(thu, env([{ id: thu, pain: 2 }])), 'BL', 'hop').blocked, null);
  assert.match(itemOf(buildDay(thu, env([{ id: thu, pain: 3 }])), 'BL', 'hop').blocked.text, /bỏ hand hop/);
  const sat = '2026-12-26';
  assert.equal(itemOf(buildDay(sat, env([{ id: sat, pain: 3 }])), 'BM', 'hop').blocked, null);
  assert.ok(itemOf(buildDay(sat, env([{ id: sat, pain: 4 }])), 'BM', 'hop').blocked);
  assert.equal(itemOf(buildDay(sat, env()), 'BM', 'hop').counter.target, 30);
  // Từ tuần 9: buổi nhẹ có thêm lựa chọn "mức tiếp 15 phút"
  assert.ok(!itemOf(buildDay(thu, env()), 'BL', 'extra'));
  assert.ok(itemOf(buildDay(addDays(thu, 56), env()), 'BL', 'extra'));
});

test('tuần 0: A, B là làm quen; C là test đầu vào', () => {
  const w0 = buildWeek('2026-12-14', env());
  assert.equal(w0[0].sessions[0].variant, 'familiar');
  assert.equal(w0[5].sessions[0].name, 'Test đầu vào');
  assert.equal(w0[5].sessions[1].type, 'BM');
});

test('cổng test: đạt số giây và đau sáng hôm sau ≤ 2/10 mới lên khối', () => {
  const testDay = { id: '2027-01-16', test: { kind: 'gate', tuckPara: 6, lean20: true, hspu: 2 } };
  // Chưa có số đau sáng CN: chờ, vẫn khối 1
  let e = env([testDay], prog(), '2027-01-17');
  assert.equal(e.levelFor(1).gates[0].result, 'pending');
  assert.equal(buildDay('2027-01-18', e).level, 1);
  // Sáng CN đau 1/10: qua cổng 1 → khối 2
  e = env([testDay, { id: '2027-01-17', pain: 1 }], prog(), '2027-01-18');
  assert.equal(e.levelFor(1).gates[0].result, 'pass');
  const mon = buildDay('2027-01-18', e);
  assert.equal(mon.level, 2);
  assert.equal(itemOf(mon, 'A', 'next').title, 'Mức tiếp · Tuck sàn');
  assert.equal(itemOf(mon, 'A', 'now').title, 'Mức hiện tại · Tuck trên para đúng dáng');
  assert.equal(itemOf(mon, 'A', 'now').dose, '4 × 3 s'); // 50% của tuck para 6 s
  // Đau 3/10: không qua, lặp khối 1
  e = env([testDay, { id: '2027-01-17', pain: 3 }], prog(), '2027-01-18');
  assert.equal(e.levelFor(1).gates[0].result, 'fail');
  // Thiếu giây: không qua dù không đau
  e = env([{ id: '2027-01-16', test: { kind: 'gate', tuckPara: 4, lean20: true } }, { id: '2027-01-17', pain: 0 }], prog(), '2027-01-18');
  assert.equal(e.levelFor(1).gates[0].result, 'fail');
  // Không test trong tuần 4: lặp khối
  e = env([], prog(), '2027-01-18');
  assert.equal(e.levelFor(1).gates[0].result, 'missed');
  // Cổng 3: tuck tốt nhất (para hoặc sàn) ≥ 25 s, advanced tuck ≥ 3 s
  assert.equal(evalGate(3, { tuckPara: 20, tuckFloor: 26, advTuck: 3 }).ok, true);
  assert.equal(evalGate(3, { tuckPara: 26, advTuck: 2 }).ok, false);
  assert.equal(evalGate(2, { tuckFloor: 5, para3x10: true }).ok, true);
});

test('số max gần nhất chỉ tính các lần test tới ngày đang xem', () => {
  const days = [
    { id: '2026-12-19', test: { kind: 'entry', tuckPara: 2, hspu: 2 } },
    { id: '2027-01-16', test: { kind: 'gate', tuckPara: 6 } },
  ];
  assert.deepEqual(latestMaxes(days, '2027-01-01'), { tuckPara: 2, hspu: 2 });
  assert.deepEqual(latestMaxes(days), { tuckPara: 6, hspu: 2 });
});

test('đánh dấu xong: dấu tích hoặc đủ số hop / HSPU', () => {
  const sat = '2026-12-26';
  const d = markDone(buildDay(sat, env([{ id: sat, pain: 1, checks: ['C.warm', 'BM.warm'] }])), { hop: 33 });
  const hop = itemOf(d, 'BM', 'hop');
  assert.equal(hop.count, 30);
  assert.equal(hop.done, true);
  assert.equal(itemOf(d, 'C', 'warm').done, true);
  assert.equal(d.sessions[0].doneCount, 1);
  assert.deepEqual(dayTargets(d), { hop: 30 });
  // Hop tùy chọn không tính vào số bài bắt buộc của buổi nhẹ
  const thu = markDone(buildDay('2026-12-24', env([{ id: '2026-12-24', pain: 1 }])), {});
  assert.equal(thu.sessions[0].total, 3);
});

test('cảnh báo: đau trên 3/10, ngủ ít, gắng sức 2 buổi liền', () => {
  const mon = START;
  const e1 = env([{ id: mon, pain: 4, sleepShort: true }]);
  const alerts = dayAlerts(mon, e1, buildDay(mon, e1)).map((a) => [a.type, a.action]);
  assert.deepEqual(alerts, [['pain', 'deload'], ['sleep', 'quick']]);
  const e2 = env([{ id: '2026-12-23', rpe: { B: 9 } }, { id: '2026-12-26', rpe: { C: 10 } }]);
  const d2 = buildDay('2026-12-28', e2);
  assert.ok(dayAlerts('2026-12-28', e2, d2).some((a) => a.type === 'rpe-high'));
  // Đau buổi sáng tăng 2 tuần liền
  const days = [];
  for (let i = 0; i < 21; i++) days.push({ id: addDays('2026-12-21', i), pain: i < 7 ? 0 : i < 14 ? 1 : 2 });
  const e3 = env(days);
  assert.ok(dayAlerts('2027-01-10', e3, buildDay('2027-01-10', e3)).some((a) => a.type === 'trend'));
});

test('kiểm tra lịch khi đổi ngày giờ', () => {
  const s = JSON.parse(JSON.stringify(DEFAULT_SCHEDULE));
  s.B.day = 2; // B Thứ ba: A → B chỉ 24 giờ
  assert.deepEqual(checkSchedule(s), ['Planche A → Planche B chỉ cách 24 giờ (cần ít nhất 48 giờ).']);
  const s2 = JSON.parse(JSON.stringify(DEFAULT_SCHEDULE));
  s2.BM.time = '12:00'; // C 9:30 và breaking chính 12:00 cùng ngày
  assert.equal(checkSchedule(s2).length, 1);
  assert.match(checkSchedule(s2)[0], /2 giờ 30 phút/);
  const s3 = JSON.parse(JSON.stringify(DEFAULT_SCHEDULE));
  s3.C = { day: 5, time: '18:40' }; // lịch cũ: C Thứ sáu tối
  assert.deepEqual(checkSchedule(s3), []);
});

test('lịch trong ngày theo giờ đi làm', () => {
  const e = env();
  const mon = timeline(buildDay(START, e), e.prog);
  const at = (title) => mon.find((x) => x.title === title)?.time;
  assert.equal(at('Thức dậy'), '06:30');
  assert.equal(at('Tùy chọn: 5 phút cho gân'), '06:45');
  assert.equal(at('Tàu đi làm'), '07:25');
  assert.equal(at('Làm việc'), '08:30');
  // Trong giờ làm (08:30–17:30) không xếp gì thêm: ở công ty không tập, không ăn nhẹ theo lịch
  assert.deepEqual(mon.filter((x) => x.m >= 8 * 60 + 30 && x.m < 17 * 60 + 30).map((x) => x.title), ['Làm việc']);
  assert.equal(at('Đi tới chỗ tập'), undefined);
  assert.equal(at('Planche A'), '18:40');
  assert.match(mon.find((x) => x.title === 'Planche A').sub, /cách giờ ngủ 3 giờ 15 phút/);
  assert.equal(at('Về nhà, ăn tối'), '20:15');
  assert.equal(at('Tiếng Nhật nhẹ'), '20:55');
  assert.equal(at('Tắm ấm'), '21:30');
  assert.equal(mon[mon.length - 1].title, 'Ngủ');
  assert.match(mon[mon.length - 1].sub, /7,5 tiếng, dậy 06:30/);
  for (let i = 1; i < mon.length; i++) assert.ok(mon[i].m >= mon[i - 1].m, 'theo thứ tự giờ');
  // Ngày nghỉ trong tuần: tiếng Nhật sâu
  const tue = timeline(buildDay('2026-12-22', e), e.prog);
  assert.ok(tue.some((x) => x.title === 'Tiếng Nhật sâu'));
  assert.ok(!tue.some((x) => x.kind === 'train'));
  // Thứ Bảy: C sáng, breaking chiều, tối thứ Sáu ngủ 8,5 tiếng
  const sat = timeline(buildDay('2026-12-26', e), e.prog);
  assert.deepEqual(sat.filter((x) => x.kind === 'train').map((x) => x.time), ['09:30', '16:00']);
  // Không nhắc trà / nước tăng lực (bạn không dùng)
  for (const d of [mon, tue, sat]) assert.ok(!d.some((x) => /trà|tăng lực|caffeine/i.test(`${x.title} ${x.sub}`)));
  // Buổi tự đặt vào giờ làm vẫn hiện
  const lunch = env();
  lunch.prog.schedule.A = { day: 1, time: '12:15' };
  const mon2 = timeline(buildDay(START, lunch), lunch.prog);
  assert.ok(mon2.some((x) => x.kind === 'train' && x.time === '12:15'));
  const fri = timeline(buildDay('2026-12-25', e), e.prog);
  assert.match(fri[fri.length - 1].sub, /8,5 tiếng/);
});
