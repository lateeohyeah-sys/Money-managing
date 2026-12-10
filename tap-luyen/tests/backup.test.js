import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBackup, validateBackup, parseBackupText, toCSV } from '../js/backup.js';
import { safeLink, cleanMultiline } from '../js/util.js';

function sample() {
  return {
    activities: [
      { id: 'hop', name: 'Handstand hop', icon: '🤸', color: '#E3171E', kind: 'reps', unit: 'cái', weeklyTarget: 60, perSet: 3, days: [6, 1, 3, 5, 3], testable: true, tips: 'hop', active: true, order: 0, createdAt: '2026-12-10T00:00:00.000Z' },
      { id: 'video', name: 'Video nghe', icon: '🎧', color: '#8a0f1a', kind: 'video', unit: 'x', weeklyTarget: 5, perSet: 9, days: [1, 2, 3, 4, 5], testable: true, tips: 'listen', active: true, order: 3, createdAt: '2026-12-10T00:00:00.000Z' },
    ],
    logs: [
      { id: 'l1', activityId: 'hop', date: '2026-12-11', reps: 3, sets: 4, note: '=HYPERLINK("x")', test: false, createdAt: '2026-12-11T09:00:00.000Z' },
      { id: 'l2', activityId: 'hop', date: '2026-12-10', reps: 5, sets: 3, note: 'Kiểm tra', test: true, createdAt: '2026-12-10T09:00:00.000Z' },
    ],
    videos: [
      {
        id: 'v1',
        activityId: 'video',
        title: 'Podcast, "tập 1"',
        link: 'youtu.be/abc',
        minutes: 12,
        steps: { nosub: '2026-12-10', sub: '2026-12-10', analyze: '2026-12-11', relisten: '2026-12-11' },
        notes: 'dòng 1\r\ndòng 2',
        doneDate: '1999-01-01',
        createdAt: '2026-12-10T08:00:00.000Z',
      },
      { id: 'v2', activityId: 'video', title: 'Tin tức', link: '', minutes: 0, steps: { nosub: '2026-12-11' }, notes: '', doneDate: null, createdAt: '2026-12-11T08:00:00.000Z' },
    ],
    settings: { weekStart: 1, theme: 'dark', lastBackupAt: null, welcomeDismissed: true, createdAt: '2026-12-10T00:00:00.000Z', installHintDismissed: true, seeded: true },
  };
}

const roundtrip = (snap) => JSON.parse(JSON.stringify(buildBackup(snap)));

test('sao lưu rồi khôi phục giữ nguyên dữ liệu (đã làm sạch)', () => {
  const r = validateBackup(roundtrip(sample()));
  assert.equal(r.ok, true, r.errors?.join('\n'));
  const { activities, logs, videos, settings } = r.data;
  assert.equal(activities.length, 2);
  assert.deepEqual(activities[0].days, [1, 3, 5, 6]); // sắp xếp, bỏ trùng
  assert.equal(activities[0].color, '#e3171e');
  // video: luôn 1 mỗi hiệp, đơn vị "video", không có kiểm tra mức
  assert.equal(activities[1].perSet, 1);
  assert.equal(activities[1].unit, 'video');
  assert.equal(activities[1].testable, false);
  assert.equal(logs.length, 2);
  assert.equal(logs[1].sets, 1); // lần kiểm tra luôn là 1 hiệp
  assert.equal(videos[0].link, 'https://youtu.be/abc');
  assert.equal(videos[0].doneDate, '2026-12-11'); // tính lại, không tin giá trị trong file
  assert.equal(videos[0].notes, 'dòng 1\ndòng 2');
  assert.deepEqual(videos[1].steps, { nosub: '2026-12-11', sub: null, analyze: null, relisten: null });
  assert.equal(videos[1].doneDate, null);
  // cờ riêng của từng máy không nằm trong bản sao lưu
  assert.deepEqual(settings, { weekStart: 1, theme: 'dark', lastBackupAt: null, welcomeDismissed: true, createdAt: '2026-12-10T00:00:00.000Z' });
  assert.deepEqual(
    { ...r.summary, exportedAt: null },
    { exportedAt: null, activities: 2, logs: 2, videos: 2, videosDone: 1, from: '2026-12-10', to: '2026-12-11' },
  );
  assert.ok(r.summary.exportedAt === null || !Number.isNaN(Date.parse(r.summary.exportedAt)));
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
  assert.equal(validateBackup({ ...b, version: 2 }).ok, false);
  assert.equal(validateBackup({ ...b, version: '1' }).ok, false);
  assert.equal(validateBackup({ ...b, data: { ...b.data, logs: undefined } }).ok, false);
});

test('từ chối dữ liệu hỏng, báo rõ dòng nào', () => {
  const bad = (mutate) => {
    const b = roundtrip(sample());
    mutate(b.data);
    return validateBackup(b);
  };
  const cases = [
    [(d) => (d.videos[0].link = 'javascript:alert(1)'), /Video #1: link/],
    [(d) => (d.videos[0].link = 'data:text/html,hi'), /Video #1: link/],
    [(d) => (d.videos[0].steps.sub = '2026-02-30'), /Video #1: ngày/],
    [(d) => (d.videos[0].activityId = 'hop'), /Video #1/],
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
  assert.equal(lines[0], 'Ngày,Bài,Mỗi hiệp,Số hiệp,Tổng,Đơn vị,Kiểm tra mức,Ghi chú / tên video,Link');
  assert.equal(lines.length, 5);
  assert.deepEqual(
    lines.slice(1).map((l) => l.slice(0, 10)),
    ['2026-12-10', '2026-12-11', '2026-12-11', '2026-12-11'],
  );
  assert.ok(lines.includes('2026-12-10,Handstand hop,5,1,5,cái,Có,Kiểm tra,'));
  assert.ok(lines.includes(`2026-12-11,Handstand hop,3,4,12,cái,,"'=HYPERLINK(""x"")",`));
  assert.ok(lines.includes('2026-12-11,Video nghe,,,1,video,,"Podcast, ""tập 1""",https://youtu.be/abc'));
  assert.ok(lines.includes('2026-12-11,Video nghe,,,0,1/4 bước,,Tin tức,'));
});

test('link video: chỉ http/https', () => {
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
