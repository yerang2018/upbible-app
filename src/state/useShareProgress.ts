import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';

import { features } from '../config/features';
import { bible } from '../data/bible';
import { planStatus } from '../domain/year-plan';
import type { YearPlan } from '../domain/year-plan';
import { accountClient } from '../services/account';
import { shareProgress } from '../services/groups';
import type { SharedProgress } from '../services/groups';
import { useReader } from './ReaderState';
import { useToday } from './useToday';

const joinedKey = (userId: string) => `upbible:in-group:v1/${userId}`;
// 방에 들어간 사람의 진도만 보냅니다. 방이 없으면 아무것도 보내지 않습니다.
export const rememberJoined = (userId: string, joined: boolean) =>
  (joined ? AsyncStorage.setItem(joinedKey(userId), '1') : AsyncStorage.removeItem(joinedKey(userId))).catch(() => {});

export function progressOf(plan: YearPlan | undefined, today: string): SharedProgress {
  if (!plan) return { percent: 0, day: 0, today: 0, date: today };
  const status = planStatus(plan, today, bible.verses.length);
  return { percent: status.percent, day: status.dayNumber, today: status.todayRead, date: today };
}

export function useShareProgress() {
  const { userId, plan, ready } = useReader();
  const today = useToday();
  useEffect(() => {
    if (!features.groups || !ready || !userId) return;
    // 절마다 보내지 않고 잠시 멈췄을 때 한 번 보냅니다. 실패하면 다음에 읽을 때 다시 보냅니다.
    const timer = setTimeout(async () => {
      const client = accountClient();
      if (!client || await AsyncStorage.getItem(joinedKey(userId)).catch(() => null) !== '1') return;
      await shareProgress(client, progressOf(plan, today)).catch(() => {});
    }, 15000);
    return () => clearTimeout(timer);
  }, [userId, plan, ready, today]);
}
export function ProgressSharing() { useShareProgress(); return null; }
