import { dateKeyOf, isDateKey } from './reading-log.ts';

// 1년 통독 계획입니다. 화면·저장과 떨어진 순수 계산만 둡니다.
// 읽은 절은 성경 전체 순서의 번호 구간으로 저장해 3만 절을 다 읽어도 기록이 작습니다.
export type YearPlan = {
  startedAt: number; // 계획을 구분하는 값. 같은 날 다시 시작해도 예전 기록과 섞이지 않습니다.
  startDate: string; // 'YYYY-MM-DD', 이날이 1일째
  startIndex: number; // 읽기 시작한 절 번호
  read: [number, number][]; // 읽은 절 번호 구간(양 끝 포함, 오름차순)
  days: Record<string, number>; // 날짜 → 그날 새로 읽은 절 수
  paces: { date: string; read: number }[]; // 하루 분량을 정한 날과 그 전까지 읽은 절 수
};

export const planDays = 365;

function toDay(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / 86400000);
}
export const daysBetween = (from: string, to: string) => toDay(to) - toDay(from);
export function addDays(key: string, amount: number) {
  const [year, month, day] = key.split('-').map(Number);
  return dateKeyOf(new Date(year, month - 1, day + amount));
}
// 그날이 든 주의 일요일입니다.
export const weekOf = (key: string) => addDays(key, -((toDay(key) + 4) % 7));
// 통독 1년에 걸친 달들입니다. 달 중간에 시작하면 13줄이 됩니다.
export function planMonths(plan: YearPlan) {
  const end = planEndDate(plan).slice(0, 7), months: string[] = [];
  for (let month = plan.startDate.slice(0, 7); month <= end; month = addDays(`${month}-01`, 32).slice(0, 7)) months.push(month);
  return months;
}
export const planEndDate = (plan: YearPlan) => addDays(plan.startDate, planDays - 1);

export function createPlan(date: string, startIndex: number, startedAt: number): YearPlan {
  return { startedAt, startDate: date, startIndex, read: [], days: {}, paces: [{ date, read: 0 }] };
}

function joinRanges(ranges: readonly [number, number][]): [number, number][] {
  const result: [number, number][] = [];
  for (const [start, end] of [...ranges].sort((a, b) => a[0] - b[0])) {
    const last = result[result.length - 1];
    if (last && start <= last[1] + 1) last[1] = Math.max(last[1], end);
    else result.push([start, end]);
  }
  return result;
}
export const readCount = (plan: YearPlan) => plan.read.reduce((sum, [start, end]) => sum + end - start + 1, 0);
export const hasRead = (plan: YearPlan, index: number) => plan.read.some(([start, end]) => start <= index && index <= end);

// 이미 읽은 절을 다시 넘겨도 진도는 늘지 않습니다.
export function markRead(plan: YearPlan, index: number, date: string): YearPlan {
  if (!Number.isSafeInteger(index) || index < 0 || !isDateKey(date) || hasRead(plan, index)) return plan;
  return { ...plan, read: joinRanges([...plan.read, [index, index]]),
    days: { ...plan.days, [date]: (plan.days[date] ?? 0) + 1 } };
}

function paceOn(plan: YearPlan, date: string) {
  let pace = plan.paces[0];
  for (const item of plan.paces) if (item.date <= date) pace = item;
  return pace;
}

// 그날의 하루 분량. 통독 기간 밖이면 0입니다.
export function goalOn(plan: YearPlan, date: string, total: number) {
  const end = planEndDate(plan);
  if (date < plan.startDate || date > end) return 0;
  const pace = paceOn(plan, date);
  return Math.ceil(Math.max(0, total - pace.read) / (daysBetween(pace.date, end) + 1));
}

export function planStatus(plan: YearPlan, date: string, total: number) {
  const read = Math.min(total, readCount(plan));
  const todayRead = plan.days[date] ?? 0;
  const before = Math.max(0, read - todayRead);
  const goal = goalOn(plan, date, total);
  const pace = paceOn(plan, date);
  const expected = Math.min(total, pace.read + goal * Math.max(0, daysBetween(pace.date, date)));
  const phase = read >= total ? 'done' as const : date > planEndDate(plan) ? 'ended' as const : 'active' as const;
  return {
    phase, read, todayRead,
    // 끝까지 다 읽기 전에는 100%로 올림하지 않습니다.
    percent: Math.floor(read / total * 1000) / 10,
    dayNumber: Math.max(1, Math.min(planDays, daysBetween(plan.startDate, date) + 1)),
    todayGoal: Math.min(goal, total - before),
    behind: phase === 'active' ? Math.max(0, expected - before) : 0,
  };
}

// 끝나는 날은 그대로 두고, 남은 분량을 오늘부터 남은 날짜로 다시 나눕니다.
export function catchUp(plan: YearPlan, date: string): YearPlan {
  if (date < plan.startDate || date > planEndDate(plan)) return plan;
  const read = Math.max(0, readCount(plan) - (plan.days[date] ?? 0));
  return { ...plan, paces: [...plan.paces.filter(item => item.date < date), { date, read }] };
}

export type DayState = 'full' | 'part' | 'none';
export function dayState(plan: YearPlan, date: string, total: number): DayState {
  const count = plan.days[date] ?? 0;
  if (count <= 0) return 'none';
  if (count >= goalOn(plan, date, total)) return 'full';
  // 마지막 날은 남은 절이 하루 분량보다 적어도 다 읽은 날입니다.
  const lastDay = Object.keys(plan.days).sort().at(-1);
  return readCount(plan) >= total && date === lastDay ? 'full' : 'part';
}

// 시작한 곳부터 차례로 찾아 처음 만나는 안 읽은 절입니다. 끝까지 읽었으면 앞부분으로 돌아옵니다.
export function nextUnread(plan: YearPlan, total: number): number | null {
  const from = (start: number) => {
    let cursor = start;
    for (const [low, high] of plan.read) if (low <= cursor && cursor <= high) cursor = high + 1;
    return cursor;
  };
  const ahead = from(plan.startIndex);
  if (ahead < total) return ahead;
  const wrapped = from(0);
  return wrapped < total ? wrapped : null;
}

// 깨진 값은 버리고 읽을 수 있는 계획만 살립니다.
export function restorePlan(value: unknown, total: number): YearPlan | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const saved = value as Partial<YearPlan>;
  const isIndex = (item: unknown): item is number => typeof item === 'number' && Number.isSafeInteger(item) && item >= 0 && item < total;
  if (!isDateKey(saved.startDate) || typeof saved.startedAt !== 'number' || !Number.isFinite(saved.startedAt)) return null;
  const startDate = saved.startDate;
  const read = Array.isArray(saved.read) ? saved.read.filter((item): item is [number, number] =>
    Array.isArray(item) && item.length === 2 && isIndex(item[0]) && isIndex(item[1]) && item[0] <= item[1]) : [];
  const days: Record<string, number> = {};
  if (saved.days && typeof saved.days === 'object' && !Array.isArray(saved.days)) {
    for (const [key, count] of Object.entries(saved.days)) {
      if (isDateKey(key) && Number.isSafeInteger(count) && count > 0) days[key] = count;
    }
  }
  const paces = (Array.isArray(saved.paces) ? saved.paces : []).filter(item => Boolean(item) && isDateKey(item.date) &&
    item.date > startDate && Number.isSafeInteger(item.read) && item.read >= 0 && item.read <= total)
    .map(item => ({ date: item.date, read: item.read })).sort((a, b) => a.date.localeCompare(b.date));
  return { startedAt: saved.startedAt, startDate, startIndex: isIndex(saved.startIndex) ? saved.startIndex : 0,
    read: joinRanges(read.map(([start, end]) => [start, end])), days, paces: [{ date: startDate, read: 0 }, ...paces] };
}

// 두 기기의 진도를 합칩니다. 계획이 없는 쪽(예전 버전 앱)은 삭제로 보지 않습니다.
export function mergePlans(base: YearPlan | undefined, here: YearPlan | undefined, there: YearPlan | undefined):
  { plan: YearPlan | undefined; conflict: boolean } {
  if (!here || !there) return { plan: here ?? there, conflict: false };
  if (here.startedAt !== there.startedAt) {
    if (base?.startedAt === here.startedAt) return { plan: there, conflict: false };
    return { plan: here, conflict: base?.startedAt !== there.startedAt };
  }
  const before = base?.startedAt === here.startedAt ? base.days : {};
  const days: Record<string, number> = {};
  for (const key of new Set([...Object.keys(here.days), ...Object.keys(there.days)])) {
    const left = here.days[key] ?? 0, right = there.days[key] ?? 0;
    days[key] = Math.max(left, right, left + right - (before[key] ?? 0));
  }
  const paces = new Map<string, number>();
  for (const { date, read } of [...here.paces, ...there.paces]) paces.set(date, Math.max(read, paces.get(date) ?? 0));
  return { conflict: false, plan: { ...here, days, read: joinRanges([...here.read, ...there.read]),
    paces: [...paces].map(([date, read]) => ({ date, read })).sort((a, b) => a.date.localeCompare(b.date)) } };
}
