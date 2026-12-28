import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '../theme';

export type IconName = 'search' | 'light' | 'heart' | 'comment' | 'chevron' | 'close' | 'up' | 'down' | 'back' | 'forward'
  | 'book' | 'bookmark' | 'share' | 'shorts' | 'person' | 'account' | 'settings' | 'sound' | 'pause' | 'check' | 'path' | 'look';
export type IconProps = { name: IconName; size?: number; color?: string; filled?: boolean };

// 다른 앱이나 아이콘 모음에서 가져오지 않고 직접 작성한 선 도형입니다.
// 화살표와 닫기는 그림이 칸의 절반만 차지하므로, 애플 아이콘과 같은 크기로 보이도록 여백을 잘라 냅니다.
const tight: Partial<Record<IconName, string>> = {
  chevron: '6 6 12 12', up: '4 3 16 16', down: '4 5 16 16', back: '4 4 16 16', forward: '4 4 16 16', close: '4 4 16 16',
};

export function DrawnIcon({ name, size = 22, color = colors.navy, filled = false }: IconProps) {
  return <Svg width={size} height={size} viewBox={tight[name] ?? '0 0 24 24'} fill="none"
    stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
    {name === 'search' && <>
      <Circle cx="10.5" cy="10.5" r="6.5" />
      <Path d="m15.5 15.5 5 5" />
    </>}
    {name === 'light' && <>
      <Circle cx="12" cy="12" r="3.25" />
      <Path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2.2 2.2M16.8 16.8L19 19M5 19l2.2-2.2M16.8 7.2L19 5" />
    </>}
    {name === 'heart' && <Path fill={filled ? color : 'none'} d="M12 20.6C8.6 18.4 3 14.2 3 9.1 3 6 5.2 3.9 7.8 3.9c1.8 0 3.3.9 4.2 2.5.9-1.6 2.4-2.5 4.2-2.5C18.8 3.9 21 6 21 9.1c0 5.1-5.6 9.3-9 11.5Z" />}
    {/* 네모 안에 짝대기 두 개가 있는 메모지입니다(2026-12-29 예랑님 요청). */}
    {name === 'comment' && <Path d="M7 3.5h10A3.5 3.5 0 0 1 20.5 7v10a3.5 3.5 0 0 1-3.5 3.5H7A3.5 3.5 0 0 1 3.5 17V7A3.5 3.5 0 0 1 7 3.5ZM8 9.7h8M8 14.3h8" />}
    {name === 'check' && <Path d="m5 12.5 4.5 4.5L19 7.5" strokeWidth={2.4} />}
    {name === 'path' && <>
      <Circle cx="6" cy="5" r="2.25" fill={filled ? color : 'none'} />
      <Circle cx="18" cy="19" r="2.25" fill={filled ? color : 'none'} />
      <Path d="M8.25 5H15a3.5 3.5 0 0 1 0 7H9a3.5 3.5 0 0 0 0 7h6.75" />
    </>}
    {name === 'chevron' && <Path d="m8 10 4 4 4-4" />}
    {name === 'close' && <Path d="m6 6 12 12M6 18 18 6" />}
    {name === 'up' && <Path d="m6 14 6-6 6 6" />}
    {name === 'down' && <Path d="m6 10 6 6 6-6" />}
    {name === 'back' && <Path d="m14 6-6 6 6 6" />}
    {name === 'forward' && <Path d="m10 6 6 6-6 6" />}
    {name === 'book' && <Path fill={filled ? color : 'none'} d="M12 5v15M12 6C9 4 5 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-2-1-6-1-9 1Z" />}
    {name === 'bookmark' && <Path fill={filled ? color : 'none'} d="M7.5 3.2h9A2.3 2.3 0 0 1 18.8 5.5v14.2q0 1.4-1.15.6l-4.9-3.5q-.75-.55-1.5 0l-4.9 3.5q-1.15.8-1.15-.6V5.5a2.3 2.3 0 0 1 2.3-2.3Z" />}
    {name === 'share' && <Path d="M12 14.5V3M7.8 7 12 2.9 16.2 7M7.5 10.3H6.3a2.3 2.3 0 0 0-2.3 2.3v5.9a2.3 2.3 0 0 0 2.3 2.3h11.4a2.3 2.3 0 0 0 2.3-2.3v-5.9a2.3 2.3 0 0 0-2.3-2.3h-1.2" />}
    {name === 'shorts' && <>
      <Path d="M9.6 3H18a1.5 1.5 0 0 1 1.5 1.5V15.9q0 .6-.45 1.05L17 19q-.5.5-1.2.5H6.5A1.5 1.5 0 0 1 5 18V7.3q0-.7.5-1.2L7.6 3.9Q8.5 3 9.6 3Z" fill={filled ? color : 'none'} />
      <Path d="M8.2 3.4V15a1.5 1.5 0 0 0 1.5 1.5h9.6M8.6 16.1 5.6 19.1" stroke={filled ? colors.paper : color} />
      <Path d="M12 6.8v6l5-3Z" fill={filled ? colors.paper : color} stroke={filled ? colors.paper : color} strokeWidth={1} />
    </>}
    {name === 'settings' && <>
      <Path d="m10 2-.6 2.2-1.6.9-2.2-.6-2 3.4 1.6 1.6v1.9l-1.6 1.6 2 3.4 2.2-.6 1.6.9L10 19h4l.6-2.3 1.6-.9 2.2.6 2-3.4-1.6-1.6V9.5l1.6-1.6-2-3.4-2.2.6-1.6-.9L14 2Z" />
      <Circle cx="12" cy="10.5" r="3" />
    </>}
    {name === 'sound' && <Path d="M2.8 9.9v4.2a1 1 0 0 0 1 1h2.7l4.9 4.5a.8.8 0 0 0 1.3-.6V5a.8.8 0 0 0-1.3-.6L6.5 8.9H3.8a1 1 0 0 0-1 1ZM15.9 8.7a4.8 4.8 0 0 1 0 6.6M18.7 5.7a9.1 9.1 0 0 1 0 12.6" />}
    {name === 'pause' && <Path fill={color} d="M6.5 4.5h2a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1ZM15.5 4.5h2a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z" />}
    {name === 'look' && <Path d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM8 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z" />}
    {(name === 'person' || name === 'account') && <>
      <Circle cx="12" cy="7.5" r="3.5" fill={filled ? color : 'none'} />
      <Path d="M4 21v-1a8 8 0 0 1 16 0v1" />
    </>}
  </Svg>;
}
