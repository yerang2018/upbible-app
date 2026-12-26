import { SymbolView } from 'expo-symbols';
import type { SFSymbol } from 'sf-symbols-typescript';

import { colors } from '../theme';
import { DrawnIcon } from './DrawnIcon';
import type { IconName, IconProps } from './DrawnIcon';

export type { IconName, IconProps } from './DrawnIcon';

// 아이폰 사용자에게 익숙한 애플 기본 아이콘입니다. 맞는 아이콘이 없는 것만 직접 그린 아이콘을 씁니다.
const symbols: Partial<Record<IconName, [SFSymbol, SFSymbol?]>> = {
  home: ['house', 'house.fill'], search: ['magnifyingglass'], light: ['sun.max'],
  heart: ['heart', 'heart.fill'], comment: ['note.text'], chevron: ['chevron.down'], close: ['xmark'],
  up: ['chevron.up'], down: ['chevron.down'], back: ['chevron.left'], forward: ['chevron.right'],
  book: ['book', 'book.fill'], bookmark: ['bookmark', 'bookmark.fill'], share: ['square.and.arrow.up'],
  person: ['person', 'person.fill'], account: ['person.crop.circle'], settings: ['gearshape'],
  sound: ['speaker.wave.2'], pause: ['pause.fill'], check: ['checkmark'],
};

export function LineIcon({ name, size = 22, color = colors.navy, filled = false }: IconProps) {
  const symbol = symbols[name];
  if (!symbol) return <DrawnIcon name={name} size={size} color={color} filled={filled} />;
  return <SymbolView name={(filled && symbol[1]) || symbol[0]} size={size} tintColor={color} weight="regular"
    resizeMode="scaleAspectFit" accessible={false} accessibilityElementsHidden fallback={<DrawnIcon name={name} size={size} color={color} filled={filled} />} />;
}
