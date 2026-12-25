import { addDays } from './year-plan.ts';

// 위젯에 보여 줄 하루 한 절을 날짜로 정합니다. 같은 날에는 언제 열어도 같은 말씀입니다.
export function dailyVerseId(ids: readonly string[], date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const number = Math.round(Date.UTC(year, month - 1, day) / 86400000);
  return ids[number % ids.length];
}
// 앱을 며칠 열지 않아도 위젯이 날마다 바뀌도록 앞으로의 날짜를 미리 만듭니다.
export const upcomingDates = (from: string, count: number) => Array.from({ length: count }, (_, index) => addDays(from, index));
