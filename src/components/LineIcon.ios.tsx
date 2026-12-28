import { SymbolView } from 'expo-symbols';
import type { SFSymbol } from 'sf-symbols-typescript';

import { colors } from '../theme';
import { DrawnIcon } from './DrawnIcon';
import type { IconName, IconProps } from './DrawnIcon';

export type { IconName, IconProps } from './DrawnIcon';

// 아이폰 사용자에게 익숙한 애플 기본 아이콘입니다. 맞는 아이콘이 없는 것은 직접 그린 아이콘을 씁니다.
// 읽기 화면의 듣기, 좋아요, 메모, 저장, 공유는 애플 아이콘끼리 크기가 조금씩 달라, 같은 크기로 직접 그렸습니다(2026-12-29 예랑님 요청).
const symbols: Partial<Record<IconName, [SFSymbol, SFSymbol?]>> = {
  search: ['magnifyingglass'], light: ['sun.max'],
  look: ['slider.horizontal.3'], chevron: ['chevron.down'], close: ['xmark'],
  up: ['chevron.up'], down: ['chevron.down'], back: ['chevron.left'], forward: ['chevron.right'],
  book: ['book', 'book.fill'],
  person: ['person', 'person.fill'], account: ['person.crop.circle'], settings: ['gearshape'],
  check: ['checkmark'],
};

export function LineIcon({ name, size = 22, color = colors.navy, filled = false }: IconProps) {
  const symbol = symbols[name];
  if (!symbol) return <DrawnIcon name={name} size={size} color={color} filled={filled} />;
  return <SymbolView name={(filled && symbol[1]) || symbol[0]} size={size} tintColor={color} weight="regular"
    resizeMode="scaleAspectFit" accessible={false} accessibilityElementsHidden fallback={<DrawnIcon name={name} size={size} color={color} filled={filled} />} />;
}
