export type WidgetThemeId = 'white' | 'night' | 'sand' | 'forest' | 'dawn';
// 지금은 모두 무료입니다. 구독을 받으면(UPBIBLE_PREMIUM) free가 false인 색은 구독한 사람만 씁니다.
export const widgetThemes: readonly { id: WidgetThemeId; name: string; background: string; text: string; sub: string; free: boolean }[] = [
  { id: 'white', name: '흰색', background: '#FFFFFF', text: '#1F2A44', sub: '#6B7280', free: true },
  { id: 'night', name: '밤하늘', background: '#1F2A44', text: '#FFFFFF', sub: '#C3CADB', free: false },
  { id: 'sand', name: '모래', background: '#F3E9D8', text: '#4A3B28', sub: '#7D6B53', free: false },
  { id: 'forest', name: '숲', background: '#23402F', text: '#F4F7F2', sub: '#BFD0C2', free: false },
  { id: 'dawn', name: '새벽', background: '#E9E4F4', text: '#362F52', sub: '#6A628A', free: false },
];
export function widgetThemeOf(id: unknown, premium: boolean) {
  const theme = widgetThemes.find(item => item.id === id);
  return theme && (theme.free || premium) ? theme : widgetThemes[0];
}
