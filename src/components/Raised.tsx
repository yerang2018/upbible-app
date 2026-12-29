import { useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';

import { haptic as vibrate } from '../services/haptics';
import type { Haptic } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { useTint } from '../state/Tint';
import { colors, motion, verdicts } from '../theme';
import type { Tint } from '../theme';
import { AppText as Text } from './AppText';

const native = Platform.OS !== 'web';
export type Tone = 'main' | 'stone' | 'mist' | 'mark' | 'pale' | 'paper' | 'right' | 'wrong';
const toneOf = (tone: Tone, tint: Tint) => ({
  main: { face: tint.main, edge: tint.mainEdge },
  stone: { face: tint.stone, edge: tint.stoneEdge },
  mist: { face: tint.mist, edge: tint.mistEdge },
  mark: { face: tint.mark, edge: tint.markEdge },
  // 아래 둘은 색 있는 바탕의 축하 화면에서 씁니다.
  pale: { face: tint.mainPale, edge: tint.mainEdge },
  paper: { face: colors.paper, edge: tint.mainEdge },
  // 퀴즈의 정답과 오답입니다.
  right: { face: verdicts.right.main, edge: verdicts.right.edge },
  wrong: { face: verdicts.wrong.main, edge: verdicts.wrong.edge },
})[tone];

// 아래쪽에 두께가 있는 통통한 버튼입니다. 손이 닿는 순간 진동과 함께 두께만큼 쑥 들어갑니다.
// 누른 뒤의 일이 스스로 진동을 내면(퀴즈의 정답과 오답) haptic을 'none'으로 해서 진동이 세 번이 되지 않게 합니다.
export function Raised({ tone = 'main', radius, depth = 5, haptic = 'press', style, faceStyle, children, onPressIn, onPressOut, ...props }: Omit<PressableProps, 'style' | 'children'> & {
  tone?: Tone; radius: number; depth?: number; haptic?: Haptic | 'none'; style?: StyleProp<ViewStyle>; faceStyle?: StyleProp<ViewStyle>; children: ReactNode;
}) {
  const { reduceMotion } = useAppearance();
  const [press] = useState(() => new Animated.Value(0));
  const { face, edge } = toneOf(tone, useTint());
  return <Pressable accessibilityRole="button" {...props} style={[style, { paddingBottom: depth }]}
    onPressIn={event => {
      if (haptic !== 'none') vibrate(haptic);
      if (reduceMotion) press.setValue(1);
      else Animated.timing(press, { toValue: 1, duration: motion.press / 2, easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
      onPressIn?.(event);
    }}
    onPressOut={event => {
      if (reduceMotion) press.setValue(0);
      else Animated.spring(press, { toValue: 0, ...motion.spring, useNativeDriver: native }).start();
      onPressOut?.(event);
    }}>
    <View style={[StyleSheet.absoluteFill, { top: depth, borderRadius: radius, borderCurve: 'continuous', backgroundColor: edge }]} />
    <Animated.View style={[styles.face, faceStyle, { borderRadius: radius, borderCurve: 'continuous', backgroundColor: face,
      transform: [{ translateY: press.interpolate({ inputRange: [0, 1], outputRange: [0, depth] }) }] }]}>{children}</Animated.View>
  </Pressable>;
}

// 화면마다 하나씩 두는 큰 버튼입니다. quiet는 그 옆에 두는 덜 중요한 버튼입니다.
export function BigButton({ label, quiet = false, tone = quiet ? 'stone' : 'main', disabled = false, busy, ...props }: Omit<PressableProps, 'style' | 'children' | 'disabled'> & {
  label: string; quiet?: boolean; tone?: Tone; disabled?: boolean; busy?: ReactNode;
}) {
  const tint = useTint();
  return <Raised {...props} tone={tone} radius={18} disabled={disabled} accessibilityState={{ disabled }}
    style={disabled && styles.disabled} faceStyle={styles.big}>
    {busy ?? <Text style={[styles.label, { color: tone === 'right' || tone === 'wrong' ? verdicts[tone].deep : tint.mainDeep }]}>{label}</Text>}
  </Raised>;
}

const styles = StyleSheet.create({
  face: { alignItems: 'center', justifyContent: 'center' },
  big: { minHeight: 52, paddingHorizontal: 16 },
  label: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.4 },
});
