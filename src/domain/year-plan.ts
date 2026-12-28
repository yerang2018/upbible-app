import { dateKeyOf, isDateKey } from './reading-log.ts';

// 1년 통독은 2026-12-29에 화면에서 뺐습니다(예랑님 요청). 이미 저장된 기록을 잃지 않도록 되살리고 합치는 계산만 남깁니다.
// 읽은 절은 성경 전체 순서의 번호 구간으로 저장해 3만 절을 다 읽어도 기록이 작습니다.
export type YearPlan = {
  startedAt: number; // 계획을 구분하는 값. 같은 날 다시 시작해도 예전 기록과 섞이지 않습니다.
  startDate: string; // 'YYYY-MM-DD', 이날이 1일째
  startIndex: number; // 읽기 시작한 절 번호
  read: [number, number][]; // 읽은 절 번호 구간(양 끝 포함, 오름차순)
  days: Record<string, number>; // 날짜 → 그날 새로 읽은 절 수
  paces: { date: string; read: number }[]; // 하루 분량을 정한 날과 그 전까지 읽은 절 수
};

function toDay(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / 86400000);
}
export const daysBetween = (from: string, to: string) => toDay(to) - toDay(from);
export function addDays(key: string, amount: number) {
  const [year, month, day] = key.split('-').map(Number);
  return dateKeyOf(new Date(year, month - 1, day + amount));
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
