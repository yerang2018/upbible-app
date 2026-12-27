import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';

import { bible } from '../data/bible';
import { passesEnd, portionFrom, portionOn, readVerse, restoreDaily } from '../domain/daily-reading';
import type { DailyReading, Portion } from '../domain/daily-reading';
import { dateKeyOf } from '../domain/reading-log';
import { refreshReminder } from './DailyReminder';
import { useReader } from './ReaderState';

// 계정 기록 아래에 두어, 계정을 지우면 이 기록도 함께 지워집니다. 서버에는 보내지 않습니다.
const keyFor = (id: string | null) => id ? `@malsseum-feed/reader/v1/account/${id}/daily` : '@malsseum-feed/daily/v1';
const firstVerse = bible.verses.findIndex(verse => verse.bookName === '마가복음');
const now = () => dateKeyOf(new Date());

type Value = {
  ready: boolean; days: string[];
  portionFor: (date: string) => Portion;
  record: (id: string) => void;
  pass: (id: string) => boolean; // 오늘 분량의 끝을 넘긴 순간에만 true
  more: () => number; // 3분 더. 시작할 절 번호를 돌려줍니다.
  chooseBook: (index: number) => void;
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
    queue.current.then(() => AsyncStorage.getItem(key)).then(value => {
      let parsed: unknown = null;
      try { parsed = value ? JSON.parse(value) : null; } catch { parsed = null; }
      if (!active) return;
      latest.current = { key, state: restoreDaily(parsed, bible.verses.length) };
      setLoaded(latest.current);
    }).catch(() => {});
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
  // 읽은 날에는 오늘 알림을 지웁니다.
  const lastDay = state?.days.at(-1) ?? null;
  useEffect(() => { if (ready) void refreshReminder(lastDay); }, [ready, lastDay]);

  // 읽기 화면의 넘김과 듣기가 끊기지 않도록, 기록이 바뀌어도 같은 함수를 씁니다.
  const actions = useMemo<Pick<Value, 'record' | 'pass' | 'more' | 'chooseBook'>>(() => {
    const current = () => latest.current?.state ?? null;
    const open = (from: DailyReading) => portionOn(from, bible.verses, firstVerse, now());
    return {
      record: id => { const from = current(); if (from && bible.find(id)) save(readVerse(from, open(from), bible.positionOf(id))); },
      pass: id => {
        const from = current();
        if (!from) return false;
        const portion = open(from);
        if (!passesEnd(portion, bible.positionOf(id))) return false;
        save({ ...from, portion: { ...portion, reached: portion.to, done: true } });
        return true;
      },
      more: () => {
        const from = current();
        if (!from) return firstVerse;
        const portion = portionFrom(bible.verses, open(from).reached + 1, now());
        save({ ...from, portion });
        return portion.from;
      },
      chooseBook: index => { const from = current(); if (from) save({ ...from, portion: portionFrom(bible.verses, index, now()) }); },
    };
  }, [save]);
  const value = useMemo<Value>(() => ({ ...actions, ready: Boolean(state), days: state?.days ?? [],
    portionFor: date => portionOn(state ?? { portion: null, days: [] }, bible.verses, firstVerse, date),
  }), [state, actions]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useDailyReading() {
  const value = useContext(Context);
  if (!value) throw new Error('하루 읽기 기록을 불러올 수 없습니다.');
  return value;
}
