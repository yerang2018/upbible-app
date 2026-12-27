import { dateKeyOf, isDateKey } from './reading-log.ts';

// 하루 3분씩 책 한 권을 읽는 기록입니다(2026-12-27 예랑님 요청). 화면·저장과 떨어진 계산만 둡니다.
export type Portion = { date: string; from: number; to: number; reached: number; done: boolean };
export type DailyReading = { portion: Portion | null; days: string[] }; // days: '읽기'에서 한 절이라도 읽은 날
type Text = { bookId: string; text: string };

export const dailyMinutes = 3;
// 듣기 녹음 66권의 길이를 글자 수로 나눈 값입니다. 절 사이에 쉬는 시간도 들어 있습니다.
const secondsPerLetter = 0.2146;
const shortTail = 60; // 책 끝이 1분도 안 남으면 그날 함께 읽습니다.
export const secondsOf = (text: string) => text.replace(/\s/g, '').length * secondsPerLetter;

export function bookRange(verses: readonly Text[], index: number): [number, number] {
  const { bookId } = verses[index];
  let start = index, end = index;
  while (verses[start - 1]?.bookId === bookId) start -= 1;
  while (verses[end + 1]?.bookId === bookId) end += 1;
  return [start, end];
}

export function portionFrom(verses: readonly Text[], index: number, date: string): Portion {
  const from = index < verses.length ? index : 0;
  const end = bookRange(verses, from)[1];
  let to = from, seconds = secondsOf(verses[from].text);
  while (to < end && seconds < dailyMinutes * 60) seconds += secondsOf(verses[++to].text);
  let tail = 0;
  for (let next = to + 1; next <= end && tail < shortTail; next += 1) tail += secondsOf(verses[next].text);
  if (tail < shortTail) to = end;
  return { date, from, to, reached: from - 1, done: false };
}

// 날이 바뀌면 어제 멈춘 다음 절부터 새 3분을 정합니다. 밀린 분량은 쌓이지 않습니다.
export function portionOn(state: DailyReading, verses: readonly Text[], first: number, date: string): Portion {
  const { portion } = state;
  if (portion?.date === date) return portion;
  return portionFrom(verses, portion ? portion.reached + 1 : first, date);
}
export const isFinished = (portion: Portion) => portion.done || portion.reached >= portion.to;

export function readVerse(state: DailyReading, portion: Portion, index: number): DailyReading {
  const inside = index >= portion.from && index <= portion.to;
  const next = inside && index > portion.reached ? { ...portion, reached: index } : portion;
  const days = state.days.includes(portion.date) ? state.days : [...state.days, portion.date];
  return next === state.portion && days === state.days ? state : { portion: next, days };
}

// 마지막 절을 읽고 다음으로 넘긴 순간이 오늘의 끝입니다. 마지막 절을 읽는 도중에 끊지 않기 위해서입니다.
export function passesEnd(portion: Portion, index: number) {
  return !portion.done && portion.reached >= portion.from && index === portion.to + 1;
}

export function streakOf(days: readonly string[], date: string) {
  const read = new Set(days);
  const [year, month, day] = date.split('-').map(Number);
  const key = (back: number) => dateKeyOf(new Date(year, month - 1, day - back));
  let back = read.has(date) ? 0 : 1, count = 0;
  while (read.has(key(back))) { count += 1; back += 1; }
  return count;
}

export function restoreDaily(value: unknown, total: number): DailyReading {
  const saved = (value && typeof value === 'object' ? value : {}) as Partial<DailyReading>;
  const days = Array.isArray(saved.days) ? [...new Set(saved.days.filter(isDateKey))] : [];
  const p = saved.portion;
  const valid = p && isDateKey(p.date) && [p.from, p.to, p.reached].every(Number.isSafeInteger)
    && p.from >= 0 && p.from <= p.to && p.to < total && p.reached >= p.from - 1 && p.reached <= p.to;
  return { days, portion: valid ? { date: p.date, from: p.from, to: p.to, reached: p.reached, done: p.done === true } : null };
}
