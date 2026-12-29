// 손끝에 전해지는 진동의 모양입니다(2026-12-30 예랑님 요청).
// 무엇이든 한 번에 두 번까지만 울립니다. 세 번 넘게 이어지는 진동은 만들지 않습니다.
// 가볍게 '톡' 하는 진동은 잘 느껴지지 않아, 모두 한 단계씩 묵직하게 골랐습니다.
export type Haptic = 'select' | 'light' | 'press' | 'heart' | 'success' | 'miss' | 'finish';
export type Thump = 'rigid' | 'medium' | 'heavy' | 'soft'; // 딱 끊어짐, 보통, 묵직함, 둔하게 내려앉음
export type Beat = readonly [at: number, thump: Thump]; // [언제(ms), 어떤 세기로]

export const maxBeats = 2;
export const beats: Record<Haptic, readonly Beat[]> = {
  select: [[0, 'rigid']], // 딸깍: 눈금, 탭, 고르기
  light: [[0, 'medium']], // 톡: 작은 버튼과 아이콘
  press: [[0, 'heavy']], // 탁: 통통한 버튼, 말씀 넘기기
  heart: [[0, 'heavy']], // 탁: 하트가 제자리에 들어가거나 빠질 때, 등불이 켜질 때
  success: [[0, 'rigid'], [80, 'heavy']], // 타닥: 정답과 응원. 뒤가 더 세서 올라가는 느낌입니다.
  miss: [[0, 'heavy'], [170, 'soft']], // 쿵..: 오답. 뒤가 약해서 내려앉는 느낌입니다.
  finish: [[0, 'heavy'], [150, 'heavy']], // 두둥: 오늘 분량을 채웠을 때와 축하
};
