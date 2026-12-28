import { isDone, isDue, nextMark, onDate, streakOf } from './daily-reading.ts';
import type { DailyReading } from './daily-reading.ts';

// 칭찬 화면, 알림, 위젯, 길에서 쓰는 말입니다. 사실과 다른 말을 하지 않도록 기록에서 센 값만 넣습니다.
const cheers = ['정말 잘했어요!', '대단해요!', '최고예요!', '오늘도 해냈어요!', '완벽해요!', '멋져요!', '놀라워요!'];
export const cheerFor = (count: number) => cheers[(Math.max(1, count) - 1) % cheers.length];

// 스스로 정한 목표를 다음에 이루는 날 수. 7일을 목표로 7일을 채우고 그대로 이어 가면 14일입니다.
export const targetOf = (streak: number, goal: number) => (Math.floor(streak / goal) + 1) * goal;
// 다음에 축하할 날 수. 목표와 중간에 축하하는 날 가운데 가까운 쪽입니다.
export const nextStop = (streak: number, goal: number) => Math.min(targetOf(streak, goal), nextMark(streak));
export function aheadOf(streak: number, goal: number) {
  const next = nextStop(streak, goal), left = next - streak;
  return left === 1 ? `내일이면 ${next}일 연속입니다` : `${left}일만 더 읽으면 ${next}일 연속입니다`;
}

const lengths: Record<number, string> = { 7: '일주일을', 14: '두 주를', 21: '세 주를', 30: '한 달을', 60: '두 달을', 100: '백 일을', 365: '일 년을' };
export const markTitle = (streak: number) => streak === 3 ? '작심삼일을 넘었습니다' : `${lengths[streak] ?? `${streak}일을`} 이어 왔습니다`;

export type Nudge = { title: string; body: string };
// 그날 아침과 저녁에 보낼 알림입니다. 저녁 알림은 이어 온 날이 있을 때만 보냅니다.
export function nudgeFor(state: DailyReading, first: number, date: string, evening: boolean): Nudge | null {
  const day = onDate(state, first, date), streak = streakOf(day, date), minutes = day.goal?.minutes ?? 5;
  if (isDone(day)) return null;
  if (evening) return streak === 0 ? null : {
    title: day.chance ? '오늘 칸이 아직 비어 있습니다' : `${streak}일 연속이 오늘 끝납니다`,
    body: isDue(day) ? `복습 퀴즈만 풀면 ${streak + 1}일 연속이 됩니다.` : `자기 전 ${minutes}분이면 ${streak + 1}일 연속이 됩니다.`,
  };
  if (isDue(day)) return { title: '오늘 말씀은 다 읽었습니다', body: '복습 퀴즈만 풀면 오늘 칸이 채워집니다.' };
  if (streak === 0) return state.trail.length > 0 ? { title: '오늘 다시 이어 볼까요?', body: `${minutes}분이면 새 칸이 채워집니다.` }
    : { title: '오늘 말씀', body: `하루 ${minutes}분, 첫 칸을 채워 보세요.` };
  return day.kept.length > state.kept.length ? { title: '어제 하루는 지켜 드렸습니다', body: `오늘 ${minutes}분이면 ${streak + 1}일 연속으로 이어집니다.` }
    : { title: `${streak}일 연속`, body: `오늘 ${minutes}분이면 ${streak + 1}일 연속이 됩니다.` };
}

// 첫 화면 위젯의 한 줄. 앱을 열지 않은 날에도 그날에 맞는 말이 나옵니다.
export function widgetLine(state: DailyReading, first: number, date: string) {
  if (!state.goal) return '';
  const day = onDate(state, first, date), streak = streakOf(day, date);
  if (isDone(day)) return `${streak}일 연속`;
  if (isDue(day)) return '복습 퀴즈만 남았습니다';
  return `${streak}일 연속 · 오늘 ${state.goal.minutes}분`;
}

// 스스로 정한 목표까지 이어 온 날. 목표에 닿은 날에는 가득 찬 채로 두고, 다음 날 새 목표를 보여 줍니다.
export function stretchOf(streak: number, done: boolean, goal: number) {
  const size = targetOf(done ? streak - 1 : streak, goal);
  return { count: streak, size, full: streak === size };
}
