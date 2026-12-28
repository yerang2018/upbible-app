import { dateKeyOf, isDateKey } from './reading-log.ts';

// 하루에 읽을 시간과 이어 갈 날 수를 스스로 정하고, 그 시간을 읽으면 바로 길에 한 칸이 채워지는 기록입니다(2026-12-28, 12-29 예랑님 요청).
// 복습 퀴즈는 원할 때만 풉니다. 채운 칸이면 며칠 뒤에도 그날 읽은 절로 다시 풀 수 있습니다.
// 화면·저장과 떨어진 계산만 둡니다.
export type Goal = { minutes: number; days: number; quiz: number }; // 하루에 읽을 시간, 이어 갈 날 수, 복습 퀴즈 문제 수
export type Step = { date: string; from: number; to: number; quiz?: true }; // 채운 칸. 그날 읽은 첫 절과 마지막 절, 퀴즈까지 풀었는지
export type DailyReading = {
  goal: Goal | null; // 아직 정하지 않았으면 null. 처음 가입하면 이것부터 정합니다.
  at: number | null; // 다음에 읽을 절. null이면 마가복음 처음
  today: {
    date: string; from: number; to: number | null; seconds: number; // to는 이어서 읽은 마지막 절
    seen: number[]; // 시간을 채울 때까지 읽은 절. 퀴즈는 여기에서만 냅니다.
    asked: boolean; // 칭찬 화면을 열었는지. 연 뒤에는 읽은 시간을 더 세지 않습니다.
    solved: number[]; // 오늘 퀴즈에서 끝낸 문제의 번호. 중간에 나갔다 와도 이어서 풉니다.
  } | null;
  trail: Step[];
  kept: string[]; // 채우지 못했지만 기회를 써서 이어 준 날
  chance: boolean; // 하루 빠져도 이어 주는 기회가 남았는지
  wins: string[]; // 스스로 정한 목표 일수를 이룬 날. 이룰 때마다 앱의 색이 하나씩 넘어갑니다.
};
export type Today = DailyReading & { at: number; today: NonNullable<DailyReading['today']> };

export const minuteChoices = Array.from({ length: 58 }, (_, index) => index + 3); // 3분부터 60분까지(2026-12-29 예랑님 요청)
export const dayChoices = [3, 5, 7, 10, 14, 21, 30, 40, 50, 60, 80, 100, 150, 200, 300, 365];
export const quizChoices = Array.from({ length: 10 }, (_, index) => index + 1);
export const quizMinutes = (count: number) => Math.max(1, Math.round(count / 3)); // 한 문제에 20초쯤
export const defaultGoal: Goal = { minutes: 5, days: 7, quiz: 3 };
export const emptyDaily: DailyReading = { goal: null, at: null, today: null, trail: [], kept: [], chance: true, wins: [] };

// 듣기 녹음 66권의 길이를 글자 수로 나눈 값입니다. 책 한 권을 며칠에 읽을지 어림할 때만 씁니다.
const secondsPerLetter = 0.2146;
export function daysToRead(verses: readonly { text: string }[], minutes: number) {
  const letters = verses.reduce((sum, verse) => sum + verse.text.replace(/\s/g, '').length, 0);
  return Math.max(1, Math.round(letters * secondsPerLetter / (minutes * 60)));
}

const dayBefore = (date: string, back: number) => {
  const [year, month, day] = date.split('-').map(Number);
  return dateKeyOf(new Date(year, month - 1, day - back));
};
const goalOf = (state: DailyReading) => state.goal ?? defaultGoal;
export const isDone = ({ trail, today }: Today) => trail[trail.length - 1]?.date === today.date;

// 날이 바뀌면 시간을 0부터 다시 재고, 말씀은 어제 멈춘 다음 절부터 이어집니다. 밀린 시간은 쌓이지 않습니다.
// 딱 하루만 빠졌고 기회가 남아 있으면 그 하루를 이어 줍니다.
export function onDate(state: DailyReading, first: number, date: string): Today {
  if (state.today?.date === date && state.at !== null) return state as Today;
  const at = state.at ?? first;
  const next: Today = { ...state, at, today: { date, from: at, to: null, seconds: 0, seen: [], asked: false, solved: [] } };
  const missed = dayBefore(date, 1), before = dayBefore(date, 2);
  const has = (day: string) => state.kept.includes(day) || state.trail.some(step => step.date === day);
  return state.chance && !has(date) && !has(missed) && has(before) ? { ...next, kept: [...state.kept, missed], chance: false } : next;
}

// 어제 빠졌지만 기회로 이어 준 날인지
export const savedYesterday = ({ kept }: Pick<DailyReading, 'kept'>, date: string) => kept.includes(dayBefore(date, 1));

// 목표 시간을 이어서 채운 날 수입니다. 기회로 이어 준 날은 끊지 않고, 세지도 않습니다.
export function streakOf({ trail, kept }: Pick<DailyReading, 'trail' | 'kept'>, date: string) {
  const read = new Set(trail.map(step => step.date)), rest = new Set(kept);
  let count = 0;
  for (let back = read.has(date) ? 0 : 1; ; back += 1) {
    const day = dayBefore(date, back);
    if (read.has(day)) count += 1;
    else if (!rest.has(day)) return count;
  }
}

// 그날의 색이 몇 번째인지. 목표를 이룬 날까지는 그대로이고 다음 칸부터 넘어갑니다.
export const roundOn = ({ wins }: Pick<DailyReading, 'wins'>, date: string) => wins.filter(day => day < date).length;

// 스스로 정한 목표로 가는 사이에 축하하는 날입니다. 처음에는 금방 닿고 뒤로 갈수록 멀어집니다. 일 년을 넘으면 50일마다 하나씩 둡니다.
// 길의 월계관은 스스로 정한 목표 날에만 두릅니다(2026-12-29 예랑님 요청).
const marks = [3, 7, 14, 21, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 365];
export const nextMark = (count: number) => marks.find(mark => mark > count) ?? (Math.floor(count / 50) + 1) * 50;
export const isMark = (count: number) => count > 0 && nextMark(count - 1) === count;

// 목표 시간을 다 읽은 순간 오늘 칸을 채웁니다.
function fillToday(state: Today): Today {
  const { today } = state, goal = goalOf(state);
  if (isDone(state) || today.seconds < goal.minutes * 60) return state;
  const streak = streakOf(state, today.date) + 1;
  const won = streak % goal.days === 0; // 목표를 바꾸지 않고 계속 이어 가면 그만큼 채울 때마다 다시 이룹니다.
  // 처음부터 다시 세거나 목표 일수를 이루면 기회가 다시 생깁니다.
  return { ...state, trail: [...state.trail, { date: today.date, from: today.from, to: today.to ?? today.from }],
    chance: state.chance || streak === 1 || won, wins: won ? [...state.wins, today.date] : state.wins };
}
export const addSeconds = (state: Today, seconds: number): Today => fillToday({ ...state, today: { ...state.today, seconds: state.today.seconds + seconds } });
// 시간을 바꾸면 오늘 목표도 바로 바뀝니다. 이미 채운 칸은 그대로 두고, 이미 읽은 만큼으로 줄이면 바로 채웁니다.
export const setGoal = (state: Today, goal: Goal): Today => fillToday({ ...state, goal });
export const solve = (state: Today, question: number): Today => state.today.solved.includes(question) ? state
  : { ...state, today: { ...state.today, solved: [...state.today.solved, question] } };
// 그날 퀴즈를 끝까지 풀었다고 칸에 적습니다. 틀린 문제가 있어도 적습니다.
export const finishQuiz = (state: DailyReading, date: string): DailyReading =>
  ({ ...state, trail: state.trail.map(step => step.date === date ? { ...step, quiz: true } : step) });

// 이어 읽던 자리의 다음 절을 읽으면 자리가 옮겨 갑니다. 저장한 말씀을 열어 보는 등 다른 곳을 읽으면 그대로 둡니다.
const reach = 30;
const follows = (last: number, index: number) => index > last && index <= last + reach;
export function readVerse(state: Today, index: number, total: number): Today {
  const { today } = state, done = isDone(state);
  const seen = done || today.seen.includes(index) ? today.seen : [...today.seen, index];
  if (index < state.at || index >= state.at + reach) return seen === today.seen ? state : { ...state, today: { ...today, seen } };
  const last = state.trail[state.trail.length - 1];
  const trail = done && follows(last.to, index) ? [...state.trail.slice(0, -1), { ...last, to: index }] : state.trail;
  const to = today.to === null || follows(today.to, index) ? index : today.to;
  return { ...state, at: (index + 1) % total, trail, today: { ...today, to, seen } };
}
// 다른 책을 고르면 오늘 칸도 그 책에서 시작합니다. 이미 시간을 채웠으면 채운 만큼은 그대로 둡니다.
export const startAt = (state: Today, index: number): Today =>
  ({ ...state, at: index, today: isDone(state) ? state.today : { ...state.today, from: index, to: null } });

export function restoreDaily(value: unknown, total: number): DailyReading {
  const saved = (value && typeof value === 'object' ? value : {}) as Partial<DailyReading>;
  const isPlace = (index: unknown): index is number => Number.isSafeInteger(index) && (index as number) >= 0 && (index as number) < total;
  const { goal, today } = saved;
  // 읽은 절을 따로 적지 않던 때의 기록이면, 오늘 이어 읽은 자리로 대신합니다.
  const earlier = (from: number, at: unknown) => isPlace(at) && at > from ? Array.from({ length: Math.min(at - from, 400) }, (_, index) => from + index) : [];
  const restored: DailyReading = {
    goal: goal && minuteChoices.includes(goal.minutes) && dayChoices.includes(goal.days)
      ? { minutes: goal.minutes, days: goal.days, quiz: quizChoices.includes(goal.quiz) ? goal.quiz : defaultGoal.quiz } : null,
    at: isPlace(saved.at) ? saved.at : null,
    today: today && isDateKey(today.date) && isPlace(today.from) && Number.isFinite(today.seconds) && today.seconds >= 0
      ? { date: today.date, from: today.from, to: isPlace(today.to) ? today.to : earlier(today.from, saved.at).at(-1) ?? null, seconds: today.seconds, asked: today.asked === true,
        seen: Array.isArray(today.seen) ? today.seen.filter(isPlace) : earlier(today.from, saved.at),
        solved: Array.isArray(today.solved) ? today.solved.filter(Number.isSafeInteger) : [] } : null,
    trail: Array.isArray(saved.trail) ? saved.trail.filter(step => step && isDateKey(step.date) && isPlace(step.from) && isPlace(step.to))
      .map(({ date, from, to, quiz }) => ({ date, from, to, ...(quiz === true ? { quiz } : {}) })) : [],
    kept: Array.isArray(saved.kept) ? saved.kept.filter(isDateKey) : [], chance: saved.chance !== false,
    wins: Array.isArray(saved.wins) ? saved.wins.filter(isDateKey) : [],
  };
  // 퀴즈까지 풀어야 칸이 채워지던 때에 시간만 채워 둔 날도 채운 날로 셉니다.
  return restored.today && restored.at !== null ? fillToday(restored as Today) : restored;
}
