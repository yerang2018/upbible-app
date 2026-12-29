import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { stretchOf } from '../domain/praise';
import { useAppearance } from '../state/Appearance';
import { useTint } from '../state/Tint';
import type { DailyPath } from '../state/useDailyPath';
import { colors, motion } from '../theme';
import { AppText as Text } from './AppText';
import { Lamp } from './Lamp';
import { Raised } from './Raised';

const native = Platform.OS !== 'web';

// 이어 온 날 수를 가장 크게 보여 주는 카드입니다. 오늘 칸을 채우기 전에는 아주 옅고, 채우면 진하게 켜집니다.
export function StreakCard({ path, fresh, onPress }: { path: DailyPath; fresh: boolean; onPress: () => void }) {
  const { reduceMotion } = useAppearance();
  const { streak, done, goal, message } = path;
  const tint = useTint();
  const [pop] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!fresh || reduceMotion) return;
    pop.setValue(0);
    const animation = Animated.sequence([Animated.delay(250), Animated.spring(pop, { toValue: 1, stiffness: 260, damping: 12, mass: 0.9, useNativeDriver: native })]);
    animation.start();
    return () => animation.stop();
  }, [fresh, reduceMotion, pop]);
  const tone = done ? 'main' : 'mist', color = tint.mainDeep;
  const stretch = stretchOf(streak, done, goal.days);
  return <Animated.View style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }] }}>
    <Raised tone={tone} radius={24} depth={6} faceStyle={styles.card} onPress={onPress}
      accessibilityLabel={`${streak}일 연속. ${message}. 목표 ${stretch.size}일. 목표 바꾸기`}>
      {/* 카드 안쪽 여백까지 덮도록 한 번 감쌉니다. 바로 넣으면 여백만큼 덜 칠해집니다. */}
      {done && <View pointerEvents="none" style={StyleSheet.absoluteFill}><Svg width="100%" height="100%">
        <Defs><LinearGradient id="lit" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={tint.mainPale} /><Stop offset="1" stopColor={tint.main} />
        </LinearGradient></Defs>
        <Rect width="100%" height="100%" fill="url(#lit)" />
      </Svg></View>}
      <View style={styles.top}>
        <View style={styles.count}>
          <View style={styles.lamp}><Lamp key={fresh ? 'fresh' : 'still'} size={44} lit={done} fresh={fresh} delay={420} /></View>
          <Text style={[styles.number, { color }]}>{streak}</Text>
          <Text style={[styles.unit, { color }]}>일 연속</Text>
        </View>
        <Text style={[styles.goal, { color }]}>목표 {stretch.size}일</Text>
      </View>
      <Text style={[styles.message, { color }]}>{message}</Text>
      <Stretch count={stretch.count} size={stretch.size} lit={done} fresh={fresh} />
    </Raised>
  </Animated.View>;
}

const many = 14; // 이보다 많으면 칸을 나누지 않고 긴 막대 하나로 보여 줍니다.
// 스스로 정한 목표까지 이어 온 날입니다. 방금 채운 칸은 마지막에 차오릅니다.
export function Stretch({ count, size, lit, fresh, delay = 500 }: { count: number; size: number; lit: boolean; fresh: boolean; delay?: number }) {
  const { reduceMotion } = useAppearance();
  const tint = useTint();
  const [grow] = useState(() => new Animated.Value(fresh && !reduceMotion ? 0 : 1));
  useEffect(() => {
    if (!fresh || reduceMotion) return;
    grow.setValue(0);
    const animation = Animated.sequence([Animated.delay(delay), Animated.spring(grow, { toValue: 1, ...motion.settle, useNativeDriver: native })]);
    animation.start();
    return () => animation.stop();
  }, [fresh, reduceMotion, grow, delay]);
  const on = tint.mainStrong, off = lit ? colors.paper : tint.mistEdge;
  if (size > many) return <View accessible={false} style={[styles.piece, styles.whole, { backgroundColor: off }]}>
    <Animated.View style={[styles.full, { width: `${count / size * 100}%`, backgroundColor: on,
      transform: [{ scaleX: grow.interpolate({ inputRange: [0, 1], outputRange: [count > 1 ? (count - 1) / count : 0, 1] }) }] }]} />
  </View>;
  return <View accessible={false} style={styles.pieces}>{Array.from({ length: size }, (_, index) => <View key={index} style={[styles.piece, { backgroundColor: off }]}>
    {index < count && <Animated.View style={[styles.full, { backgroundColor: on }, index === count - 1 && { transform: [{ scaleX: grow }] }]} />}
  </View>)}</View>;
}

const styles = StyleSheet.create({
  card: { alignItems: 'stretch', overflow: 'hidden', paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24, gap: 8 },
  top: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  count: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  lamp: { alignSelf: 'center' },
  number: { fontSize: 68, lineHeight: 84, fontWeight: '800' },
  unit: { fontSize: 22, lineHeight: 30, fontWeight: '800' },
  goal: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  message: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
  pieces: { flexDirection: 'row', gap: 8, height: 8 },
  piece: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  whole: { flex: 0 },
  full: { flex: 1, borderRadius: 4, transformOrigin: 'left' },
});
