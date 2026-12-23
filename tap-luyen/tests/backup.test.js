import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBackup, validateBackup, parseBackupText, toCSV } from '../js/backup.js';
import { cleanWork, cleanPrefs, cleanStages } from '../js/model.js';
import { safeLink, cleanMultiline, prose } from '../js/util.js';

// Dữ liệu dạng mới (Sổ Tập 3.0, bản sao lưu version 4).
const TRAINER = { sound: 'voice', prep: 8, auto: 'all', rest: 150, tempo: false };
const WORK = {
  'C.test.tuck_para': { v: [3, 4], f: [1, 0] },
  'C.row.row': { v: [12, 12, 11, 10], f: [1, 1, 1, 1], load: 6.5 },
  'C.core.lsit': { v: [12, 0, 9], f: [1, 1, 1], stage: 1, ex: 'lsit' },
};
const PROGRAM = {
  start: '2026-12-21',
  schedule: { A: { day: 1, time: '18:40' }, B: { day: 3, time: '18:40' }, BL: { day: 4, time: '18:40' }, C: { day: 6, time: '09:30' }, BM: { day: 6, time: '16:00' } },
  times: { wake: '06:30', weekendWake: '07:30', leave: '07:25', commute: 60, workStart: '08:30', workEnd: '17:30', home: 30, bed: '23:00' },
  weeks: { '2026-12-28': 'off' },
  nowVariant: 'chair',
};
function sample() {
  return {
    activities: [
      { id: 'hop', name: 'Handstand hop', icon: '🤸', color: '#E3171E', kind: 'reps', unit: 'cái', weeklyTarget: 500, perSet: 3, days: [6, 1, 3, 5, 3], testable: true, tips: 'hop', active: true, order: 0, createdAt: '2026-12-10T00:00:00.000Z' },
      { id: 'video', name: 'Video nghe', icon: '🎧', color: '#8a0f1a', kind: 'count', unit: 'video', weeklyTarget: 5, perSet: 9, days: [1, 2, 3, 4, 5], testable: true, tips: 'listen', active: true, order: 3, createdAt: '2026-12-10T00:00:00.000Z' },
    ],
    logs: [
      { id: 'l1', activityId: 'hop', date: '2026-12-11', reps: 3, sets: 4, note: '=HYPERLINK("x")', test: false, createdAt: '2026-12-11T09:00:00.000Z' },
      { id: 'l2', activityId: 'hop', date: '2026-12-10', reps: 5, sets: 3, note: 'Kiểm tra', test: true, createdAt: '2026-12-10T09:00:00.000Z' },
      { id: 'l3', activityId: 'video', date: '2026-12-11', reps: 2, sets: 7, note: '', test: true, createdAt: '2026-12-11T20:00:00.000Z' },
    ],
    days: [
      { id: '2026-12-19', checks: ['C.warm', 'C.test', 'C.warm'], work: WORK, pain: 1, sleepShort: false, quick: false, rpe: { C: 8 }, test: { kind: 'entry', level: 1, tuckPara: 2, nowMax: 16, nowVariant: 'chair', hspu: 2, pppu: 8, note: '' }, note: '', updatedAt: '2026-12-19T10:00:00.000Z' },
      { id: '2026-12-21', checks: ['A.warm'], pain: null, sleepShort: true, quick: true, rpe: {}, test: null, note: 'mệt', updatedAt: '2026-12-21T20:00:00.000Z' },
    ],
    settings: { weekStart: 1, theme: 'dark', lastBackupAt: null, welcomeDismissed: true, createdAt: '2026-12-10T00:00:00.000Z', installHintDismissed: true, seeded: true, dataVersion: 2, program: PROGRAM, trainer: TRAINER, stages: { hollow: 1, lsit: 9, la: 2 } },
  };
}

// Bản sao lưu của Sổ Tập 1.0 (version 1): video là danh sách riêng, mỗi video 4 bước.
function sampleV1() {
  return {
    app: 'so-tap',
    version: 1,
    exportedAt: '2026-12-11T10:00:00.000Z',
    data: {
      activities: [
        { id: 'hop', name: 'Handstand hop', icon: '🤸', color: '#e3171e', kind: 'reps', unit: 'cái', weeklyTarget: 60, perSet: 3, days: [1, 3, 5, 6], testable: true, tips: 'hop', active: true, order: 1, createdAt: '2026-12-01T00:00:00.000Z' },
        { id: 'hspu', name: 'HSPU', icon: '🙃', color: '#1c1c1e', kind: 'reps', unit: 'cái', weeklyTarget: 20, perSet: 1, days: [1, 3, 5], testable: true, tips: 'hspu', active: true, order: 2, createdAt: '2026-12-01T00:00:00.000Z' },
        { id: 'video', name: 'Video nghe', icon: '🎧', color: '#8a0f1a', kind: 'video', unit: '', weeklyTarget: 5, perSet: 1, days: [1, 2, 3, 4, 5], testable: false, tips: 'listen', active: true, order: 4, createdAt: '2026-12-01T00:00:00.000Z' },
      ],
      logs: [{ id: 'l1', activityId: 'hspu', date: '2026-12-09', reps: 1, sets: 7, note: '', test: false, createdAt: '2026-12-09T09:00:00.000Z' }],
      videos: [
        {
          id: 'v1',
          activityId: 'video',
          title: 'Podcast, "tập 1"',
          link: 'youtu.be/abc',
          minutes: 12,
          steps: { nosub: '2026-12-08', sub: '2026-12-08', analyze: '2026-12-10', relisten: '2026-12-10' },
          notes: 'dòng 1\r\ndòng 2',
          doneDate: '1999-01-01',
          createdAt: '2026-12-08T08:00:00.000Z',
        },
        { id: 'v2', activityId: 'video', title: 'Tin tức', link: '', minutes: 0, steps: { nosub: '2026-12-11' }, notes: '', doneDate: '2026-12-11', createdAt: '2026-12-11T08:00:00.000Z' },
      ],
      settings: { weekStart: 1, theme: 'light', lastBackupAt: null, welcomeDismissed: true, createdAt: '2026-12-01T00:00:00.000Z' },
    },
  };
}

const roundtrip = (snap) => JSON.parse(JSON.stringify(buildBackup(snap)));

test('sao lưu rồi khôi phục giữ nguyên dữ liệu (đã làm sạch)', () => {
  const b = roundtrip(sample());
  assert.equal(b.version, 4);
  assert.deepEqual(Object.keys(b.data).sort(), ['activities', 'days', 'logs', 'settings']); // không còn danh sách video
  assert.equal(b.dataVersion, 4);
  const r = validateBackup(b);
  assert.equal(r.ok, true, r.errors?.join('\n'));
  const { activities, logs, settings, days } = r.data;
  assert.equal(days.length, 2);
  assert.deepEqual(days[0].checks, ['C.warm', 'C.test']); // bỏ trùng
  assert.deepEqual(days[0].test, { kind: 'entry', level: 1, tuckPara: 2, nowMax: 16, hspu: 2, pppu: 8, nowVariant: 'chair', note: '' });
  assert.deepEqual([days[1].sleepShort, days[1].quick, days[1].note], [true, true, 'mệt']);
  assert.deepEqual([days[0].work, days[1].work], [WORK, {}]); // kết quả từng set
  assert.equal(activities.length, 2);
  assert.deepEqual(activities[0].days, [1, 3, 5, 6]); // sắp xếp, bỏ trùng
  assert.equal(activities[0].color, '#e3171e');
  assert.equal(activities[0].weeklyTarget, 500);
  // bài đếm số lượng: luôn 1 mỗi lần, không có kiểm tra mức
  assert.equal(activities[1].kind, 'count');
  assert.equal(activities[1].perSet, 1);
  assert.equal(activities[1].unit, 'video');
  assert.equal(activities[1].testable, false);
  assert.equal(logs.length, 3);
  assert.equal(logs[1].sets, 1); // lần kiểm tra luôn là 1 hiệp
  assert.deepEqual([logs[2].reps, logs[2].sets, logs[2].test], [2, 1, false]); // đếm số lượng: không có hiệp, không kiểm tra
  // cờ riêng của từng máy không nằm trong bản sao lưu; lịch tập thì có
  assert.deepEqual(settings, { weekStart: 1, theme: 'dark', lastBackupAt: null, welcomeDismissed: true, createdAt: '2026-12-10T00:00:00.000Z', program: PROGRAM, trainer: TRAINER, stages: { hollow: 1 } }); // bậc không có thì bỏ
  assert.deepEqual(
    { ...r.summary, exportedAt: null },
    { exportedAt: null, activities: 2, logs: 3, days: 2, from: '2026-12-10', to: '2026-12-11', upgraded: false },
  );
  assert.ok(!Number.isNaN(Date.parse(r.summary.exportedAt)));
});

test('khôi phục bản sao lưu của bản 1.0: video đã nghe xong thành bản ghi đếm, hop và HSPU theo lịch', () => {
  const r = validateBackup(JSON.parse(JSON.stringify(sampleV1())));
  assert.equal(r.ok, true, r.errors?.join('\n'));
  const { activities, logs } = r.data;
  const by = Object.fromEntries(activities.map((a) => [a.id, a]));
  assert.equal(by.video.kind, 'count');
  assert.equal(by.video.unit, 'video');
  assert.equal(by.video.perSet, 1);
  assert.equal(by.video.weeklyTarget, 30);
  // 2.0: hop và HSPU theo từng buổi của lịch tập, không còn mục tiêu tuần
  assert.deepEqual([by.hop.weeklyTarget, by.hop.perSet, by.hop.days], [0, 3, []]);
  assert.deepEqual([by.hspu.weeklyTarget, by.hspu.perSet, by.hspu.days], [0, 1, []]);
  assert.deepEqual(r.data.days, []);
  // chỉ video đủ 4 bước được tính, vào ngày xong bước cuối (không tin doneDate trong file)
  assert.equal(logs.length, 2);
  const v = logs.find((l) => l.activityId === 'video');
  assert.deepEqual(
    { ...v },
    { id: 'v-v1', activityId: 'video', date: '2026-12-10', reps: 1, sets: 1, note: 'Podcast, "tập 1"', test: false, createdAt: '2026-12-08T08:00:00.000Z' },
  );
  assert.equal(r.summary.upgraded, true);
  assert.deepEqual([r.summary.logs, r.summary.from, r.summary.to], [2, '2026-12-09', '2026-12-10']);
  // khôi phục lại đúng bản sao lưu cũ đó lần nữa: không nhân đôi
  const again = validateBackup({ ...sampleV1(), data: { ...sampleV1().data, logs: [...sampleV1().data.logs, v] } });
  assert.equal(again.data.logs.length, 2);
  // bản 1.0 bắt buộc có danh sách video, bản 2 thì không
  const noVideos = sampleV1();
  delete noVideos.data.videos;
  assert.equal(validateBackup(noVideos).ok, false);
  assert.equal(validateBackup({ ...roundtrip(sample()), version: 2 }).ok, true);
});

test('từ chối file không phải của Sổ Tập', () => {
  assert.equal(parseBackupText('không phải json').ok, false);
  assert.equal(validateBackup(null).ok, false);
  assert.equal(validateBackup([]).ok, false);
  const viYen = validateBackup({ app: 'vi-yen', version: 1, data: {} });
  assert.equal(viYen.ok, false);
  assert.match(viYen.errors[0], /Ví Yên/);
  assert.equal(validateBackup({ app: 'khac', version: 1, data: {} }).ok, false);
  const b = roundtrip(sample());
  assert.equal(validateBackup({ ...b, version: 5 }).ok, false);
  assert.match(validateBackup({ ...b, version: 5 }).errors[0], /phiên bản mới hơn/);
  assert.equal(validateBackup({ ...b, data: { ...b.data, days: undefined } }).ok, false); // bản 3 phải có danh sách ngày
  assert.equal(validateBackup({ ...b, version: '2' }).ok, false);
  assert.equal(validateBackup({ ...b, version: 0 }).ok, false);
  assert.equal(validateBackup({ ...b, data: { ...b.data, logs: undefined } }).ok, false);
});

test('từ chối dữ liệu hỏng, báo rõ dòng nào', () => {
  const bad = (mutate) => {
    const b = roundtrip(sample());
    mutate(b.data);
    return validateBackup(b);
  };
  const cases = [
    [(d) => (d.logs[2].reps = 0), /Bản ghi #3: số lần/],
    [(d) => (d.logs[0].date = '2026-13-01'), /Bản ghi #1: ngày/],
    [(d) => (d.logs[0].reps = 0), /Bản ghi #1: số lần/],
    [(d) => (d.logs[0].reps = 1.5), /Bản ghi #1: số lần/],
    [(d) => (d.logs[0].sets = -1), /Bản ghi #1: số hiệp/],
    [(d) => (d.logs[0].activityId = 'khong-co'), /Bản ghi #1: bài tập không tồn tại/],
    [(d) => (d.logs[1].id = d.logs[0].id), /Bản ghi #2: trùng mã/],
    [(d) => (d.logs[0].id = '<img src=x>'), /Bản ghi #1: mã/],
    [(d) => (d.activities[0].weeklyTarget = -5), /Bài tập #1: mục tiêu/],
    [(d) => (d.activities[0].days = [1, 9]), /Bài tập #1: ngày tập/],
    [(d) => (d.activities[0].kind = 'tien'), /Bài tập #1: loại/],
    [(d) => (d.activities[0].name = '   '), /Bài tập #1: thiếu tên/],
    [(d) => (d.days[0].id = '2026-02-30'), /Ngày #1: ngày không hợp lệ/],
    [(d) => (d.days[0].pain = 11), /Ngày #1: mức đau/],
    [(d) => (d.days[0].rpe = { C: 0 }), /Ngày #1: mức gắng sức/],
    [(d) => (d.days[0].test = { kind: 'gate', tuckPara: -1 }), /Ngày #1: số test/],
    [(d) => (d.days[0].test = { kind: 'xyz' }), /Ngày #1: loại test/],
    [(d) => (d.days[1].id = d.days[0].id), /Ngày #2: trùng mã/],
    [(d) => (d.days[0].work = [1]), /Ngày #1: kết quả từng set/],
    [(d) => (d.days[0].work['C.row.row'].v = [12, -1]), /Ngày #1: số của từng set không hợp lệ \(C\.row\.row\)/],
    [(d) => (d.days[0].work['C.row.row'].v = '12'), /Ngày #1: kết quả từng set/],
    [(d) => (d.days[0].work['<b>'] = { v: [1] }), /Ngày #1: mã động tác/],
  ];
  for (const [mutate, re] of cases) {
    const r = bad(mutate);
    assert.equal(r.ok, false, String(mutate));
    assert.match(r.errors.join('\n'), re);
  }
  // Lần kiểm tra được phép ghi 0 (chưa làm được cái nào)
  const zero = bad((d) => (d.logs[1].reps = 0));
  assert.equal(zero.ok, true);
});

test('bản 1.0: video hỏng vẫn bị từ chối, báo rõ dòng nào', () => {
  const bad = (mutate) => {
    const b = sampleV1();
    mutate(b.data);
    return validateBackup(b);
  };
  for (const [mutate, re] of [
    [(d) => (d.videos[0].link = 'javascript:alert(1)'), /Video #1: link/],
    [(d) => (d.videos[0].link = 'data:text/html,hi'), /Video #1: link/],
    [(d) => (d.videos[0].steps.sub = '2026-02-30'), /Video #1: ngày/],
    [(d) => (d.videos[1].activityId = 'hop'), /Video #2/],
    [(d) => (d.videos[0].title = '  '), /Video #1: thiếu tên/],
  ]) {
    const r = bad(mutate);
    assert.equal(r.ok, false, String(mutate));
    assert.match(r.errors.join('\n'), re);
  }
});

test('chặn file quá lớn và giới hạn số lỗi', () => {
  const b = roundtrip(sample());
  b.data.logs = Array.from({ length: 200001 }, () => ({}));
  assert.match(validateBackup(b).errors[0], /Quá nhiều bản ghi/);
  b.data.logs = Array.from({ length: 50 }, () => ({}));
  assert.equal(validateBackup(b).errors.length, 15);
});

test('xuất CSV: sắp theo ngày, chống chèn công thức, có BOM cho Excel', () => {
  const r = validateBackup(roundtrip(sample()));
  const csv = toCSV(r.data);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  const lines = csv.slice(1).split('\r\n');
  assert.equal(lines[0], 'Ngày,Bài,Mỗi hiệp,Số hiệp,Tổng,Đơn vị,Kiểm tra mức,Ghi chú');
  assert.equal(lines.length, 1 + 3 + 9); // 3 bản ghi, 9 set của buổi 19/12
  assert.deepEqual(
    lines.slice(1, 5).map((l) => l.slice(0, 10)),
    ['2026-12-10', '2026-12-11', '2026-12-11', '2026-12-19'],
  );
  assert.ok(lines.includes('2026-12-10,Handstand hop,5,1,5,cái,Có,Kiểm tra'));
  assert.ok(lines.includes(`2026-12-11,Handstand hop,3,4,12,cái,,"'=HYPERLINK(""x"")"`));
  assert.ok(lines.includes('2026-12-11,Video nghe,,,2,video,,')); // đếm số lượng: không có cột hiệp
});

test('xuất CSV: mỗi set của phần dẫn tập một dòng, có bên, tạ, bậc; set hop không bị ghi hai lần', () => {
  const s = sample();
  s.days[0].work = { ...WORK, 'C.warm.scap_push': { v: [10], f: [1] }, 'BM.hop.hop2': { v: [0, 3], f: [1, 1] } };
  s.logs.push({ id: 'w-2026-12-19-BM-hop-hop2-1', activityId: 'hop', date: '2026-12-19', reps: 3, sets: 1, note: '', test: false, createdAt: '2026-12-19T09:00:00.000Z' });
  const r = validateBackup(roundtrip(s));
  const lines = toCSV(r.data).slice(1).split('\r\n');
  assert.ok(lines.includes('2026-12-19,Tuck planche trên para,4,1,4,giây,,"set 2, hỏng dáng"'), lines.join('\n'));
  assert.ok(lines.includes('2026-12-19,Row ba lô một tay,12,1,12,lần,,"set 1, bên trái, 6,5 kg"'));
  assert.ok(lines.includes('2026-12-19,Row ba lô một tay,10,1,10,lần,,"set 2, bên phải, 6,5 kg"'));
  assert.ok(lines.some((l) => /^2026-12-19,L-sit trên para,12,1,12,giây,,"set 1, .+"$/.test(l)), 'L-sit có tên bậc');
  assert.ok(lines.includes('2026-12-19,Scap push-up,10,1,10,lần,,"khởi động, set 1"'));
  assert.deepEqual(lines.filter((l) => /hop/i.test(l) && l.startsWith('2026-12-19')), ['2026-12-19,Handstand hop,3,1,3,cái,,']);
});

test('link video (bản 1.0): chỉ http/https', () => {
  assert.equal(safeLink(''), '');
  assert.equal(safeLink('   '), '');
  assert.equal(safeLink('youtu.be/abc'), 'https://youtu.be/abc');
  assert.equal(safeLink('https://www.youtube.com/watch?v=abc&t=10'), 'https://www.youtube.com/watch?v=abc&t=10');
  assert.equal(safeLink('http://example.com'), 'http://example.com/');
  for (const s of ['javascript:alert(1)', 'JavaScript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'vbscript:x', 'https://user:pw@example.com', 'localhost:8080', 'https://a b.com', 'x'.repeat(501)]) {
    assert.equal(safeLink(s), null, s);
  }
});

test('ghi chú nhiều dòng: giữ xuống dòng, bỏ ký tự điều khiển, cắt độ dài', () => {
  assert.equal(cleanMultiline('a\r\nb\rc\n\td\u0000e', 100), 'a\nb\nc\n\td e');
  assert.equal(cleanMultiline('  xin chào  ', 3), 'xin');
  assert.equal(cleanMultiline(null, 10), '');
});

test('bản sao lưu của 1.1 (chưa có dataVersion): video 30/tuần, bỏ HSPU hạ chậm, hop theo lịch', () => {
  const neg = { id: 'neg', name: 'HSPU hạ chậm', icon: '🐢', color: '#ff8c8c', kind: 'reps', unit: 'cái', weeklyTarget: 10, perSet: 2, days: [1, 3, 5], tips: 'neg', active: true, order: 2, createdAt: '2026-12-10T00:00:00.000Z' };
  const b = roundtrip({ ...sample(), activities: [...sample().activities, neg] });
  delete b.dataVersion;
  b.version = 2; // bản sao lưu của 1.1 chưa có danh sách ngày
  delete b.data.days;
  // Chưa ghi hạ chậm lần nào: xoá hẳn
  let r = validateBackup(b);
  assert.equal(r.ok, true, r.errors?.join('\n'));
  assert.equal(r.summary.upgraded, true);
  assert.deepEqual(r.data.activities.map((a) => a.id), ['hop', 'video']);
  assert.equal(r.data.activities[1].weeklyTarget, 30);
  assert.equal(r.data.activities[0].weeklyTarget, 0); // 2.0: hop theo lịch tập
  assert.deepEqual(r.data.days, []);
  // Đã có bản ghi hạ chậm: chỉ tạm dừng, giữ lịch sử
  const withLog = JSON.parse(JSON.stringify(b));
  withLog.data.logs.push({ id: 'n1', activityId: 'neg', date: '2026-12-10', reps: 2, sets: 2, note: '', test: false, createdAt: '2026-12-10T10:00:00.000Z' });
  r = validateBackup(withLog);
  const n = r.data.activities.find((a) => a.id === 'neg');
  assert.equal(n.active, false);
  assert.equal(r.data.logs.length, 4);
  // Bản sao lưu dạng mới không bị chuyển lần nữa; dạng mới hơn thì từ chối
  const cur = roundtrip(sample());
  assert.equal(validateBackup(cur).summary.upgraded, false);
  assert.equal(validateBackup(cur).data.activities[1].weeklyTarget, 5); // mục tiêu bạn tự đổi được giữ nguyên
  assert.equal(validateBackup(cur).data.activities[0].weeklyTarget, 500);
  assert.match(validateBackup({ ...cur, dataVersion: 5 }).errors[0], /phiên bản mới hơn/);
  assert.equal(validateBackup({ ...cur, dataVersion: 'x' }).ok, false);
});

test('bản sao lưu của 1.2 (version 2, dạng 3): khôi phục được, hop và HSPU chuyển sang theo lịch', () => {
  const b = roundtrip(sample());
  b.version = 2;
  b.dataVersion = 3;
  delete b.data.days;
  delete b.data.settings.program;
  const r = validateBackup(b);
  assert.equal(r.ok, true, r.errors?.join('\n'));
  assert.equal(r.summary.upgraded, true);
  assert.equal(r.data.activities[0].weeklyTarget, 0);
  assert.deepEqual(r.data.days, []);
  assert.equal(r.data.settings.program, null); // giữ lịch đang dùng trên máy khi khôi phục
});

test('bản sao lưu của 2.0 (version 3, chưa có kết quả từng set): khôi phục được, giữ dấu tích và test', () => {
  const b = roundtrip(sample());
  b.version = 3;
  for (const d of b.data.days) delete d.work;
  delete b.data.settings.trainer;
  delete b.data.settings.stages;
  const r = validateBackup(b);
  assert.equal(r.ok, true, r.errors?.join('\n'));
  assert.equal(r.summary.upgraded, false);
  assert.deepEqual(r.data.days.map((d) => d.work), [{}, {}]);
  assert.deepEqual(r.data.days[0].checks, ['C.warm', 'C.test']);
  assert.equal(r.data.days[0].test.nowMax, 16);
  assert.deepEqual([r.data.settings.trainer, r.data.settings.stages], [null, null]); // giữ cài đặt đang dùng trên máy
});

test('kết quả từng set, cài đặt dẫn tập và bậc được làm sạch', () => {
  assert.deepEqual(cleanWork(null).value, {});
  const w = cleanWork({
    'A.next.tuck_para': { v: [3, 2], f: [1], load: 'x', stage: 12, ex: 'Hack<', other: 1 },
    'A.row.row': { v: [10], f: [0], load: 6.126 },
    'A.trong.lean': { v: [] },
  }).value;
  assert.deepEqual(w, { 'A.next.tuck_para': { v: [3, 2], f: [1, 1] }, 'A.row.row': { v: [10], f: [0], load: 6.13 } });
  for (const key of ['__proto__', 'constructor', 'A', 'A..b', '1.a.b', `A.${'x'.repeat(60)}`]) {
    assert.ok(cleanWork(JSON.parse(`{"${key}":{"v":[1]}}`)).error, key);
  }
  assert.equal(cleanWork({ 'A.a.b': { v: Array(500).fill(1) } }).value['A.a.b'].v.length, 60);
  assert.deepEqual(cleanPrefs(null), { sound: 'beep', prep: 5, auto: 'set', rest: 120, tempo: true });
  assert.deepEqual(cleanPrefs({ sound: 'loa', prep: 8, auto: true, rest: 150, tempo: false }), { sound: 'beep', prep: 8, auto: 'set', rest: 150, tempo: false });
  assert.deepEqual(cleanStages({ hollow: 2, lsit: 3, hop2: '1', row: 1 }), { hollow: 2 });
  assert.deepEqual(cleanStages('x'), {});
});

test('lịch tập trong cài đặt được làm sạch', async () => {
  const { cleanProgram } = await import('../js/model.js');
  assert.equal(cleanProgram(null), null);
  assert.equal(cleanProgram({ start: 'x' }), null);
  const p = cleanProgram({
    start: '2026-12-23', // Thứ tư → lùi về Thứ hai
    schedule: { A: { day: 9, time: '18:40' }, B: { day: 3, time: '25:00' }, C: { day: 5, time: '07:00' } },
    times: { wake: '06:00', commute: 999, bed: 'muộn' },
    weeks: { '2026-12-28': 'off', '2026-12-29': 'off', '2027-01-04': 'nghỉ' },
    nowVariant: 'bay',
  });
  assert.equal(p.start, '2026-12-21');
  assert.deepEqual(p.schedule.A, { day: 1, time: '18:40' }); // ngày sai → mặc định
  assert.deepEqual(p.schedule.B, { day: 3, time: '18:40' });
  assert.deepEqual(p.schedule.C, { day: 5, time: '07:00' });
  assert.deepEqual([p.times.wake, p.times.commute, p.times.bed], ['06:00', 60, '23:00']);
  assert.deepEqual(p.weeks, { '2026-12-28': 'off' }); // chỉ nhận Thứ hai và 2 loại tuần
  assert.equal(p.nowVariant, 'touch');
});

test('số dính với đơn vị khi xuống dòng, và chữ lạ vẫn được thoát mã', () => {
  assert.equal(prose('vai vượt cổ tay 21 cm, giữ 3 giây'), 'vai vượt cổ tay 21\u00a0cm, giữ 3\u00a0giây');
  assert.equal(prose('15 → 24 → 32 cm'), '15 → 24 → 32\u00a0cm');
  assert.equal(prose('2 sao, 3 mũi, 4 lầnx'), '2 sao, 3 mũi, 4 lầnx');
  assert.equal(prose('<b>5 cm</b>'), '&lt;b&gt;5\u00a0cm&lt;/b&gt;');
  assert.equal(prose(null), '');
});
