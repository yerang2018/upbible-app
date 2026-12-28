import { router } from 'expo-router';
import { useMemo } from 'react';

import { bible } from '../data/bible';
import { defaultGoal, isDone, isDue, nextMark, roundOn, savedYesterday, streakOf } from '../domain/daily-reading';
import { aheadOf, stretchOf, targetOf } from '../domain/praise';
import { useDailyReading } from './DailyReading';
import { useReader } from './ReaderState';

// 채운 칸, 지금 칸, 남은 칸을 하나의 길로 잇습니다. 한 칸이 하루이고, 길은 목표 일수와 다음 중간 목표 가운데 먼 곳까지 이어집니다.
export function useDailyPath(date: string) {
  const daily = useDailyReading();
  const { setPosition } = useReader();
  const { on } = daily;
  const state = useMemo(() => on(date), [on, date]);
  const streak = useMemo(() => streakOf(state, date), [state, date]);
  const { trail, at, today } = state, goal = daily.goal ?? defaultGoal;
  const done = isDone(state), due = isDue(state), now = trail.length, left = goal.days - streak;
  const minutesLeft = Math.max(1, Math.ceil((goal.minutes * 60 - today.seconds) / 60)), started = today.seconds > 0;
  const end = left > 0 ? now + left : 0; // 목표 일수에 닿는 칸. 이미 이루었으면 0
  const total = Math.max(end, nextMark(now));
  const open = (index: number) => { setPosition(bible.verses[index].id); router.navigate('/read'); };
  const read = () => { if (due) router.push('/quiz'); else open(at); };
  const message = due ? `복습 퀴즈만 풀면 ${streak + 1}일${streak > 0 ? ' 연속입니다' : '째를 채웁니다'}` : !done
    ? `${savedYesterday(state, date) ? '어제 하루는 지켜 드렸습니다\n' : ''}오늘 ${minutesLeft}분${started ? '만 더 읽으면' : '이면'} ${streak + 1}일${streak > 0 ? ' 연속입니다' : '째를 채웁니다'}`
    : stretchOf(streak, done, goal.days).full ? `${streak}일을 채웠습니다. 다음은 ${targetOf(streak, goal.days)}일입니다` : aheadOf(streak, goal.days);
  const round = daily.round, won = state.wins.at(-1) === date;
  return { daily, goal, trail, now, total, end, done, due, streak, left, read, round, won, next: bible.verses[at],
    roundAt: (index: number) => index < now ? roundOn(state, trail[index].date) : round, // 지나온 칸은 그때의 색
    part: done ? 0 : Math.min(1, today.seconds / (goal.minutes * 60)),
    note: done ? '내일' : due ? '퀴즈' : started ? `${minutesLeft}분 남음` : '시작',
    message,
    label: done ? '더 읽기' : due ? '복습 퀴즈 풀기' : started ? `${minutesLeft}분만 더 읽기` : '오늘 말씀 읽기',
    onStep: (index: number) => { if (index >= now) read(); else open(trail[index].from); } };
}
export type DailyPath = ReturnType<typeof useDailyPath>;
