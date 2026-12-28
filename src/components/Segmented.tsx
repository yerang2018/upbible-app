import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { useAppearance } from '../state/Appearance';
import { colors, motion } from '../theme';
import { AppText as Text } from './AppText';
import { Pressable } from './Touch';

type Option<T extends string> = { id: T; label: string; count?: number; hint?: string };
const native = Platform.OS !== 'web';

// 앱에서 고른 것을 나타내는 효과는 이 하나로 통일합니다(2026-12-29 예랑님 요청). 옅은 회색 바탕 위에 흰 칸이 살짝 떠 보입니다.
export const plate = { borderRadius: 13, borderCurve: 'continuous', backgroundColor: colors.fill } as const;
export const chosen = { borderRadius: 10, borderCurve: 'continuous', backgroundColor: colors.paper, boxShadow: '0px 1px 3px rgba(22, 24, 29, 0.14)' } as const;

// 아이폰의 나눔 단추처럼, 옅은 바탕 위에서 고른 칸으로 흰 조각이 미끄러져 옮겨 갑니다.
export function Segmented<T extends string>({ options, value, onChange }: {
  options: readonly Option<T>[]; value: T; onChange: (id: T) => void;
}) {
  const { reduceMotion } = useAppearance();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex(option => option.id === value));
  const [place] = useState(() => new Animated.Value(index));
  useEffect(() => {
    if (reduceMotion) { place.setValue(index); return; }
    Animated.spring(place, { toValue: index, ...motion.spring, useNativeDriver: native }).start();
  }, [index, reduceMotion, place]);
  const part = width ? (width - 6) / options.length : 0;
  return <View accessibilityRole="tablist" style={styles.track} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    {part > 0 && <Animated.View pointerEvents="none"
      style={[styles.thumb, { width: part, transform: [{ translateX: Animated.multiply(place, part) }] }]} />}
    {options.map(option => <Pressable key={option.id} feel="none" haptic="select" accessibilityRole="tab"
      accessibilityLabel={option.hint ?? option.label} accessibilityState={{ selected: option.id === value }}
      onPress={() => onChange(option.id)} style={styles.part}>
      <Text numberOfLines={1} style={[styles.text, option.id === value && styles.on]}>{option.label}</Text>
      {option.count !== undefined && <Text style={[styles.count, option.id === value && styles.on]}>{option.count}</Text>}
    </Pressable>)}
  </View>;
}

const styles = StyleSheet.create({
  track: { ...plate, flexDirection: 'row', padding: 3 },
  thumb: { ...chosen, position: 'absolute', left: 3, top: 3, bottom: 3 },
  part: { flex: 1, minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  text: { color: colors.muted, fontSize: 14, fontWeight: '500' },
  count: { color: colors.faint, fontSize: 13, fontVariant: ['tabular-nums'] },
  on: { color: colors.navy, fontWeight: '700' },
});
