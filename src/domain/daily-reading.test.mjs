import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addSeconds, daysToRead, emptyDaily, fillToday, isDone, isDue, minuteChoices, onDate, readVerse, restoreDaily, roundOn, savedYesterday, setGoal, solve, startAt, streakOf } from './daily-reading.ts';

const total = 1000, first = 100;
const on = (state, date) => onDate(state, first, date);
const begin = goal => ({ ...emptyDaily, goal: { minutes: 5, days: 7, quiz: 3, ...goal } });
const fill = (state, date) => fillToday(addSeconds(on(state, date), 300));

test('고를 수 있는 시간은 5분부터입니다', () => assert.equal(Math.min(...minuteChoices), 5));

test('목표 시간을 읽고 복습 퀴즈까지 풀어야 한 칸이 채워집니다', () => {
  let state = on(begin(), '2027-01-01');
  assert.equal(state.at, first);
  for (let index = first; index < first + 10; index += 1) state = readVerse(state, index, total);
  state = addSeconds(state, 299);
  assert.equal(isDue(state), false);
  assert.equal(fillToday(state), state); // 시간을 다 읽기 전에는 채워지지 않습니다.
  state = addSeconds(state, 1);
  assert.equal(isDue(state), true);
  assert.equal(isDone(state), false);
  assert.equal(streakOf(state, '2027-01-01'), 0);
  state = fillToday(state);
  assert.equal(isDone(state), true);
  assert.equal(isDue(state), false);
  assert.deepEqual(state.trail, [{ date: '2027-01-01', from: first, to: first + 9 }]);
  // 더 읽으면 오늘 칸에 담기고, 칸이 또 늘지는 않습니다.
  state = addSeconds(readVerse(state, first + 10, total), 400);
  assert.deepEqual(state.trail, [{ date: '2027-01-01', from: first, to: first + 10 }]);
  const next = on(state, '2027-01-02');
  assert.equal(next.at, first + 11);
  assert.equal(next.today.seconds, 0);
  assert.equal(isDone(next), false);
});

test('시간을 채우지 못한 날은 칸도 연속 일수도 늘지 않습니다', () => {
  const state = addSeconds(on(begin(), '2027-01-01'), 200);
  assert.equal(state.trail.length, 0);
  assert.equal(streakOf(state, '2027-01-01'), 0);
});

test('저장한 말씀을 열어 읽어도 이어 읽을 자리는 그대로이고, 성경 끝에서는 처음으로 돌아갑니다', () => {
  const state = on(begin(), '2027-01-01');
  for (const other of [5, 500]) {
    const read = readVerse(state, other, total);
    assert.deepEqual([read.at, read.today.to, read.today.seen], [first, null, [other]]);
  }
  assert.equal(readVerse(startAt(state, total - 1), total - 1, total).at, 0);
});

test('하루 빠지면 기회를 한 번 써서 이어 주고, 두 번째는 다시 셉니다', () => {
  let state = begin();
  for (const day of ['01', '02', '03']) state = fill(state, `2027-01-${day}`);
  assert.equal(streakOf(on(state, '2027-01-04'), '2027-01-04'), 3); // 아직 안 읽은 오늘은 빠진 날이 아닙니다.
  assert.equal(on(state, '2027-01-04').chance, true);
  assert.equal(streakOf(on(state, '2027-01-05'), '2027-01-05'), 3); // 4일을 이어 줌
  assert.equal(streakOf(on(state, '2027-01-06'), '2027-01-06'), 0); // 이틀은 이어 주지 않음
  state = fill(state, '2027-01-05');
  assert.equal(streakOf(state, '2027-01-05'), 4);
  assert.equal(state.chance, false);
  assert.equal(streakOf(on(state, '2027-01-07'), '2027-01-07'), 0);
  state = fill(state, '2027-01-07');
  assert.equal(streakOf(state, '2027-01-07'), 1);
  assert.equal(state.chance, true); // 새로 시작하면 기회도 새로 생깁니다.
});

test('지켜 준 다음 날에만 지켜 드렸다고 알립니다', () => {
  const kept = { kept: ['2026-12-27'] };
  assert.equal(savedYesterday(kept, '2026-12-28'), true);
  assert.equal(savedYesterday(kept, '2026-12-29'), false);
  assert.equal(savedYesterday({ kept: [] }, '2026-12-28'), false);
});

test('목표 일수를 이루면 기회가 다시 생깁니다', () => {
  let state = begin({ days: 3 });
  for (const day of ['01', '03', '04']) state = fill(state, `2027-01-${day}`);
  assert.equal(streakOf(state, '2027-01-04'), 3);
  assert.equal(state.chance, true);
});

test('스스로 정한 목표를 이룰 때마다 색이 하나씩 넘어가고, 채운 칸은 그때의 색으로 남습니다', () => {
  const day = date => `2027-01-${String(date).padStart(2, '0')}`;
  let state = begin({ days: 7 });
  for (let date = 1; date <= 7; date += 1) state = fill(state, day(date));
  assert.deepEqual(state.wins, [day(7)]);
  assert.equal(roundOn(state, day(7)), 0); // 목표를 이룬 날의 칸까지 첫 색
  assert.equal(roundOn(state, day(8)), 1);
  // 목표를 14일로 올리면 14일째에, 그대로 두어도 다음 7일을 채운 14일째에 다시 넘어갑니다.
  for (const goal of [{ minutes: 5, days: 14 }, { minutes: 5, days: 7 }]) {
    let next = setGoal(on(state, day(8)), goal);
    for (let date = 8; date <= 14; date += 1) next = fill(next, day(date));
    assert.deepEqual(next.wins, [day(7), day(14)]);
    assert.equal(roundOn(next, day(10)), 1);
  }
  // 며칠 빠져 처음부터 다시 세어도 이룬 색은 그대로입니다.
  const later = fill(state, day(20));
  assert.equal(streakOf(later, day(20)), 1);
  assert.equal(roundOn(later, day(20)), 1);
  // 색이 없던 예전 기록도 첫 색으로 열립니다.
  const { wins, ...old } = state;
  assert.equal(wins.length, 1);
  assert.deepEqual(restoreDaily(old, total).wins, []);
  assert.deepEqual(restoreDaily(JSON.parse(JSON.stringify(state)), total).wins, state.wins);
});

test('시간이나 책을 바꿔도 채운 칸은 그대로이고, 이미 읽은 시간으로 줄이면 바로 퀴즈로 넘어갑니다', () => {
  const done = fill(begin(), '2027-01-01');
  assert.deepEqual(startAt(setGoal(done, { minutes: 30, days: 30 }), 0).trail, done.trail);
  const long = addSeconds(on(begin({ minutes: 30 }), '2027-01-01'), 400);
  assert.equal(isDue(long), false);
  assert.equal(isDue(setGoal(long, { minutes: 5, days: 7 })), true);
});

test('퀴즈는 시간을 채울 때까지 읽은 절에서만 냅니다', () => {
  let state = on(begin(), '2027-01-01');
  for (const index of [first, first + 1, first + 1, 700]) state = readVerse(state, index, total);
  assert.deepEqual(state.today.seen, [first, first + 1, 700]);
  state = readVerse(addSeconds(state, 300), first + 2, total); // 퀴즈를 미루고 더 읽어도 문제는 그대로입니다.
  assert.deepEqual(state.today.seen, [first, first + 1, 700]);
  assert.equal(state.today.to, first + 2);
});

test('푼 문제는 남아, 나갔다 와도 이어서 풉니다', () => {
  const state = solve(solve(addSeconds(on(begin(), '2027-01-01'), 300), 0), 2);
  assert.deepEqual(solve(state, 0).today.solved, [0, 2]);
  assert.deepEqual(restoreDaily(JSON.parse(JSON.stringify(state)), total).today.solved, [0, 2]);
  assert.deepEqual(on(state, '2027-01-02').today.solved, []);
});

test('시간을 채운 뒤 다른 책을 골라도 오늘 읽은 만큼만 칸에 담깁니다', () => {
  let state = on(begin(), '2027-01-01');
  for (let index = first; index < first + 5; index += 1) state = readVerse(state, index, total);
  const due = readVerse(startAt(addSeconds(state, 300), 0), 0, total);
  assert.deepEqual(fillToday(due).trail, [{ date: '2027-01-01', from: first, to: first + 4 }]);
  const done = readVerse(startAt(fillToday(addSeconds(state, 300)), 0), 0, total);
  assert.deepEqual(done.trail, [{ date: '2027-01-01', from: first, to: first + 4 }]);
  assert.equal(done.at, 1);
});

test('읽은 절을 적지 않던 때의 기록은 이어 읽은 자리로 대신합니다', () => {
  const old = { goal: { minutes: 5, days: 7 }, at: first + 3, today: { date: '2027-01-01', from: first, seconds: 200, cheered: false }, trail: [], kept: [], chance: true };
  assert.deepEqual(restoreDaily(old, total).today, { date: '2027-01-01', from: first, to: first + 2, seconds: 200, seen: [first, first + 1, first + 2], asked: false, solved: [] });
});

test('깨진 기록은 버리고, 책을 며칠에 읽을지 어림합니다', () => {
  assert.deepEqual(restoreDaily({ goal: { minutes: 3, days: 7 }, at: -1, trail: [{ date: 'x' }], kept: [1] }, total), emptyDaily);
  assert.deepEqual(restoreDaily(null, total), emptyDaily);
  const state = fill(begin(), '2027-01-01');
  assert.deepEqual(restoreDaily(JSON.parse(JSON.stringify(state)), total), state);
  assert.equal(daysToRead([{ text: '가'.repeat(2800) }], 5), 2);
  // 문제 수를 고르기 전의 기록은 세 문제로 엽니다.
  for (const quiz of [undefined, 0, 99]) assert.equal(restoreDaily({ goal: { minutes: 5, days: 7, quiz } }, total).goal.quiz, 3);
});
