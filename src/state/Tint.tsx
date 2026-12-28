import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';

import { tints } from '../theme';
import { useDailyReading } from './DailyReading';

const tintAt = (round: number) => tints[round % tints.length];
const Context = createContext(tintAt(0));

// 스스로 정한 목표를 이룰 때마다 앱의 색이 하나씩 넘어갑니다. 며칠 빠져도 이룬 색은 뒤로 돌아가지 않습니다.
export function TintProvider({ children }: { children: ReactNode }) {
  const { round } = useDailyReading();
  return <Context.Provider value={tintAt(round)}>{children}</Context.Provider>;
}
// 지나온 칸처럼 그때의 색으로 남겨 둘 곳을 감쌉니다.
export function Tinted({ round, children }: { round: number; children: ReactNode }) {
  return <Context.Provider value={tintAt(round)}>{children}</Context.Provider>;
}
export const useTint = () => useContext(Context);
