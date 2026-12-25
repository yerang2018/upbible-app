import { isDateKey } from './reading-log.ts';

// 쇼츠 잠금의 순수 계산입니다. 말씀을 정해진 만큼 읽으면 고른 앱이 잠시 열립니다.
export const versesToOpen = 5;
export const openMinutes = 15;

export type LockState = {
  enabled: boolean;
  openUntil: number; // 이 시각(밀리초)까지 열려 있음. 0이면 잠김
  read: string[]; // 이번에 열기 위해 읽은 절. 같은 절은 한 번만 셉니다.
  emergencyDate: string; // 급할 때 바로 열기를 마지막으로 쓴 날
};

export const initialLock: LockState = { enabled: false, openUntil: 0, read: [], emergencyDate: '' };

export const isOpen = (state: LockState, now: number) => !state.enabled || state.openUntil > now;
export const versesLeft = (state: LockState) => Math.max(0, versesToOpen - state.read.length);

function open(state: LockState, now: number): LockState {
  return { ...state, openUntil: now + openMinutes * 60000, read: [] };
}

// 잠겨 있을 때 읽은 절만 셉니다. 열려 있는 동안 미리 읽어 시간을 쌓을 수는 없습니다.
export function countVerse(state: LockState, verseId: string, now: number): { state: LockState; opened: boolean } {
  if (isOpen(state, now) || state.read.includes(verseId)) return { state, opened: false };
  const next = { ...state, read: [...state.read, verseId] };
  return versesLeft(next) === 0 ? { state: open(next, now), opened: true } : { state: next, opened: false };
}

export const canUseEmergency = (state: LockState, today: string) => state.enabled && state.emergencyDate !== today;
export function openForEmergency(state: LockState, today: string, now: number): LockState | null {
  if (!canUseEmergency(state, today) || isOpen(state, now)) return null;
  return { ...open(state, now), emergencyDate: today };
}

export function restoreLock(value: unknown): LockState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return initialLock;
  const saved = value as Partial<LockState>;
  return {
    enabled: saved.enabled === true,
    openUntil: typeof saved.openUntil === 'number' && Number.isFinite(saved.openUntil) ? Math.max(0, saved.openUntil) : 0,
    read: Array.isArray(saved.read)
      ? [...new Set(saved.read.filter((id): id is string => typeof id === 'string'))].slice(0, versesToOpen - 1) : [],
    emergencyDate: isDateKey(saved.emergencyDate) ? saved.emergencyDate : '',
  };
}
