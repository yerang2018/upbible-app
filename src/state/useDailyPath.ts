import { router } from 'expo-router';
import { useMemo } from 'react';

import { bible } from '../data/bible';
import { defaultGoal, isDone, streakOf } from '../domain/daily-reading';
import { useDailyReading } from './DailyReading';
import { useReader } from './ReaderState';

const beyond = 5; // 목표를 이룬 뒤 다음 목표를 정하기 전까지 보여 줄 칸

// 채운 칸, 지금 칸, 목표까지 남은 칸을 하나의 길로 잇습니다. 한 칸이 하루이고, 길 끝이 목표 일수입니다.
export function useDailyPath(date: string) {
  const daily = useDailyReading();
  const { setPosition } = useReader();
  const { on } = daily;
  const state = useMemo(() => on(date), [on, date]);
  const streak = useMemo(() => streakOf(state, date), [state, date]);
  const { trail, at, today } = state, goal = daily.goal ?? defaultGoal;
  const done = isDone(state), now = trail.length, left = goal.days - streak;
  const total = now + (left > 0 ? left : beyond);
  const open = (index: number) => { setPosition(bible.verses[index].id); router.navigate('/read'); };
  const read = () => open(at);
  return { daily, goal, trail, now, total, done, streak, left, read, next: bible.verses[at],
    part: done ? 0 : Math.min(1, today.seconds / (goal.minutes * 60)),
    note: done ? '내일' : `오늘 ${goal.minutes}분`,
    label: done ? '더 읽기' : today.seconds > 0 ? '이어서 읽기' : '오늘 말씀 읽기',
    onStep: (index: number) => { if (index >= now) read(); else open(trail[index].from); } };
}
export type DailyPath = ReturnType<typeof useDailyPath>;
