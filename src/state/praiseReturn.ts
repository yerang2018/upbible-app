import { useSyncExternalStore } from 'react';

// 칭찬 화면을 보고 길로 돌아온 순간부터 잠깐 동안 "방금 채운 칸의 등불을 켜는 중"이라고 길 화면에 알려 줍니다.
// 길 화면이 스스로 알아내지 않는 까닭(2026-12-30 시뮬레이터 로그로 확인):
// - 칭찬 화면이 위에 뜨면 그 아래 길 화면은 숨은 화면이 되어, 그동안 넣은 setState가 미뤄졌다가 돌아온 뒤에 처리됩니다.
//   그래서 "가려질 때 fresh를 지우는" setState가 "돌아와서 fresh를 켜는" setState를 덮어써서 불이 켜지는 모습이 안 나왔습니다.
// - 그래서 길 화면에는 이 값을 state로 두지 않고, 여기 한 곳에서만 켜고 끕니다.
const lightFor = 3000; // 칸이 튀어나오고 불이 켜진 뒤 빛의 고리가 사라질 때까지 넉넉히
let lighting = false, waiting = false, timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());

// 칭찬 화면이 뜰 때 부릅니다.
export const praiseShown = () => { waiting = true; };
// 칭찬 화면이나, 거기서 이어진 퀴즈·목표 화면에서 길로 돌아갈 때 부릅니다. 칭찬을 거치지 않았으면 아무 일도 없습니다.
export const backToPath = () => {
  if (!waiting) return;
  waiting = false; lighting = true; emit();
  clearTimeout(timer);
  timer = setTimeout(() => { lighting = false; emit(); }, lightFor);
};
export const useLighting = () => useSyncExternalStore(
  listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => lighting, () => false);
