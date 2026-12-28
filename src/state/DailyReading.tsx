import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';

import { bible } from '../data/bible';
import { addSeconds, defaultGoal, emptyDaily, fillToday, isDone, isDue, onDate, readVerse, restoreDaily, setGoal, solve, startAt } from '../domain/daily-reading';
import type { DailyReading, Goal, Today } from '../domain/daily-reading';
import { dateKeyOf } from '../domain/reading-log';
import { refreshReminder } from './DailyReminder';
import { useReader } from './ReaderState';

// 계정 기록 아래에 두어, 계정을 지우면 이 기록도 함께 지워집니다. 서버에는 보내지 않습니다.
const keyFor = (id: string | null) => id ? `@malsseum-feed/reader/v1/account/${id}/daily` : '@malsseum-feed/daily/v1';
export const firstVerse = bible.verses.findIndex(verse => verse.bookName === '마가복음');
const now = () => dateKeyOf(new Date());

const total = bible.verses.length;

type Value = {
  ready: boolean; goal: Goal | null;
  round: number; // 지금까지 이룬 목표 수. 앱의 색을 정합니다.
  on: (date: string) => Today;
  record: (id: string) => void;
  addTime: (seconds: number) => boolean; // 오늘 목표 시간을 막 채운 순간에만 true
  left: () => number; // 오늘 목표까지 남은 초
  ask: () => boolean; // 시간을 채운 뒤 복습 퀴즈를 저절로 열 때 한 번만 true
  // 퀴즈를 풀다가 자정을 넘겨도 시작한 날의 칸이 채워지도록 날짜를 받습니다.
  solve: (date: string, question: number) => void;
  finish: (date: string) => void;
  chooseBook: (index: number) => void;
  chooseGoal: (goal: Goal) => void;
};
const Context = createContext<Value | null>(null);

export function DailyReadingProvider({ children }: PropsWithChildren) {
  const { userId, ready: readerReady } = useReader();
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

  const ready = readerReady && loaded?.key === key;
  const state = ready ? loaded.state : null;
  // 시간이나 칸을 채우거나 목표를 바꾸면 알림을 다시 맞춥니다. 채운 날에는 오늘 알림이 울리지 않습니다.
  const lastDay = state?.trail.at(-1)?.date ?? null;
  const minutes = state?.goal?.minutes, due = state?.today ? isDue(state as Today) : false;
  useEffect(() => { if (ready && latest.current) void refreshReminder(latest.current.state, firstVerse); }, [ready, lastDay, minutes, due]);

  // 읽기 화면의 넘김과 듣기가 끊기지 않도록, 기록이 바뀌어도 같은 함수를 씁니다.
  const actions = useMemo<Omit<Value, 'ready' | 'goal' | 'round' | 'on'>>(() => {
    const open = (date = now()) => latest.current && onDate(latest.current.state, firstVerse, date);
    return {
      record: id => { const from = open(); if (from && bible.find(id)) save(readVerse(from, bible.positionOf(id), total)); },
      addTime: seconds => {
        const from = open();
        if (!from || isDone(from)) return false;
        // 목표를 채운 뒤에도 퀴즈로 넘어갈 때까지 읽은 시간을 마저 셉니다. 칭찬 화면에서 몇 분 몇 초를 읽었는지 보여 줍니다.
        const next = addSeconds(from, seconds);
        save(next);
        return isDue(next) && !isDue(from);
      },
      left: () => { const from = open(); return from ? Math.max(0, (from.goal ?? defaultGoal).minutes * 60 - from.today.seconds) : 0; },
      ask: () => {
        const from = open();
        if (!from || !isDue(from) || from.today.asked) return false;
        save({ ...from, today: { ...from.today, asked: true } });
        return true;
      },
      solve: (date, question) => { const from = open(date); if (from) save(solve(from, question)); },
      finish: date => { const from = open(date); if (from) save(fillToday(from)); },
      chooseBook: index => { const from = open(); if (from) save(startAt(from, index)); },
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
