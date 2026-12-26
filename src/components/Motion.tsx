import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useAppearance } from '../state/Appearance';
import { colors, motion } from '../theme';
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

const ringSize = 88, ringLine = 8, radius = (ringSize - ringLine) / 2, around = 2 * Math.PI * radius;
export function ProgressRing({ percent, label }: { percent: number; label: string }) {
  const shown = useCountTo(percent);
  return <View style={styles.ring} accessible accessibilityRole="progressbar" accessibilityLabel={label}
    accessibilityValue={{ min: 0, max: 100, now: Math.floor(percent), text: `${percent}%` }}>
    <Svg width={ringSize} height={ringSize} style={StyleSheet.absoluteFill}>
      <Circle cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none" stroke={colors.line} strokeWidth={ringLine} />
      {shown > 0 && <Circle cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none" stroke={colors.navy} strokeWidth={ringLine}
        strokeLinecap="round" strokeDasharray={[around * Math.min(100, shown) / 100, around]} transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`} />}
    </Svg>
    <Text style={styles.ringText}>{shown === percent ? percent : Math.floor(shown)}%</Text>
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
  ring: { width: ringSize, height: ringSize, alignItems: 'center', justifyContent: 'center' },
  ringText: { color: colors.navy, fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  bars: { height: 12, width: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: { width: 3, height: 12, borderRadius: 1.5, backgroundColor: colors.navy },
});
