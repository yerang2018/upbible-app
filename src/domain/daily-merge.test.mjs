import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyDaily, restoreDaily, streakOf } from './daily-reading.ts';
import { mergeDaily } from './daily-merge.ts';

const goal = { by: 'minutes', minutes: 5, verses: 30, days: 7, quiz: 3 };
const step = (day, from, to, quiz) => ({ date: `2027-01-${String(day).padStart(2, '0')}`, from, to, ...(quiz ? { quiz } : {}) });
const open = (day, seconds, from) => ({ date: `2027-01-${String(day).padStart(2, '0')}`, from, to: from, seconds, seen: [from], asked: false, solved: [], ended: false, away: null });
const state = over => ({ ...emptyDaily, goal, ...over });

test('새 폰에서 불러오면 길, 연속 일수, 목표, 읽던 자리가 그대로 돌아옵니다', () => {
  const old = state({ goal: { ...goal, minutes: 10, days: 30 }, at: 90, trail: [step(1, 0, 29), step(2, 30, 59), step(3, 60, 89)], wins: ['2027-01-03'], chance: false });
  const merged = mergeDaily(state({}), old);
  assert.deepEqual(merged, old);
  assert.equal(streakOf(merged, '2027-01-03'), 3);
});
test('두 기기에서 번갈아 읽은 날이 모두 남고 이어집니다', () => {
  const here = state({ at: 60, trail: [step(1, 0, 29), step(3, 30, 59)], kept: ['2027-01-02'], chance: false });
  const there = state({ at: 90, trail: [step(2, 30, 59), step(4, 60, 89)] });
  const merged = mergeDaily(here, there);
  assert.deepEqual(merged.trail.map(({ date }) => date.slice(-1)), ['1', '2', '3', '4']);
  assert.deepEqual(merged.kept, []);
  assert.equal(merged.at, 90);
  assert.equal(streakOf(merged, '2027-01-04'), 4);
});
test('같은 날은 더 많이 읽은 쪽을 남기고, 퀴즈를 푼 표시는 지우지 않습니다', () => {
  const merged = mergeDaily(state({ trail: [step(1, 0, 10, true)] }), state({ trail: [step(1, 0, 29)] }));
  assert.deepEqual(merged.trail, [step(1, 0, 29, true)]);
});
test('같은 날 읽는 중이면 더 오래 읽은 쪽의 자리를 따릅니다', () => {
  const here = state({ at: 5, today: open(5, 60, 4) }), there = state({ at: 9, today: open(5, 200, 8) });
  assert.equal(mergeDaily(here, there).at, 9);
  assert.equal(mergeDaily(there, here).at, 9);
});
test('서버에 기록이 없으면 이 기기의 길을 지우지 않습니다', () => {
  const here = state({ trail: [step(1, 0, 29)] });
  assert.equal(mergeDaily(here, null), here);
});
test('빈 기기와 합치거나 여러 번 합쳐도 달라지지 않습니다', () => {
  const here = state({ at: 60, trail: [step(1, 0, 29)], today: open(2, 30, 30) }), there = state({ at: 90, trail: [step(1, 0, 29), step(3, 60, 89)], wins: ['2027-01-03'] });
  const once = mergeDaily(here, there);
  assert.deepEqual(mergeDaily(once, there), once);
  assert.deepEqual(mergeDaily(here, emptyDaily), here);
  assert.deepEqual(restoreDaily(JSON.parse(JSON.stringify(once)), 31103), once);
});
