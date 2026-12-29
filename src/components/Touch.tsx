import { useState } from 'react';
import { Animated, Easing, Platform, Pressable as NativePressable, StyleSheet } from 'react-native';
import type { GestureResponderEvent, PressableProps, ViewStyle } from 'react-native';

import { haptic as vibrate } from '../services/haptics';
import type { Haptic } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { motion } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(NativePressable);
const native = Platform.OS !== 'web';

// soft: 아이콘·작은 버튼, firm: 넓은 버튼·목록 줄, glass: 유리 버튼(유리는 흐려지면 안 되므로 크기만), none: 반응 없음
type Feel = 'soft' | 'firm' | 'glass' | 'none';
const feels: Record<Feel, { scale: number; opacity: number }> = {
  soft: { scale: 0.94, opacity: 0.6 },
  firm: { scale: 0.98, opacity: 0.72 },
  glass: { scale: 0.95, opacity: 1 },
  none: { scale: 1, opacity: 1 },
};

// haptic을 적지 않으면 톡 울립니다. 누른 뒤의 일이 스스로 진동을 내면 'none'으로 겹치지 않게 합니다.
// eager이면 손을 뗄 때가 아니라 닿는 순간 울려서 늦게 느껴지지 않습니다. 밀어서 넘기는 목록 안의 줄에는 쓰지 않습니다(밀 때마다 울립니다).
type Props = PressableProps & { feel?: Feel; haptic?: Haptic | 'none'; eager?: boolean };

// 누르면 살짝 들어갔다가 손을 떼면 스프링처럼 돌아옵니다. '동작 줄이기'를 켠 기기에서는 밝기만 바뀝니다.
export function Pressable({ style, feel = 'soft', haptic = feel === 'none' ? 'none' : 'light', eager = feel === 'glass', onPressIn, onPressOut, onPress, ...props }: Props) {
  const { reduceMotion } = useAppearance();
  const [press] = useState(() => new Animated.Value(0));
  const flat = (StyleSheet.flatten(typeof style === 'function' ? style({ pressed: false }) : style) ?? {}) as ViewStyle;
  const { opacity, transform, ...rest } = flat;
  const base = typeof opacity === 'number' ? opacity : 1;
  const { scale, opacity: dim } = feels[props.disabled ? 'none' : feel];
  return <AnimatedPressable {...props}
    onPressIn={(event: GestureResponderEvent) => {
      if (eager && haptic !== 'none' && onPress && !props.disabled) vibrate(haptic);
      Animated.timing(press, { toValue: 1, duration: motion.press, easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
      onPressIn?.(event);
    }}
    onPressOut={(event: GestureResponderEvent) => {
      Animated.spring(press, { toValue: 0, ...motion.spring, useNativeDriver: native }).start();
      onPressOut?.(event);
    }}
    onPress={onPress && ((event: GestureResponderEvent) => { if (!eager && haptic !== 'none') vibrate(haptic); onPress(event); })}
    style={[rest, {
      opacity: press.interpolate({ inputRange: [0, 1], outputRange: [base, base * dim] }),
      transform: [...(Array.isArray(transform) ? transform : []),
        { scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, reduceMotion ? 1 : scale] }) }],
    }]} />;
}
