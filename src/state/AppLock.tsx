import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { AppState } from 'react-native';

import { features } from '../config/features';
import { countVerse, initialLock, isOpen, openForEmergency, openMinutes, restoreLock } from '../domain/app-lock';
import type { LockState } from '../domain/app-lock';
import { dateKeyOf } from '../domain/reading-log';
import { askLockPermission, chosenApps, lockNow, lockSupported, openFor, removeLock } from '../services/app-lock';
import { usePremium } from './Premium';

const lockKey = 'upbible:app-lock:v1';
type AppLock = {
  available: boolean;
  state: LockState;
  open: boolean;
  appCount: number;
  message: string;
  allow: () => Promise<boolean>;
  refreshApps: () => number;
  turnOn: () => void;
  turnOff: () => void;
  count: (verseId: string) => void;
  emergency: () => void;
};
const Context = createContext<AppLock | null>(null);

export function AppLockProvider({ children }: PropsWithChildren) {
  const premium = usePremium();
  const available = features.appLock && lockSupported;
  const [state, setState] = useState<LockState>(initialLock);
  const current = useRef(initialLock);
  const [now, setNow] = useState(() => Date.now());
  const [appCount, setAppCount] = useState(0);
  const [message, setMessage] = useState('');

  const save = useCallback((next: LockState) => {
    current.current = next;
    setState(next); setNow(Date.now());
    AsyncStorage.setItem(lockKey, JSON.stringify(next)).catch(() => setMessage('잠금 설정을 저장하지 못했습니다.'));
  }, []);
  const refreshApps = useCallback(() => {
    const count = available ? chosenApps().count : 0;
    setAppCount(count);
    return count;
  }, [available]);

  useEffect(() => {
    if (!available) return;
    let mounted = true;
    AsyncStorage.getItem(lockKey).then(value => {
      if (!mounted) return;
      let parsed: unknown = null;
      try { parsed = value ? JSON.parse(value) : null; } catch { parsed = null; }
      const saved = restoreLock(parsed);
      current.current = saved;
      setState(saved); setNow(Date.now()); refreshApps();
      // 예약된 다시 잠그기가 실패했더라도 앱을 열면 잠금을 맞춥니다.
      if (saved.enabled && !isOpen(saved, Date.now())) lockNow();
    }).catch(() => { if (mounted) setMessage('잠금 설정을 불러오지 못했습니다.'); });
    const subscription = AppState.addEventListener('change', next => {
      if (next !== 'active') return;
      setNow(Date.now());
      if (current.current.enabled && !isOpen(current.current, Date.now())) lockNow();
    });
    return () => { mounted = false; subscription.remove(); };
  }, [available, refreshApps]);

  // 열린 시간이 끝나는 순간 화면의 안내도 '잠김'으로 바꿉니다.
  useEffect(() => {
    if (!state.enabled || state.openUntil <= now) return;
    const timer = setTimeout(() => { setNow(Date.now()); lockNow(); }, state.openUntil - now + 200);
    return () => clearTimeout(timer);
  }, [state, now]);

  const turnOff = useCallback(() => { removeLock(); save({ ...current.current, enabled: false, openUntil: 0, read: [] }); setMessage(''); }, [save]);

  // 구독이 끝났는데 앱이 계속 잠겨 있으면 안 되므로 확인되는 즉시 풉니다.
  useEffect(() => {
    if (available && premium.confirmedInactive && state.enabled) queueMicrotask(turnOff);
  }, [available, premium.confirmedInactive, state.enabled, turnOff]);

  const allow = useCallback(async () => {
    try {
      const allowed = await askLockPermission();
      setMessage(allowed ? '' : '화면 사용 시간 권한이 필요합니다. 다시 눌러 허용해 주세요.');
      return allowed;
    } catch { setMessage('화면 사용 시간 권한을 받지 못했습니다. 다시 시도해 주세요.'); return false; }
  }, []);
  const turnOn = useCallback(() => {
    if (!available || !premium.active || refreshApps() === 0) return;
    lockNow(); save({ ...current.current, enabled: true, openUntil: 0, read: [] });
  }, [available, premium.active, refreshApps, save]);
  const unlock = useCallback((next: LockState) => {
    const before = current.current;
    save(next);
    openFor(openMinutes).catch(() => { save({ ...before, read: before.read }); setMessage('앱을 열지 못했습니다. 한 절 더 읽어 다시 시도해 주세요.'); });
  }, [save]);
  const count = useCallback((verseId: string) => {
    if (!available || !current.current.enabled) return;
    const result = countVerse(current.current, verseId, Date.now());
    if (result.opened) unlock(result.state);
    else if (result.state !== current.current) save(result.state);
  }, [available, save, unlock]);
  const emergency = useCallback(() => {
    const time = new Date();
    const next = openForEmergency(current.current, dateKeyOf(time), time.getTime());
    if (next) unlock(next);
  }, [unlock]);

  return <Context.Provider value={{ available, state, open: isOpen(state, now), appCount, message, allow, refreshApps, turnOn, turnOff, count, emergency }}>
    {children}
  </Context.Provider>;
}

export function useAppLock() {
  const state = useContext(Context);
  if (!state) throw new Error('잠금 상태를 불러올 수 없습니다.');
  return state;
}
