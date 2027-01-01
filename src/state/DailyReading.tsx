import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';

import { bible, bookAt } from '../data/bible';
import { addSeconds, amountOf, emptyDaily, finishQuiz, isDone, leftOf, onDate, openBook, readVerse, restoreDaily, setGoal, solve } from '../domain/daily-reading';
import type { DailyReading, Goal, Today } from '../domain/daily-reading';
import { mergeDaily } from '../domain/daily-merge';
import { dateKeyOf } from '../domain/reading-log';
import { refreshReminder } from './DailyReminder';
import { useReader } from './ReaderState';

// 계정 기록 아래에 두어, 계정을 지우면 이 기록도 함께 지워집니다. 서버에는 내 계정에서 기록 동기화를 누를 때만 보냅니다.
const keyFor = (id: string | null) => id ? `@malsseum-feed/reader/v1/account/${id}/daily` : '@malsseum-feed/daily/v1';
export const firstVerse = bible.verses.findIndex(verse => verse.bookName === '마가복음');
const now = () => dateKeyOf(new Date());

const total = bible.verses.length;

type Value = {
  ready: boolean; goal: Goal | null;
  round: number; // 지금까지 이룬 목표 수. 앱의 색을 정합니다.
  on: (date: string) => Today;
  record: (id: string) => boolean; // 이 절로 오늘 분량을 막 채운 순간에만 true
  addTime: (seconds: number) => boolean; // 오늘 목표 시간을 막 채운 순간에만 true
  left: () => { left: number; part: number }; // 오늘 분량까지 남은 초나 절 수와, 읽은 몫
  ask: () => boolean; // 시간을 채운 뒤 칭찬 화면을 저절로 열 때 한 번만 true
  // 지난 날의 퀴즈도 풀 수 있도록 날짜를 받습니다.
  solve: (date: string, question: number) => void;
  finish: (date: string) => void;
  chooseBook: (index: number) => number | null; // 그 책의 아무 절이나 받아 길을 그 책으로 바꾸고, 그 책에서 다음에 읽을 절을 돌려줍니다.
  chooseGoal: (goal: Goal) => void;
};
const Context = createContext<Value | null>(null);

export function DailyReadingProvider({ children }: PropsWithChildren) {
  const { userId, ready: readerReady, connectDaily } = useReader();
  const [loaded, setLoaded] = useState<{ key: string; state: DailyReading } | null>(null);
  const latest = useRef<{ key: string; state: DailyReading } | null>(null);
  const queue = useRef(Promise.resolve());
  const key = keyFor(userId);

  useEffect(() => {
    if (!readerReady) return;
    let active = true;
    latest.current = null;
    queue.current.then(() => AsyncStorage.getItem(key)).catch(() => null).then(value => {
      let parsed: unknown = null;
      try { parsed = value ? JSON.parse(value) : null; } catch { parsed = null; }
      if (!active) return;
      latest.current = { key, state: restoreDaily(parsed, total) };
      setLoaded(latest.current);
    });
    return () => { active = false; };
  }, [key, readerReady]);

  const save = useCallback((state: DailyReading) => {
    const before = latest.current;
    if (!before || before.state === state) return;
    const next = { key: before.key, state };
    latest.current = next;
    setLoaded(next);
    queue.current = queue.current.then(() => AsyncStorage.setItem(next.key, JSON.stringify(state))).catch(() => {});
  }, []);

  useEffect(() => {
    connectDaily({ join: (id, remote) => {
      const mine = latest.current;
      if (!mine || mine.key !== keyFor(id)) return null;
      save(mergeDaily(mine.state, remote ? restoreDaily(remote, total) : null));
      return latest.current!.state;
    } });
    return () => connectDaily(null);
  }, [connectDaily, save]);

  const ready = readerReady && loaded?.key === key;
  const state = ready ? loaded.state : null;
  // 칸을 채우거나 하루 분량을 바꾸면 알림을 다시 맞춥니다. 채운 날에는 오늘 알림이 울리지 않습니다.
  const lastDay = state?.trail.at(-1)?.date ?? null;
  const amount = state?.goal ? amountOf(state.goal) : null;
  useEffect(() => { if (ready && latest.current) void refreshReminder(latest.current.state, firstVerse); }, [ready, lastDay, amount]);

  // 읽기 화면의 넘김과 듣기가 끊기지 않도록, 기록이 바뀌어도 같은 함수를 씁니다.
  const actions = useMemo<Omit<Value, 'ready' | 'goal' | 'round' | 'on'>>(() => {
    const open = (date = now()) => latest.current && onDate(latest.current.state, firstVerse, date);
    return {
      record: id => {
        const from = open();
        if (!from || !bible.find(id)) return false;
        const index = bible.positionOf(id), next = readVerse(from, index, total, bookAt(index));
        save(next);
        return isDone(next) && !isDone(from);
      },
      addTime: seconds => {
        const from = open();
        if (!from || (isDone(from) && from.today.asked)) return false;
        // 목표를 채운 뒤에도 칭찬 화면이 열릴 때까지 읽은 시간을 마저 셉니다. 거기서 몇 분 몇 초를 읽었는지 보여 줍니다.
        const next = addSeconds(from, seconds);
        save(next);
        return isDone(next) && !isDone(from);
      },
      left: () => { const from = open(); return from ? leftOf(from) : { left: 0, part: 1 }; },
      ask: () => {
        const from = open();
        if (!from || !isDone(from) || from.today.asked) return false;
        save({ ...from, today: { ...from.today, asked: true } });
        return true;
      },
      // 지난 날의 퀴즈는 처음부터 다시 푸는 것이라 어디까지 풀었는지 적지 않습니다.
      solve: (date, question) => { const from = latest.current?.state; if (from?.today?.date === date) save(solve(from as Today, question)); },
      finish: date => { const from = latest.current?.state; if (from) save(finishQuiz(from, date)); },
      chooseBook: index => {
        const from = open();
        if (!from) return null;
        const next = openBook(from, bookAt(index));
        save(next);
        return next.at;
      },
      chooseGoal: goal => { const from = open(); if (from) save(setGoal(from, goal)); },
    };
  }, [save]);
  const value = useMemo<Value>(() => ({ ...actions, ready: Boolean(state), goal: state?.goal ?? null, round: state?.wins.length ?? 0,
    on: date => onDate(state ?? emptyDaily, firstVerse, date),
  }), [state, actions]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useDailyReading() {
  const value = useContext(Context);
  if (!value) throw new Error('하루 읽기 기록을 불러올 수 없습니다.');
  return value;
}
