import { router } from 'expo-router';
import { useMemo } from 'react';

import { bible, bookAt } from '../data/bible';
import type { BookSpan } from '../data/bible';
import { amountOf, countIn, defaultGoal, isDone, isMark, leftOf, planOf, readSpans, roundOn, runOf, savedYesterday, streakOf } from '../domain/daily-reading';
import type { Step } from '../domain/daily-reading';
import { aheadOf, nextStop, targetOf, welcomeBack } from '../domain/praise';
import { useDailyReading } from './DailyReading';
import { quizOf } from './dayQuiz';
import { useReader } from './ReaderState';

// 길의 한 칸입니다. step이 있으면 채운 칸이고, 없으면 from부터 to까지 읽을 칸입니다.
export type Tile = {
  step: Step | null; from: number; to: number;
  round: number; // 몇 번째 색인지. 채운 칸은 채웠던 때의 색입니다.
  starts: boolean; // 새 색으로 시작하는 첫 칸. 위를 띄웁니다.
  goal: boolean; // 스스로 정한 목표를 이룬 칸이거나 이룰 칸
};

// 고른 책 한 권의 길입니다(2026-12-29 예랑님 요청). 1일차가 그 책의 첫 절이고, 마지막 칸에서 책을 다 읽습니다.
// 다른 책을 고르면 그 책의 길이 따로 열리고, 읽던 책은 멈춘 자리에 남습니다.
export function useDailyPath(date: string) {
  const daily = useDailyReading();
  const { setPosition } = useReader();
  const { on, round } = daily;
  const state = useMemo(() => on(date), [on, date]);
  const streak = useMemo(() => streakOf(state, date), [state, date]);
  const { trail, at, today, wins } = state, goal = daily.goal ?? defaultGoal;
  const done = isDone(state), left = goal.days - streak, target = targetOf(streak, goal.days);
  const last = trail.length > 0 ? trail[trail.length - 1] : null;
  // 책을 끝낸 날에는 다 채운 길을 하루 동안 그대로 보여 주고, 다음 날 다음 책으로 넘어갑니다.
  const ended = done && last !== null && last.to === bookAt(last.from).last && at === (last.to + 1) % bible.verses.length;
  const book: BookSpan = ended ? bookAt(last.from) : bookAt(at);
  const run = useMemo(() => runOf(trail, book, ended ? undefined : at), [trail, book, ended, at]);
  // 오늘 읽는 중이면 오늘 시작한 절부터 나눕니다. 읽는 동안 남은 칸 수가 바뀌지 않습니다.
  const start = !done && today.to !== null && today.from >= book.first && today.from <= at ? today.from : at;
  const tiles = useMemo(() => {
    const list: Tile[] = [];
    const add = (tile: Omit<Tile, 'starts'>) => list.push({ ...tile, starts: list.length > 0 && list[list.length - 1].round !== tile.round });
    for (const index of run) add({ step: trail[index], from: trail[index].from, to: trail[index].to, round: roundOn({ wins }, trail[index].date), goal: wins.includes(trail[index].date) });
    if (ended) return list;
    const { by, minutes, verses, days, quiz } = goal, plan = planOf(bible.verses, start, book.last, { by, minutes, verses, days, quiz });
    plan.forEach((from, ahead) => add({ step: null, from, to: (plan[ahead + 1] ?? book.last + 1) - 1,
      round: round + Math.floor((streak + ahead) / days) - Math.floor(streak / days), goal: streak + ahead + 1 === target }));
    return list;
  }, [run, trail, wins, ended, goal, start, book, round, streak, target]);
  const now = run.length, amount = amountOf(goal), rest = leftOf(state), started = rest.part > 0;
  const remains = goal.by === 'verses' ? `${rest.left}절` : `${Math.max(1, Math.ceil(rest.left / 60))}분`;
  const open = (index: number) => { setPosition(bible.verses[index].id); router.navigate('/read'); };
  const message = !done
    ? `${savedYesterday(state, date) ? `${welcomeBack(streak)}\n` : ''}오늘 ${started ? `${remains}만 더 읽으면` : `${amount}이면`} ${streak + 1}일${streak > 0 ? ' 연속입니다' : '째를 채웁니다'}`
    : isMark(streak) || streak % goal.days === 0 ? `${streak}일을 채웠습니다. 다음은 ${nextStop(streak, goal.days)}일입니다` : aheadOf(streak, goal.days);
  const won = wins.at(-1) === date;
  // 오늘 이 책의 마지막 절까지 읽어 첫 절부터 빠짐없이 읽은 날. 중간부터 읽기 시작한 책은 완독이라고 하지 않습니다.
  const finished = ended && countIn(readSpans(state), book) === book.last - book.first + 1;
  // 원할 때 푸는 복습 퀴즈. 오늘 칸을 채웠는데 아직 풀지 않았으면 그 칸 옆에서 알려 줍니다.
  const quizCount = (step: Step) => quizOf(step, state, goal.quiz).length;
  const quizLeft = useMemo(() => done && last !== null && !last.quiz && quizOf(last, state, goal.quiz).length > 0, [done, last, state, goal.quiz]);
  return { daily, state, goal, trail, last, book, ended, finished, tiles, now, target, done, streak, left, round, won, quizLeft, quizCount,
    lastRound: last ? roundOn(state, last.date) : round, // 가장 최근에 채운 칸의 색
    next: bible.verses[at], part: done ? 0 : rest.part,
    note: done ? '내일' : started ? `${remains} 남음` : '시작',
    message,
    label: ended ? `${bookAt(at).name} 시작하기` : done ? '더 읽기' : started ? `${remains}만 더 읽기` : '오늘 말씀 읽기',
    // 책을 고르면 읽기 탭도 그 책에서 다음에 읽을 절로 옮깁니다.
    chooseBook: (index: number) => { const place = daily.chooseBook(index); if (place !== null) setPosition(bible.verses[place].id); },
    read: () => open(at),
    again: (step: Step) => open(step.from) }; // 그날 읽은 첫 절부터 다시 읽습니다.
}
export type DailyPath = ReturnType<typeof useDailyPath>;
