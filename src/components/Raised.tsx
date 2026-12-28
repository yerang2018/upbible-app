import { useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';

import { haptic as vibrate } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { colors, motion } from '../theme';
import { AppText as Text } from './AppText';

const native = Platform.OS !== 'web';
export type Tone = 'main' | 'stone' | 'mist' | 'mark' | 'pale' | 'paper';
const tones: Record<Tone, { face: string; edge: string; text: string }> = {
  main: { face: colors.main, edge: colors.mainEdge, text: colors.mainDeep },
  stone: { face: colors.stone, edge: colors.stoneEdge, text: colors.mainDeep },
  mist: { face: colors.mist, edge: colors.mistEdge, text: colors.mainDeep },
  mark: { face: colors.mark, edge: colors.markEdge, text: colors.mainDeep },
  // 아래 둘은 초록 바탕의 축하 화면에서 씁니다.
  pale: { face: colors.mainPale, edge: colors.mainEdge, text: colors.mainDeep },
  paper: { face: colors.paper, edge: colors.mainEdge, text: colors.mainDeep },
};
export const toneText = (tone: Tone) => tones[tone].text;

// 아래쪽에 두께가 있는 통통한 버튼입니다. 손이 닿는 순간 진동과 함께 두께만큼 쑥 들어갑니다.
export function Raised({ tone = 'main', radius, depth = 5, style, faceStyle, children, onPressIn, onPressOut, ...props }: Omit<PressableProps, 'style' | 'children'> & {
  tone?: Tone; radius: number; depth?: number; style?: StyleProp<ViewStyle>; faceStyle?: StyleProp<ViewStyle>; children: ReactNode;
}) {
  const { reduceMotion } = useAppearance();
  const [press] = useState(() => new Animated.Value(0));
  const { face, edge } = tones[tone];
  return <Pressable accessibilityRole="button" {...props} style={[style, { paddingBottom: depth }]}
    onPressIn={event => {
      vibrate('press');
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
  return <Raised {...props} tone={tone} radius={18} disabled={disabled} accessibilityState={{ disabled }}
    style={disabled && styles.disabled} faceStyle={styles.big}>
    {busy ?? <Text style={[styles.label, { color: toneText(tone) }]}>{label}</Text>}
  </Raised>;
}

const styles = StyleSheet.create({
  face: { alignItems: 'center', justifyContent: 'center' },
  big: { minHeight: 52, paddingHorizontal: 16 },
  label: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.4 },
});
