import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';

import { haptic } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { AppText as Text } from './AppText';

const native = Platform.OS !== 'web';
const first = 850, later = 260; // 첫 자리가 멈추기까지, 다음 자리마다 더 도는 시간
export const reelTime = (value: number) => first + (String(value).length - 1) * later;

// 숫자판이 촤르륵 돌다가 왼쪽 자리부터 하나씩 탁 멈춥니다. 옆에 놓는 글자와 글씨체, 크기, 굵기가 같도록 같은 style을 넘깁니다.
export function Reel({ value, delay, style, height }: { value: number; delay: number; style: StyleProp<TextStyle>; height: number }) {
  const { reduceMotion } = useAppearance();
  const digits = [...String(value)].map(Number), time = reelTime(value);
  useEffect(() => {
    if (reduceMotion) return;
    // 도는 동안 '드르륵', 한 자리가 멈출 때마다 '탁' 울립니다.
    const timers = Array.from({ length: Math.floor((time - 200) / 80) }, (_, index) => setTimeout(() => haptic('select'), delay + index * 80));
    const stops = [...String(value)].map((_, order) => setTimeout(() => haptic('press'), delay + (first + order * later) * 0.82));
    return () => { timers.forEach(clearTimeout); stops.forEach(clearTimeout); };
  }, [reduceMotion, value, time, delay]);
  return <View accessible={false} style={styles.reel}>{digits.map((digit, order) =>
    <Wheel key={order} digit={digit} order={order} delay={delay} style={style} height={height} still={reduceMotion} />)}</View>;
}

function Wheel({ digit, order, delay, style, height, still }: { digit: number; order: number; delay: number; style: StyleProp<TextStyle>; height: number; still: boolean }) {
  const [spin] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    if (still) { spin.setValue(1); return; }
    const animation = Animated.timing(spin, { toValue: 1, duration: first + order * later, delay, easing: Easing.out(Easing.back(0.55)), useNativeDriver: native });
    animation.start();
    return () => animation.stop();
  }, [spin, still, delay, order]);
  const end = (order + 1) * 10 + digit; // 뒤 자리일수록 더 많이 돕니다.
  return <View style={{ height, overflow: 'hidden' }}>
    {/* 자리의 폭을 잡아 주는 글자입니다. 돌아가는 숫자는 그 위에 겹칩니다. */}
    <Text style={[style, styles.even, styles.hold]}>{digit}</Text>
    <Animated.View style={[styles.strip, { transform: [{ translateY: spin.interpolate({ inputRange: [0, 1], outputRange: [0, -end * height] }) }] }]}>
      <Text style={[style, styles.even]}>{Array.from({ length: end + 2 }, (_, index) => index % 10).join('\n')}</Text>
    </Animated.View>
  </View>;
}

const styles = StyleSheet.create({
  reel: { flexDirection: 'row' },
  even: { fontVariant: ['tabular-nums'] }, // 도는 동안 숫자 폭이 같아야 흔들리지 않습니다.
  hold: { opacity: 0 },
  strip: { position: 'absolute', left: 0, right: 0, top: 0 },
});
