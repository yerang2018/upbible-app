import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren, ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useAppearance } from '../state/Appearance';
import { colors, motion, serif } from '../theme';
import { AppText as Text } from './AppText';

const native = Platform.OS !== 'web';
const soft = Easing.out(Easing.cubic);

// 화면이 보일 때 지난 값에서 새 값까지 올라갑니다. 값이 그대로면 다시 움직이지 않습니다.
function useCountTo(value: number) {
  const { reduceMotion } = useAppearance();
  const [shown, setShown] = useState(0);
  const [count] = useState(() => new Animated.Value(0));
  useFocusEffect(useCallback(() => {
    const listener = count.addListener(state => setShown(state.value));
    if (reduceMotion) count.setValue(value);
    else Animated.timing(count, { toValue: value, duration: motion.sweep, easing: soft, useNativeDriver: false }).start();
    return () => { count.stopAnimation(); count.removeListener(listener); };
  }, [count, value, reduceMotion]));
  return shown;
}

export function CountUp({ value }: { value: number }) {
  return <>{Math.round(useCountTo(value))}</>;
}

// 가는 반원 하나로 진도를 보여 줍니다. 꼭대기의 작은 십자가까지 한 붓으로 그린 예배당 지붕 모양입니다.
const arcWidth = 240, arcLine = 4, arcTop = 34, radius = (arcWidth - arcLine) / 2, middle = arcWidth / 2;
const arcBase = arcTop + radius, arcHeight = arcBase + arcLine / 2, half = Math.PI * radius;
const arc = `M ${arcLine / 2} ${arcBase} A ${radius} ${radius} 0 0 1 ${arcWidth - arcLine / 2} ${arcBase}`;
export function ProgressArc({ percent, label, title }: { percent: number; label: string; title: ReactNode }) {
  const shown = useCountTo(percent);
  return <View style={styles.arc} accessible accessibilityRole="progressbar" accessibilityLabel={label}
    accessibilityValue={{ min: 0, max: 100, now: Math.floor(percent), text: `${percent}%` }}>
    <Svg width={arcWidth} height={arcHeight} style={StyleSheet.absoluteFill}>
      <Path d={`M ${middle} 2 V 24 M ${middle - 7} 9 H ${middle + 7}`} stroke={colors.navy} strokeWidth={1.5} strokeLinecap="round" />
      <Path d={arc} fill="none" stroke={colors.line} strokeWidth={arcLine} strokeLinecap="round" />
      {shown > 0 && <Path d={arc} fill="none" stroke={colors.navy} strokeWidth={arcLine} strokeLinecap="round"
        strokeDasharray={[half * Math.min(100, shown) / 100, half * 2]} />}
    </Svg>
    <Text style={styles.arcTitle}>{title}</Text>
    <Text style={styles.arcNumber}>{shown === percent ? percent : Math.floor(shown)}%</Text>
  </View>;
}

// 화면을 처음 열 때 위에서부터 차례로 나타납니다. 다시 돌아왔을 때는 반복하지 않습니다.
export function Appear({ order, step = 60, children }: PropsWithChildren<{ order: number; step?: number }>) {
  const { reduceMotion } = useAppearance();
  const [enter] = useState(() => new Animated.Value(0));
  const done = useRef(false);
  useFocusEffect(useCallback(() => {
    if (done.current) return;
    if (reduceMotion) { enter.setValue(1); return; }
    const animation = Animated.timing(enter, { toValue: 1, duration: motion.enter, delay: order * step, easing: soft, useNativeDriver: native });
    animation.start(({ finished }) => { if (finished) done.current = true; });
    return () => animation.stop();
  }, [enter, order, step, reduceMotion]));
  return <Animated.View style={{ opacity: enter,
    transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [reduceMotion ? 0 : 14, 0] }) }] }}>{children}</Animated.View>;
}

// 소리가 나오는 동안에만 움직이는 막대입니다.
const bars = [0.45, 1, 0.65];
export function SoundBars({ moving }: { moving: boolean }) {
  const { reduceMotion } = useAppearance();
  const [wave] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!moving || reduceMotion) { wave.setValue(0); return; }
    const beat = { duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: native };
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(wave, { toValue: 1, ...beat }), Animated.timing(wave, { toValue: 0, ...beat }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [wave, moving, reduceMotion]);
  return <View accessible={false} style={styles.bars}>{bars.map((tall, index) => <Animated.View key={index}
    style={[styles.bar, { transform: [{ scaleY: wave.interpolate({ inputRange: [0, 1], outputRange: [tall, 1.3 - tall] }) }] }]} />)}</View>;
}

const styles = StyleSheet.create({
  arc: { width: arcWidth, height: arcHeight, alignItems: 'center', justifyContent: 'flex-end' },
  arcTitle: { color: colors.muted, fontSize: 14 },
  arcNumber: { color: colors.navy, fontFamily: serif, fontSize: 52, lineHeight: 62 },
  bars: { height: 12, width: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: { width: 3, height: 12, borderRadius: 1.5, backgroundColor: colors.navy },
});
