import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addSeconds, amountOf, countIn, defaultGoal, emptyDaily, finishQuiz, isDone, leftOf, longestOf, minuteChoices, onDate, openBook, percentOf, planOf, readSpans, readVerse as read, restoreDaily, roundOn, runOf, savedYesterday, setGoal, solve, streakOf } from './daily-reading.ts';

const total = 1000, first = 100;
// 0~99, 100~399, 400~999번째 절로 된 책 세 권
const books = [{ first: 0, last: 99 }, { first, last: 399 }, { first: 400, last: 999 }], [before, mark, after] = books;
const bookOf = index => books.find(book => index <= book.last);
const readVerse = (state, index) => read(state, index, total, bookOf(index));
const through = (state, from, to) => { let next = state; for (let index = from; index <= to; index += 1) next = readVerse(next, index); return next; };
const on = (state, date) => onDate(state, first, date);
const begin = goal => ({ ...emptyDaily, goal: { ...defaultGoal, ...goal } });
const fill = (state, date) => addSeconds(on(state, date), 300);

test('고를 수 있는 시간은 3분부터 60분까지입니다', () => assert.deepEqual([minuteChoices[0], minuteChoices.at(-1)], [3, 60]));

test('목표 시간을 읽으면 퀴즈를 풀지 않아도 바로 한 칸이 채워집니다', () => {
  let state = on(begin(), '2027-01-01');
  assert.equal(state.at, first);
  for (let index = first; index < first + 10; index += 1) state = readVerse(state, index);
  state = addSeconds(state, 299);
  assert.equal(isDone(state), false);
  assert.equal(streakOf(state, '2027-01-01'), 0);
  state = addSeconds(state, 1);
  assert.equal(isDone(state), true);
  assert.equal(streakOf(state, '2027-01-01'), 1);
  assert.deepEqual(state.trail, [{ date: '2027-01-01', from: first, to: first + 9 }]);
  // 더 읽으면 오늘 칸에 담기고, 칸이 또 늘지는 않습니다.
  state = addSeconds(readVerse(state, first + 10), 400);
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
    const read = readVerse(state, other);
    assert.deepEqual([read.at, read.today.to, read.today.seen], [first, null, [other]]);
  }
  assert.equal(readVerse({ ...state, at: total - 1 }, total - 1).at, 0);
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
  for (const goal of [{ ...defaultGoal, days: 14 }, defaultGoal]) {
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

test('시간이나 책을 바꿔도 채운 칸은 그대로이고, 이미 읽은 만큼으로 줄이면 오늘 칸이 바로 채워집니다', () => {
  const done = fill(begin(), '2027-01-01');
  assert.deepEqual(openBook(setGoal(done, { ...defaultGoal, minutes: 30, days: 30 }), before).trail, done.trail);
  const long = addSeconds(on(begin({ minutes: 30 }), '2027-01-01'), 400);
  assert.equal(isDone(long), false);
  assert.equal(isDone(setGoal(long, defaultGoal)), true);
});

test('퀴즈는 시간을 채울 때까지 읽은 절에서만 냅니다', () => {
  let state = on(begin(), '2027-01-01');
  for (const index of [first, first + 1, first + 1, 700]) state = readVerse(state, index);
  assert.deepEqual(state.today.seen, [first, first + 1, 700]);
  state = readVerse(addSeconds(state, 300), first + 2); // 칸을 채운 뒤 더 읽어도 문제는 그대로입니다.
  assert.deepEqual(state.today.seen, [first, first + 1, 700]);
  assert.equal(state.today.to, first + 2);
});

test('푼 문제는 남아, 나갔다 와도 이어서 풉니다', () => {
  const state = solve(solve(addSeconds(on(begin(), '2027-01-01'), 300), 0), 2);
  assert.deepEqual(solve(state, 0).today.solved, [0, 2]);
  assert.deepEqual(restoreDaily(JSON.parse(JSON.stringify(state)), total).today.solved, [0, 2]);
  assert.deepEqual(on(state, '2027-01-02').today.solved, []);
});

test('퀴즈까지 푼 날은 그 칸에 적히고, 지난 날의 칸에도 적을 수 있습니다', () => {
  const state = fill(fill(begin(), '2027-01-01'), '2027-01-02');
  const solved = finishQuiz(state, '2027-01-01');
  assert.deepEqual(solved.trail.map(step => step.quiz), [true, undefined]);
  assert.deepEqual(finishQuiz(state, '2027-02-01').trail, state.trail); // 채우지 않은 날에는 적지 않습니다.
  assert.equal(streakOf(solved, '2027-01-02'), 2);
  assert.deepEqual(restoreDaily(JSON.parse(JSON.stringify(solved)), total).trail, solved.trail);
  assert.equal('quiz' in restoreDaily({ ...solved, trail: [{ ...solved.trail[0], quiz: 'x' }] }, total).trail[0], false);
});

test('시간을 채운 뒤 다른 책을 골라도 오늘 읽은 만큼만 칸에 담깁니다', () => {
  let state = on(begin(), '2027-01-01');
  for (let index = first; index < first + 5; index += 1) state = readVerse(state, index);
  const done = readVerse(openBook(addSeconds(state, 300), before), 0);
  assert.deepEqual(done.trail, [{ date: '2027-01-01', from: first, to: first + 4 }]);
  assert.equal(done.at, 1);
});

test('퀴즈까지 풀어야 채워지던 때에 시간만 채워 둔 기록은 채운 날로 엽니다', () => {
  const state = on(begin(), '2027-01-01'), old = { ...state, today: { ...state.today, seconds: 320, to: first + 3 } };
  assert.deepEqual(restoreDaily(old, total).trail, [{ date: '2027-01-01', from: first, to: first + 3 }]);
});

test('읽은 절을 적지 않던 때의 기록은 이어 읽은 자리로 대신합니다', () => {
  const old = { goal: { minutes: 5, days: 7 }, at: first + 3, today: { date: '2027-01-01', from: first, seconds: 200, cheered: false }, trail: [], kept: [], chance: true };
  assert.deepEqual(restoreDaily(old, total).today, { date: '2027-01-01', from: first, to: first + 2, seconds: 200, seen: [first, first + 1, first + 2], asked: false, solved: [], ended: false, away: null });
});

test('깨진 기록은 버립니다', () => {
  assert.deepEqual(restoreDaily({ goal: { minutes: 2, days: 7 }, at: -1, trail: [{ date: 'x' }], kept: [1] }, total), emptyDaily);
  assert.deepEqual(restoreDaily(null, total), emptyDaily);
  const state = fill(begin(), '2027-01-01');
  assert.deepEqual(restoreDaily(JSON.parse(JSON.stringify(state)), total), state);
  // 문제 수를 고르기 전의 기록은 세 문제로 엽니다.
  for (const quiz of [undefined, 0, 99]) assert.equal(restoreDaily({ goal: { minutes: 5, days: 7, quiz } }, total).goal.quiz, 3);
});

test('분량을 절 수로 정하면 그만큼 읽은 순간 칸이 채워집니다', () => {
  const goal = { by: 'verses', verses: 10 };
  assert.deepEqual([amountOf(begin().goal), amountOf(begin(goal).goal)], ['5분', '10절']);
  const nine = addSeconds(through(on(begin(goal), '2027-01-01'), first, first + 8), 9999); // 시간은 상관없습니다.
  assert.deepEqual([isDone(nine), leftOf(nine)], [false, { left: 1, part: 0.9 }]);
  const ten = readVerse(nine, first + 9);
  assert.deepEqual([isDone(ten), leftOf(ten)], [true, { left: 0, part: 1 }]);
  assert.deepEqual(ten.trail, [{ date: '2027-01-01', from: first, to: first + 9 }]);
  // 분량을 고르기 전의 기록은 시간으로 엽니다.
  assert.deepEqual(restoreDaily({ goal: { minutes: 5, days: 7, quiz: 3 } }, total).goal, defaultGoal);
  assert.deepEqual(restoreDaily(JSON.parse(JSON.stringify(ten)), total), ten);
});

test('책을 끝낸 날은 분량이 남아도 채운 날이고, 다음 책은 새 칸에서 시작합니다', () => {
  let state = through(on({ ...begin(), at: 397 }, '2027-01-01'), 397, 399);
  assert.equal(isDone(state), true);
  state = through(state, 400, 403); // 채운 뒤에 다음 책을 더 읽어도 한 칸에 두 책이 섞이지 않습니다.
  assert.deepEqual([state.trail, state.at], [[{ date: '2027-01-01', from: 397, to: 399 }], 404]);
});

test('다른 책을 골랐다가 돌아오면 멈춘 다음 절부터 이어지고, 다 읽은 책은 처음부터 시작합니다', () => {
  let state = through(on(begin(), '2027-01-01'), first, first + 4);
  state = readVerse(openBook(state, after), 400);
  assert.deepEqual([state.at, state.today.from, state.rest], [401, 400, [first + 5]]);
  assert.equal(openBook(state, after), state); // 같은 책을 다시 고르면 그대로입니다.
  const back = openBook(state, mark);
  assert.deepEqual([back.at, back.rest], [first + 5, [401]]);
  assert.equal(openBook({ ...back, at: 401, rest: [] }, mark).at, first);
  assert.deepEqual(restoreDaily(JSON.parse(JSON.stringify(back)), total).rest, [401]);
});

test('길에 없는 책만 읽고 분량을 채우면 그 책의 칸이 되고, 길도 그 책으로 넘어갑니다', () => {
  let state = through(on(begin(), '2027-01-01'), first, first + 1);
  state = addSeconds(through(state, 450, 459), 300);
  assert.deepEqual([state.trail, state.at, state.rest], [[{ date: '2027-01-01', from: 450, to: 459 }], 460, [first + 2]]);
  assert.deepEqual(readVerse(state, 460).trail[0].to, 460);
  // 잠깐 찾아본 말씀은 길을 바꾸지 않습니다.
  const peek = addSeconds(readVerse(through(on(begin(), '2027-01-01'), first, first + 5), 700), 300);
  assert.deepEqual([peek.trail[0].from, peek.at], [first, first + 6]);
  // 길에 있는 책의 앞부분을 다시 읽어도 자리는 그대로입니다.
  const again = addSeconds(through(on({ ...begin(), at: 300 }, '2027-01-01'), 110, 130), 300);
  assert.deepEqual([again.trail, again.at], [[{ date: '2027-01-01', from: 300, to: 300 }], 300]);
});

test('길에는 고른 책을 이번에 읽기 시작한 뒤의 칸만 모입니다', () => {
  const step = (from, to) => ({ date: '2027-01-01', from, to });
  const trail = [step(100, 250), step(400, 420), step(251, 399), step(421, 440), step(100, 120), step(0, 9), step(121, 121), step(121, 150)];
  assert.deepEqual(runOf(trail, mark, 151), [4, 6, 7]); // 다시 읽기 전의 0, 2번 칸은 지난 길입니다.
  assert.deepEqual(runOf(trail, after, 441), [1, 3]);
  assert.deepEqual(runOf(trail.slice(0, 4), mark, 100), []); // 다 읽은 책을 다시 고르면 빈 길
  assert.deepEqual(runOf(trail.slice(0, 4), mark), [0, 2]); // 끝낸 날에는 다 채운 길
});

test('책 끝까지를 하루 분량씩 나눕니다', () => {
  const verses = Array.from({ length: total }, () => ({ text: '가'.repeat(28) })); // 한 절에 6초쯤
  assert.deepEqual(planOf(verses, 390, 399, { ...defaultGoal, by: 'verses', verses: 4 }), [390, 394, 398]);
  assert.deepEqual(planOf(verses, first, 399, defaultGoal), [100, 150, 200, 250, 300, 350]);
  assert.deepEqual(planOf(verses, 399, 399, defaultGoal), [399]);
});

test('읽은 절은 겹쳐도 한 번만 세고, 진도는 다 읽어야 100%입니다', () => {
  const trail = [{ from: 100, to: 120 }, { from: 0, to: 9 }, { from: 110, to: 130 }], today = { from: 131, to: 140 };
  const spans = readSpans({ trail, today });
  assert.deepEqual(spans, [{ first: 0, last: 9 }, { first: 100, last: 140 }]);
  assert.deepEqual(books.map(book => countIn(spans, book)), [10, 41, 0]);
  assert.deepEqual([percentOf(0, 300), percentOf(1, 300), percentOf(299, 300), percentOf(300, 300)], ['', '1%', '99%', '100%']);
  assert.deepEqual(trail[0], { from: 100, to: 120 }); // 원래 기록은 바뀌지 않습니다.
});

test('가장 길게 이어 온 날에는 기회로 이어 준 날을 끊지도 세지도 않습니다', () => {
  const trail = ['01', '02', '04', '05', '08', '09'].map(day => ({ date: `2027-01-${day}`, from: 0, to: 0 }));
  assert.equal(longestOf({ trail, kept: ['2027-01-03'] }), 4);
  assert.equal(longestOf({ trail, kept: [] }), 2);
  assert.equal(longestOf(emptyDaily), 0);
});
