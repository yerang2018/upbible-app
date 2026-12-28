import { dateKeyOf, isDateKey } from './reading-log.ts';

// 하루에 읽을 분량(시간이나 절 수)과 이어 갈 날 수를 스스로 정하고, 그만큼 읽으면 바로 길에 한 칸이 채워지는 기록입니다(2026-12-28, 12-29 예랑님 요청).
// 복습 퀴즈는 원할 때만 풉니다. 채운 칸이면 며칠 뒤에도 그날 읽은 절로 다시 풀 수 있습니다.
// 화면·저장과 떨어진 계산만 둡니다.
export type Goal = {
  by: 'minutes' | 'verses'; minutes: number; verses: number; // 하루 분량을 시간으로 잴지 절 수로 잴지. 고르지 않은 쪽의 값도 남겨 둡니다.
  days: number; quiz: number; // 이어 갈 날 수, 복습 퀴즈 문제 수
};
export type Step = { date: string; from: number; to: number; quiz?: true }; // 채운 칸. 그날 읽은 첫 절과 마지막 절, 퀴즈까지 풀었는지
export type DailyReading = {
  goal: Goal | null; // 아직 정하지 않았으면 null. 처음 가입하면 이것부터 정합니다.
  at: number | null; // 다음에 읽을 절. null이면 마가복음 처음
  rest: number[]; // 읽다가 둔 다른 책에서 다음에 읽을 절. 그 책을 다시 고르면 여기서 이어집니다.
  today: {
    date: string; from: number; to: number | null; seconds: number; // to는 이어서 읽은 마지막 절
    seen: number[]; // 시간을 채울 때까지 읽은 절. 퀴즈는 여기에서만 냅니다.
    asked: boolean; // 칭찬 화면을 열었는지. 연 뒤에는 읽은 시간을 더 세지 않습니다.
    solved: number[]; // 오늘 퀴즈에서 끝낸 문제의 번호. 중간에 나갔다 와도 이어서 풉니다.
    ended: boolean; // 읽던 책을 오늘 끝냈는지. 한 칸에 두 책이 섞이지 않게, 책을 끝낸 날은 분량이 남아도 채운 날로 칩니다.
    away: { from: number; to: number; next: number } | null; // 길에 없는 다른 책을 이어서 읽은 자리
  } | null;
  trail: Step[];
  kept: string[]; // 채우지 못했지만 기회를 써서 이어 준 날
  chance: boolean; // 하루 빠져도 이어 주는 기회가 남았는지
  wins: string[]; // 스스로 정한 목표 일수를 이룬 날. 이룰 때마다 앱의 색이 하나씩 넘어갑니다.
};
export type Today = DailyReading & { at: number; today: NonNullable<DailyReading['today']> };

export const minuteChoices = Array.from({ length: 58 }, (_, index) => index + 3); // 3분부터 60분까지(2026-12-29 예랑님 요청)
export const verseChoices = Array.from({ length: 20 }, (_, index) => (index + 1) * 5); // 5절부터 100절까지
export const dayChoices = [3, 5, 7, 10, 14, 21, 30, 40, 50, 60, 80, 100, 150, 200, 300, 365];
export const quizChoices = Array.from({ length: 10 }, (_, index) => index + 1);
export const quizMinutes = (count: number) => Math.max(1, Math.round(count / 3)); // 한 문제에 20초쯤
export const defaultGoal: Goal = { by: 'minutes', minutes: 5, verses: 30, days: 7, quiz: 3 };
export const amountOf = ({ by, minutes, verses }: Goal) => by === 'verses' ? `${verses}절` : `${minutes}분`;
export const emptyDaily: DailyReading = { goal: null, at: null, rest: [], today: null, trail: [], kept: [], chance: true, wins: [] };

// 듣기 녹음 66권의 길이를 글자 수로 나눈 값입니다. 하루 분량이 어디까지일지 어림할 때만 씁니다.
const secondsPerLetter = 0.2146;
const secondsPerVerse = 9.1; // 성경 전체의 평균
export const minutesFor = (verses: number) => Math.max(1, Math.round(verses * secondsPerVerse / 60));
// 읽을 자리부터 책 끝까지를 하루 분량씩 나눠, 날마다 시작할 절을 돌려줍니다. 시간으로 정했으면 소리 내어 읽는 빠르기로 어림합니다.
export function planOf(verses: readonly { text: string }[], start: number, last: number, goal: Goal) {
  const starts: number[] = [];
  let filled = Infinity;
  for (let index = start; index <= last; index += 1) {
    if (filled >= (goal.by === 'verses' ? goal.verses : goal.minutes * 60)) { starts.push(index); filled = 0; }
    filled += goal.by === 'verses' ? 1 : verses[index].text.replace(/\s/g, '').length * secondsPerLetter;
  }
  return starts;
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
  const next: Today = { ...state, at, today: { date, from: at, to: null, seconds: 0, seen: [], asked: false, solved: [], ended: false, away: null } };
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

// 오늘 분량 가운데 읽은 몫(0~1)과 남은 양. 시간은 초, 절 수는 절입니다.
export function leftOf(state: Today) {
  const { today } = state, goal = goalOf(state), size = goal.by === 'verses' ? goal.verses : goal.minutes * 60;
  const left = isDone(state) ? 0 : Math.max(0, size - (goal.by === 'verses' ? today.seen.length : today.seconds));
  return { left, part: 1 - left / size };
}

// 오늘 분량을 다 읽은 순간 오늘 칸을 채웁니다.
function fillToday(state: Today): Today {
  const { today } = state, goal = goalOf(state);
  if (isDone(state) || (leftOf(state).left > 0 && !today.ended)) return state;
  // 길에 있는 책보다 다른 책을 더 많이 읽은 날은 그 책의 칸이 되고, 길도 그 책으로 넘어갑니다. 읽던 책의 자리는 남겨 둡니다.
  const { away } = today;
  if (away && away.to - away.from >= (today.to === null ? 0 : today.to - today.from + 1)) return fillToday({ ...state, at: away.next,
    rest: [...state.rest, state.at], today: { ...today, from: away.from, to: away.to, away: null } });
  const streak = streakOf(state, today.date) + 1;
  const won = streak % goal.days === 0; // 목표를 바꾸지 않고 계속 이어 가면 그만큼 채울 때마다 다시 이룹니다.
  // 처음부터 다시 세거나 목표 일수를 이루면 기회가 다시 생깁니다.
  return { ...state, trail: [...state.trail, { date: today.date, from: today.from, to: today.to ?? today.from }],
    chance: state.chance || streak === 1 || won, wins: won ? [...state.wins, today.date] : state.wins };
}
export const addSeconds = (state: Today, seconds: number): Today => fillToday({ ...state, today: { ...state.today, seconds: state.today.seconds + seconds } });
// 분량을 바꾸면 오늘 목표도 바로 바뀝니다. 이미 채운 칸은 그대로 두고, 이미 읽은 만큼으로 줄이면 바로 채웁니다.
export const setGoal = (state: Today, goal: Goal): Today => fillToday({ ...state, goal });
export const solve = (state: Today, question: number): Today => state.today.solved.includes(question) ? state
  : { ...state, today: { ...state.today, solved: [...state.today.solved, question] } };
// 그날 퀴즈를 끝까지 풀었다고 칸에 적습니다. 틀린 문제가 있어도 적습니다.
export const finishQuiz = (state: DailyReading, date: string): DailyReading =>
  ({ ...state, trail: state.trail.map(step => step.date === date ? { ...step, quiz: true } : step) });

// 이어 읽던 자리의 다음 절을 읽으면 자리가 옮겨 갑니다. 저장한 말씀을 열어 보는 등 다른 곳을 읽으면 그대로 둡니다.
const reach = 30;
const follows = (last: number, index: number) => index > last && index <= last + reach;
export type Book = { first: number; last: number }; // 책의 첫 절과 마지막 절
const holds = ({ first, last }: Book, index: number) => index >= first && index <= last;
export function readVerse(state: Today, index: number, total: number, book: Book): Today {
  const { today } = state, done = isDone(state), next = (index + 1) % total;
  const seen = done || today.seen.includes(index) ? today.seen : [...today.seen, index];
  if (index < state.at || index >= state.at + reach) {
    if (seen === today.seen) return state;
    // 다른 책을 이어서 읽고 있으면 어디를 읽었는지 적어 둡니다. 길에 있는 책의 앞부분을 다시 읽는 것은 적지 않습니다.
    const { away } = today, along = away && holds(book, away.from) && follows(away.to, index);
    return fillToday({ ...state, today: { ...today, seen, away: holds(book, state.at) ? away : along ? { ...away, to: index, next } : { from: index, to: index, next } } });
  }
  const last = state.trail[state.trail.length - 1];
  const trail = done && holds(book, last.from) && follows(last.to, index) ? [...state.trail.slice(0, -1), { ...last, to: index }] : state.trail;
  const to = today.to === null || follows(today.to, index) ? index : today.to;
  return fillToday({ ...state, at: next, trail, today: { ...today, to, seen, ended: today.ended || (!done && index === book.last) } });
}
// 다른 책을 고르면 오늘 칸도 그 책에서 시작합니다. 읽다가 둔 책이면 멈췄던 다음 절부터, 처음이거나 다 읽은 책이면 첫 절부터입니다.
// 이미 오늘 분량을 채웠으면 채운 만큼은 그대로 둡니다.
export function openBook(state: Today, book: Book): Today {
  if (holds(book, state.at)) return state;
  const at = state.rest.findLast(index => holds(book, index)) ?? book.first;
  return { ...state, at, rest: [...state.rest.filter(index => !holds(book, index)), state.at],
    today: isDone(state) ? state.today : { ...state.today, from: at, to: null } };
}

// 길에는 고른 책의 칸만 모읍니다(2026-12-29 예랑님 요청). 그 책을 이번에 읽기 시작한 뒤로 채운 칸이 trail에서 몇 번째인지 차례로 돌려줍니다.
// 다 읽은 책을 처음부터 다시 읽으면 새 길이 됩니다. at은 그 책에서 다음에 읽을 절이고, 다 읽은 길을 그대로 볼 때는 비워 둡니다.
export function runOf(trail: readonly Step[], book: Book, at = Infinity) {
  const mine = trail.flatMap((step, place) => holds(book, step.from) ? [place] : []);
  let start = mine.length, edge = at;
  while (start > 0) {
    const { from, to } = trail[mine[start - 1]];
    const unread = from === to && from === edge; // 앞부분만 다시 읽어 자리가 옮겨 가지 않은 날
    if (to >= edge && !unread) break;
    edge = from; start -= 1;
  }
  return mine.slice(start);
}

// 지금까지 채운 칸과 오늘 읽은 자리를 겹치지 않게 모은 구간입니다. 책마다 얼마나 읽었는지 셉니다.
export function readSpans({ trail, today }: DailyReading) {
  const spans: Book[] = [];
  const all = [...trail.map(({ from, to }) => ({ first: from, last: to })), ...(today && today.to !== null ? [{ first: today.from, last: today.to }] : [])];
  for (const { first, last } of all.sort((left, right) => left.first - right.first)) {
    const before = spans[spans.length - 1];
    if (before && first <= before.last + 1) before.last = Math.max(before.last, last);
    else spans.push({ first, last });
  }
  return spans;
}
export const countIn = (spans: readonly Book[], { first, last }: Book) =>
  spans.reduce((sum, span) => sum + Math.max(0, Math.min(last, span.last) - Math.max(first, span.first) + 1), 0);

// 읽은 만큼을 '12%'처럼 씁니다. 조금이라도 읽었으면 1%부터, 다 읽어야 100%입니다. 읽지 않았으면 빈 글자입니다.
export const percentOf = (read: number, all: number) => read === 0 ? '' : `${read >= all ? 100 : Math.max(1, Math.min(99, Math.round(read / all * 100)))}%`;

// 지금까지 가장 길게 이어 온 날 수
export function longestOf({ trail, kept }: Pick<DailyReading, 'trail' | 'kept'>) {
  const rest = new Set(kept);
  let best = 0, count = 0, before = '';
  for (const { date } of trail) {
    let day = dayBefore(date, 1);
    while (rest.has(day)) day = dayBefore(day, 1);
    count = day === before ? count + 1 : 1;
    best = Math.max(best, count); before = date;
  }
  return best;
}

export function restoreDaily(value: unknown, total: number): DailyReading {
  const saved = (value && typeof value === 'object' ? value : {}) as Partial<DailyReading>;
  const isPlace = (index: unknown): index is number => Number.isSafeInteger(index) && (index as number) >= 0 && (index as number) < total;
  const { goal, today } = saved;
  // 읽은 절을 따로 적지 않던 때의 기록이면, 오늘 이어 읽은 자리로 대신합니다.
  const earlier = (from: number, at: unknown) => isPlace(at) && at > from ? Array.from({ length: Math.min(at - from, 400) }, (_, index) => from + index) : [];
  const restored: DailyReading = {
    goal: goal && minuteChoices.includes(goal.minutes) && dayChoices.includes(goal.days)
      ? { by: goal.by === 'verses' ? 'verses' : 'minutes', minutes: goal.minutes, verses: verseChoices.includes(goal.verses) ? goal.verses : defaultGoal.verses,
        days: goal.days, quiz: quizChoices.includes(goal.quiz) ? goal.quiz : defaultGoal.quiz } : null,
    at: isPlace(saved.at) ? saved.at : null, rest: Array.isArray(saved.rest) ? saved.rest.filter(isPlace) : [],
    today: today && isDateKey(today.date) && isPlace(today.from) && Number.isFinite(today.seconds) && today.seconds >= 0
      ? { date: today.date, from: today.from, to: isPlace(today.to) ? today.to : earlier(today.from, saved.at).at(-1) ?? null, seconds: today.seconds, asked: today.asked === true,
        seen: Array.isArray(today.seen) ? today.seen.filter(isPlace) : earlier(today.from, saved.at),
        solved: Array.isArray(today.solved) ? today.solved.filter(Number.isSafeInteger) : [], ended: today.ended === true,
        away: today.away && isPlace(today.away.from) && isPlace(today.away.to) && isPlace(today.away.next) ? { from: today.away.from, to: today.away.to, next: today.away.next } : null } : null,
    trail: Array.isArray(saved.trail) ? saved.trail.filter(step => step && isDateKey(step.date) && isPlace(step.from) && isPlace(step.to))
      .map(({ date, from, to, quiz }) => ({ date, from, to, ...(quiz === true ? { quiz } : {}) })) : [],
    kept: Array.isArray(saved.kept) ? saved.kept.filter(isDateKey) : [], chance: saved.chance !== false,
    wins: Array.isArray(saved.wins) ? saved.wins.filter(isDateKey) : [],
  };
  // 퀴즈까지 풀어야 칸이 채워지던 때에 시간만 채워 둔 날도 채운 날로 셉니다.
  return restored.today && restored.at !== null ? fillToday(restored as Today) : restored;
}
