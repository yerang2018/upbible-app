import assert from 'node:assert/strict';
import test from 'node:test';
import { addDays, catchUp, createPlan, dayState, goalOn, markRead, mergePlans, nextUnread, planEndDate, planMonths, planStatus, readCount, restorePlan, weekOf } from './year-plan.ts';

const total = 31103;
const start = '2026-12-25';
const readMany = (plan, from, count, date) => {
  let next = plan;
  for (let index = from; index < from + count; index += 1) next = markRead(next, index, date);
  return next;
};

test('365일로 나누면 하루 86절이고 시작한 날이 1일째입니다', () => {
  const plan = createPlan(start, 0, 1);
  assert.equal(planEndDate(plan), '2027-12-24');
  assert.equal(goalOn(plan, start, total), 86);
  const status = planStatus(plan, start, total);
  assert.deepEqual([status.dayNumber, status.todayGoal, status.behind, status.percent, status.phase], [1, 86, 0, 0, 'active']);
});
test('같은 절을 다시 읽어도 한 번만 세고 이어진 절은 한 구간으로 저장합니다', () => {
  let plan = readMany(createPlan(start, 0, 1), 0, 10, start);
  plan = markRead(plan, 5, addDays(start, 1));
  assert.equal(readCount(plan), 10);
  assert.deepEqual(plan.read, [[0, 9]]);
  assert.deepEqual(plan.days, { [start]: 10 });
});
test('빠진 날만큼 밀리고, 다시 맞추면 끝나는 날은 그대로 하루 분량이 늘어납니다', () => {
  const plan = readMany(createPlan(start, 0, 1), 0, 86, start);
  const later = addDays(start, 10);
  assert.equal(planStatus(plan, later, total).behind, 86 * 9);
  const adjusted = catchUp(plan, later);
  const status = planStatus(adjusted, later, total);
  assert.equal(status.behind, 0);
  assert.equal(status.todayGoal, Math.ceil((total - 86) / 355));
  assert.equal(planEndDate(adjusted), planEndDate(plan));
  assert.equal(goalOn(adjusted, start, total), 86);
});
test('오늘 읽던 중에 다시 맞춰도 오늘 읽은 절은 오늘 분량에 들어갑니다', () => {
  const later = addDays(start, 5);
  const plan = catchUp(readMany(createPlan(start, 0, 1), 0, 20, later), later);
  assert.equal(planStatus(plan, later, total).todayRead, 20);
  assert.equal(plan.paces.at(-1).read, 0);
});
test('하루 분량을 매일 채우면 1년 안에 다 읽습니다', () => {
  const small = 1000;
  let plan = createPlan(start, 0, 1), index = 0, date = start;
  for (let day = 0; day < 365 && index < small; day += 1) {
    date = addDays(start, day);
    const { todayGoal, behind } = planStatus(plan, date, small);
    assert.equal(behind, 0);
    plan = readMany(plan, index, todayGoal, date); index += todayGoal;
  }
  assert.equal(planStatus(plan, date, small).phase, 'done');
  assert.equal(planStatus(plan, date, small).percent, 100);
  assert.equal(dayState(plan, date, small), 'full');
  assert.equal(nextUnread(plan, small), null);
});
test('1년이 지나면 끝난 상태이고 밀린 절을 세지 않습니다', () => {
  const status = planStatus(createPlan(start, 0, 1), addDays(start, 365), total);
  assert.deepEqual([status.phase, status.behind, status.todayGoal, status.dayNumber], ['ended', 0, 0, 365]);
});
test('달력 표시는 채운 날, 읽은 날, 안 읽은 날을 구분합니다', () => {
  let plan = readMany(createPlan(start, 0, 1), 0, 86, start);
  plan = readMany(plan, 86, 3, addDays(start, 1));
  assert.deepEqual([0, 1, 2].map(day => dayState(plan, addDays(start, day), total)), ['full', 'part', 'none']);
});
test('안 읽은 곳은 시작한 절부터 찾고 끝나면 앞으로 돌아옵니다', () => {
  let plan = readMany(createPlan(start, 6, 1), 6, 2, start);
  assert.equal(nextUnread(plan, 10), 8);
  plan = readMany(plan, 8, 2, start);
  assert.equal(nextUnread(plan, 10), 0);
});
test('저장한 계획을 그대로 되살리고 깨진 값은 버립니다', () => {
  const plan = catchUp(readMany(createPlan(start, 0, 1), 0, 5, start), addDays(start, 3));
  assert.deepEqual(restorePlan(JSON.parse(JSON.stringify(plan)), total), plan);
  for (const bad of [null, [], 'x', {}, { startDate: '어제', startedAt: 1 }]) assert.equal(restorePlan(bad, total), null);
  const partly = restorePlan({ ...plan, read: [[0, 4], [9, 2], [-1, 3], [0, 99999]], days: { [start]: 5, x: 1 }, paces: 'x' }, total);
  assert.deepEqual(partly.read, [[0, 4]]);
  assert.deepEqual(partly.days, { [start]: 5 });
  assert.equal(partly.paces.length, 1);
});
test('두 기기에서 읽은 진도를 합칩니다', () => {
  const base = readMany(createPlan(start, 0, 1), 0, 5, start);
  const here = readMany(base, 5, 3, start), there = readMany(base, 100, 2, start);
  const { plan, conflict } = mergePlans(base, here, there);
  assert.equal(conflict, false);
  assert.equal(readCount(plan), 10);
  assert.equal(plan.days[start], 10);
});
test('예전 앱이 계획 없이 저장해도 통독 기록을 지우지 않습니다', () => {
  const plan = readMany(createPlan(start, 0, 1), 0, 5, start);
  assert.equal(mergePlans(plan, plan, undefined).plan, plan);
  assert.equal(mergePlans(undefined, undefined, plan).plan, plan);
});
test('다시 시작한 계획을 우선하고, 양쪽이 따로 시작했으면 고르게 합니다', () => {
  const old = createPlan(start, 0, 1), fresh = createPlan(start, 0, 2), other = createPlan(start, 0, 3);
  assert.equal(mergePlans(old, old, fresh).plan, fresh);
  assert.equal(mergePlans(old, fresh, old).plan, fresh);
  assert.equal(mergePlans(old, fresh, other).conflict, true);
});

test('한 주는 일요일에 시작하고 달과 해가 바뀌어도 이어집니다', () => {
  assert.equal(weekOf('2026-12-27'), '2026-12-27');
  assert.equal(weekOf('2026-12-26'), '2026-12-20');
  assert.equal(weekOf('2027-01-01'), '2026-12-27');
});

test('1년 기록은 시작한 달부터 끝나는 달까지 빠짐없이 보여 줍니다', () => {
  const months = planMonths(createPlan(start, 0, 1));
  assert.equal(months.length, 13);
  assert.deepEqual([months[0], months[1], months[2], months.at(-1)], ['2026-12', '2027-01', '2027-02', '2027-12']);
  assert.equal(planMonths(createPlan('2027-01-01', 0, 1)).length, 12);
});
