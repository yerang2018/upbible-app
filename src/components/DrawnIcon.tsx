import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '../theme';

export type IconName = 'home' | 'search' | 'light' | 'heart' | 'comment' | 'chevron' | 'close' | 'up' | 'down' | 'back' | 'forward'
  | 'book' | 'bookmark' | 'share' | 'shorts' | 'person' | 'account' | 'settings' | 'sound' | 'pause' | 'check' | 'path';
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
    {name === 'home' && <Path fill={filled ? color : 'none'} d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4V15h-5v5.5h-4A1.5 1.5 0 0 1 4 19Z" />}
    {name === 'heart' && <Path fill={filled ? color : 'none'} d="M12 20s-8-4.8-8-10.2C4 4.9 9.6 3.8 12 7.5c2.4-3.7 8-2.6 8 2.3C20 15.2 12 20 12 20Z" />}
    {name === 'comment' && <Path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 9h10M7 13h7" />}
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
    {name === 'bookmark' && <Path fill={filled ? color : 'none'} d="M8 3.5h8a2 2 0 0 1 2 2v13.9q0 1.1-.9.5l-4.55-3.03q-.55-.37-1.1 0L6.9 19.9q-.9.6-.9-.5V5.5a2 2 0 0 1 2-2Z" />}
    {name === 'share' && <>
      <Path d="M12 15V3m-4 4 4-4 4 4M6 11H5a1 1 0 0 0-1 1v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a1 1 0 0 0-1-1h-1" />
    </>}
    {name === 'shorts' && <>
      <Path d="M9.6 3H18a1.5 1.5 0 0 1 1.5 1.5V15.9q0 .6-.45 1.05L17 19q-.5.5-1.2.5H6.5A1.5 1.5 0 0 1 5 18V7.3q0-.7.5-1.2L7.6 3.9Q8.5 3 9.6 3Z" fill={filled ? color : 'none'} />
      <Path d="M8.2 3.4V15a1.5 1.5 0 0 0 1.5 1.5h9.6M8.6 16.1 5.6 19.1" stroke={filled ? colors.paper : color} />
      <Path d="M12 6.8v6l5-3Z" fill={filled ? colors.paper : color} stroke={filled ? colors.paper : color} strokeWidth={1} />
    </>}
    {name === 'settings' && <>
      <Path d="m10 2-.6 2.2-1.6.9-2.2-.6-2 3.4 1.6 1.6v1.9l-1.6 1.6 2 3.4 2.2-.6 1.6.9L10 19h4l.6-2.3 1.6-.9 2.2.6 2-3.4-1.6-1.6V9.5l1.6-1.6-2-3.4-2.2.6-1.6-.9L14 2Z" />
      <Circle cx="12" cy="10.5" r="3" />
    </>}
    {name === 'sound' && <Path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />}
    {name === 'pause' && <Path d="M8.5 5v14M15.5 5v14" strokeWidth={3} />}
    {(name === 'person' || name === 'account') && <>
      <Circle cx="12" cy="7.5" r="3.5" fill={filled ? color : 'none'} />
      <Path d="M4 21v-1a8 8 0 0 1 16 0v1" />
    </>}
  </Svg>;
}
