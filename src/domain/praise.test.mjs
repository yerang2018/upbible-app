import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addSeconds, emptyDaily, fillToday, isMark, nextMark, onDate } from './daily-reading.ts';
import { aheadOf, cheerFor, markTitle, nextStop, nudgeFor, stretchOf, targetOf, widgetLine } from './praise.ts';

const first = 100;
const read = (state, date) => addSeconds(onDate(state, first, date), 300);
const fill = (state, date) => fillToday(read(state, date));
const days = (...list) => list.reduce((state, day) => fill(state, `2027-01-${day}`), { ...emptyDaily, goal: { minutes: 5, days: 7, quiz: 3 } });

test('중간 목표는 3, 7, 14일에서 시작하고 일 년 뒤에도 이어집니다', () => {
  assert.deepEqual([0, 3, 6, 7, 365, 400, 449].map(nextMark), [3, 7, 7, 14, 400, 450, 450]);
  assert.deepEqual([0, 1, 3, 4, 7, 365, 366, 400].map(isMark), [false, false, true, false, true, true, false, true]);
});

test('막대는 스스로 정한 목표까지 차오르고, 이룬 날에는 가득 찬 채로 남습니다', () => {
  assert.deepEqual(stretchOf(0, false, 7), { count: 0, size: 7, full: false });
  assert.deepEqual(stretchOf(3, true, 7), { count: 3, size: 7, full: false });
  assert.deepEqual(stretchOf(7, true, 7), { count: 7, size: 7, full: true });
  assert.deepEqual(stretchOf(7, false, 7), { count: 7, size: 14, full: false }); // 다음 날부터는 다시 7일을 더한 14일
  assert.deepEqual(stretchOf(8, true, 7), { count: 8, size: 14, full: false });
  assert.deepEqual([0, 6, 7, 13, 14].map(streak => targetOf(streak, 7)), [7, 7, 14, 14, 21]);
  assert.deepEqual([0, 3, 7].map(streak => nextStop(streak, 5)), [3, 5, 10]); // 축하하는 날과 목표 가운데 가까운 쪽
});

test('칭찬은 날마다 다르고, 다음 목표까지 남은 날을 말합니다', () => {
  assert.notEqual(cheerFor(1), cheerFor(2));
  assert.equal(cheerFor(1), cheerFor(8));
  assert.equal(aheadOf(6, 7), '내일이면 7일 연속입니다');
  assert.equal(aheadOf(1, 7), '2일만 더 읽으면 3일 연속입니다');
  assert.equal(aheadOf(7, 10), '3일만 더 읽으면 10일 연속입니다');
  assert.equal(markTitle(3), '작심삼일을 넘었습니다');
  assert.equal(markTitle(40), '40일을 이어 왔습니다');
});

test('알림은 이어 온 날을 말하고, 정말 끊기는 날 저녁에만 끝난다고 말합니다', () => {
  const state = days('01', '02');
  assert.equal(nudgeFor(state, first, '2027-01-02', false), null); // 이미 채운 날
  assert.deepEqual(nudgeFor(state, first, '2027-01-03', false), { title: '2일 연속', body: '오늘 5분이면 3일 연속이 됩니다.' });
  assert.equal(nudgeFor(state, first, '2027-01-03', true).title, '오늘 칸이 아직 비어 있습니다'); // 기회가 남아 아직 끊기지 않습니다.
  assert.equal(nudgeFor(state, first, '2027-01-04', false).title, '어제 하루는 지켜 드렸습니다');
  assert.equal(nudgeFor(state, first, '2027-01-04', true).title, '2일 연속이 오늘 끝납니다');
  assert.equal(nudgeFor(state, first, '2027-01-05', false).title, '오늘 다시 이어 볼까요?');
  assert.equal(nudgeFor(state, first, '2027-01-05', true), null);
  assert.equal(nudgeFor(emptyDaily, first, '2027-01-05', false).title, '오늘 말씀');
});

test('다 읽고 퀴즈만 남은 날에는 퀴즈만 남았다고 말합니다', () => {
  const state = read(days('01', '02'), '2027-01-03');
  assert.equal(nudgeFor(state, first, '2027-01-03', true).body, '복습 퀴즈만 풀면 3일 연속이 됩니다.');
  assert.equal(nudgeFor(state, first, '2027-01-03', false).title, '오늘 말씀은 다 읽었습니다');
  assert.equal(widgetLine(state, first, '2027-01-03'), '복습 퀴즈만 남았습니다');
  assert.equal(widgetLine(state, first, '2027-01-04'), '2일 연속 · 오늘 5분');
});

test('위젯은 앱을 열지 않은 날에도 그날에 맞는 말을 보여 줍니다', () => {
  const state = days('01', '02');
  assert.deepEqual(['02', '03', '04', '05'].map(day => widgetLine(state, first, `2027-01-${day}`)),
    ['2일 연속', '2일 연속 · 오늘 5분', '2일 연속 · 오늘 5분', '0일 연속 · 오늘 5분']);
  assert.equal(widgetLine(emptyDaily, first, '2027-01-01'), '');
});
