import { router } from 'expo-router';
import { useMemo } from 'react';

import { bible } from '../data/bible';
import { defaultGoal, isDone, isMark, roundOn, savedYesterday, streakOf } from '../domain/daily-reading';
import { aheadOf, nextStop, targetOf, welcomeBack } from '../domain/praise';
import { useDailyReading } from './DailyReading';
import { quizOf } from './dayQuiz';
import { useReader } from './ReaderState';

// 채운 칸, 지금 칸, 남은 칸을 길로 잇습니다. 한 칸이 하루이고, 길은 스스로 정한 목표 날까지만 보입니다.
// 목표를 이루면 칸을 띄우고 다음 색으로 새 길이 시작됩니다.
export function useDailyPath(date: string) {
  const daily = useDailyReading();
  const { setPosition } = useReader();
  const { on } = daily;
  const state = useMemo(() => on(date), [on, date]);
  const streak = useMemo(() => streakOf(state, date), [state, date]);
  const { trail, at, today } = state, goal = daily.goal ?? defaultGoal;
  const done = isDone(state), now = trail.length, left = goal.days - streak;
  const minutesLeft = Math.max(1, Math.ceil((goal.minutes * 60 - today.seconds) / 60)), started = today.seconds > 0;
  const target = targetOf(streak, goal.days), total = now + target - streak; // 이번 목표를 이루는 날 수와, 그날의 칸까지 센 칸 수
  const open = (index: number) => { setPosition(bible.verses[index].id); router.navigate('/read'); };
  const read = () => open(at);
  const message = !done
    ? `${savedYesterday(state, date) ? `${welcomeBack(streak)}\n` : ''}오늘 ${minutesLeft}분${started ? '만 더 읽으면' : '이면'} ${streak + 1}일${streak > 0 ? ' 연속입니다' : '째를 채웁니다'}`
    : isMark(streak) || streak % goal.days === 0 ? `${streak}일을 채웠습니다. 다음은 ${nextStop(streak, goal.days)}일입니다` : aheadOf(streak, goal.days);
  const round = daily.round, won = state.wins.at(-1) === date;
  // 원할 때 푸는 복습 퀴즈. 오늘 칸을 채웠는데 아직 풀지 않았으면 그 칸 옆에서 알려 줍니다.
  const quizCount = (index: number) => trail[index] ? quizOf(trail[index], state, goal.quiz).length : 0;
  const quizLeft = useMemo(() => done && !trail[trail.length - 1].quiz && quizOf(trail[trail.length - 1], state, goal.quiz).length > 0, [done, trail, state, goal.quiz]);
  const roundAt = (index: number) => index < now ? roundOn(state, trail[index].date) : round; // 지나온 칸은 그때의 색
  return { daily, goal, trail, now, total, target, done, streak, left, read, round, won, quizLeft, quizCount, next: bible.verses[at],
    roundAt,
    starts: (index: number) => index > 0 && index < total && roundAt(index) !== roundAt(index - 1), // 새 색으로 시작하는 첫 칸
    isGoal: (index: number) => index < now ? state.wins.includes(trail[index].date) : index === total - 1, // 목표를 이룬 칸이거나 이룰 칸
    part: done ? 0 : Math.min(1, today.seconds / (goal.minutes * 60)),
    note: done ? '내일' : started ? `${minutesLeft}분 남음` : '시작',
    message,
    label: done ? '더 읽기' : started ? `${minutesLeft}분만 더 읽기` : '오늘 말씀 읽기',
    again: (index: number) => open(trail[index].from) }; // 그날 읽은 첫 절부터 다시 읽습니다.
}
export type DailyPath = ReturnType<typeof useDailyPath>;
