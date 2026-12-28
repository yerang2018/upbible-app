import assert from 'node:assert/strict';
import test from 'node:test';
import { addDays, daysBetween, mergePlans, restorePlan } from './year-plan.ts';

const total = 31103, start = '2026-12-25';
const plan = (startedAt, read, days, paces = []) => ({ startedAt, startDate: start, startIndex: 0, read, days, paces: [{ date: start, read: 0 }, ...paces] });

test('날짜는 달과 해가 바뀌어도 이어집니다', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
  assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3);
});
test('저장한 통독 기록을 그대로 되살리고 깨진 값은 버립니다', () => {
  const saved = plan(1, [[0, 4]], { [start]: 5 }, [{ date: addDays(start, 3), read: 5 }]);
  assert.deepEqual(restorePlan(JSON.parse(JSON.stringify(saved)), total), saved);
  for (const bad of [null, [], 'x', {}, { startDate: '어제', startedAt: 1 }]) assert.equal(restorePlan(bad, total), null);
  const partly = restorePlan({ ...saved, read: [[0, 4], [9, 2], [-1, 3], [0, 99999]], days: { [start]: 5, x: 1 }, paces: 'x' }, total);
  assert.deepEqual(partly.read, [[0, 4]]);
  assert.deepEqual(partly.days, { [start]: 5 });
  assert.equal(partly.paces.length, 1);
});
test('두 기기의 통독 기록을 합칩니다', () => {
  const { plan: merged, conflict } = mergePlans(plan(1, [[0, 4]], { [start]: 5 }), plan(1, [[0, 7]], { [start]: 8 }), plan(1, [[0, 4], [100, 101]], { [start]: 7 }));
  assert.equal(conflict, false);
  assert.deepEqual(merged.read, [[0, 7], [100, 101]]);
  assert.equal(merged.days[start], 10);
});
test('한쪽에만 통독 기록이 있어도 지우지 않습니다', () => {
  const saved = plan(1, [[0, 4]], { [start]: 5 });
  assert.equal(mergePlans(saved, saved, undefined).plan, saved);
  assert.equal(mergePlans(undefined, undefined, saved).plan, saved);
});
test('다시 시작한 기록을 우선하고, 양쪽이 따로 시작했으면 고르게 합니다', () => {
  const old = plan(1, [], {}), fresh = plan(2, [], {}), other = plan(3, [], {});
  assert.equal(mergePlans(old, old, fresh).plan, fresh);
  assert.equal(mergePlans(old, fresh, old).plan, fresh);
  assert.equal(mergePlans(old, fresh, other).conflict, true);
});
