import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo } from 'react';

import { features } from '../config/features';
import { streakOf } from '../domain/daily-reading';
import { todayVerseCount } from '../domain/reading-log';
import { accountClient } from '../services/account';
import { shareProgress } from '../services/groups';
import type { SharedProgress } from '../services/groups';
import { useDailyReading } from './DailyReading';
import { useReader } from './ReaderState';
import { useToday } from './useToday';

const joinedKey = (userId: string) => `upbible:in-group:v1/${userId}`;
// 방에 들어간 사람의 진도만 보냅니다. 방이 없으면 아무것도 보내지 않습니다.
export const rememberJoined = (userId: string, joined: boolean) =>
  (joined ? AsyncStorage.setItem(joinedKey(userId), '1') : AsyncStorage.removeItem(joinedKey(userId))).catch(() => {});

// 같은 방 사람에게 보여 줄 연속 일수(day)와 오늘 읽은 절 수입니다. 예전 1년 통독의 %(percent)는 이제 쓰지 않아 0으로 보냅니다.
// 서버는 연속 일수를 365까지 받습니다.
export function useProgress(): SharedProgress {
  const { readingLog } = useReader(), { on } = useDailyReading(), date = useToday();
  const day = Math.min(365, streakOf(on(date), date)), today = todayVerseCount(readingLog, date);
  return useMemo(() => ({ percent: 0, day, today, date }), [day, today, date]);
}

export function useShareProgress() {
  const { userId, ready: readerReady } = useReader(), { ready: dailyReady } = useDailyReading();
  const ready = readerReady && dailyReady, progress = useProgress();
  useEffect(() => {
    if (!features.groups || !ready || !userId) return;
    // 절마다 보내지 않고 잠시 멈췄을 때 한 번 보냅니다. 실패하면 다음에 읽을 때 다시 보냅니다.
    const timer = setTimeout(async () => {
      const client = accountClient();
      if (!client || await AsyncStorage.getItem(joinedKey(userId)).catch(() => null) !== '1') return;
      await shareProgress(client, progress).catch(() => {});
    }, 15000);
    return () => clearTimeout(timer);
  }, [userId, ready, progress]);
}
export function ProgressSharing() { useShareProgress(); return null; }
