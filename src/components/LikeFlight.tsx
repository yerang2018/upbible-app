import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { haptic } from '../services/haptics';
import { useTint } from '../state/Tint';
import { LineIcon } from './LineIcon';

const native = Platform.OS !== 'web';
const big = 104, small = 26, ringSize = 44;
const pop = 280; // 하트가 가운데에서 뿅 튀어나와 보이는 시간
const steps = [0, 0.2, 0.4, 0.6, 0.8, 1];
const late = (part: number) => part ** 2.4, early = (part: number) => 1 - (1 - part) ** 2.4; // 한쪽은 늦게, 한쪽은 먼저 움직여 길이 휘어집니다.
const sparks = Array.from({ length: 9 }, (_, index) => {
  const angle = (index / 9) * Math.PI * 2 - Math.PI / 2 + (index % 2 ? 0.25 : -0.1), far = index % 2 ? 118 : 86;
  return { x: Math.cos(angle) * far, y: Math.sin(angle) * far, size: index % 3 === 0 ? 22 : index % 3 === 1 ? 16 : 12, turn: `${index % 2 ? 24 : -18}deg` };
});
const dots = Array.from({ length: 7 }, (_, index) => { const angle = (index / 7) * Math.PI * 2; return { x: Math.cos(angle) * 34, y: Math.sin(angle) * 34 }; });

export type Spot = { x: number; y: number }; // 말씀 한 장 안의 자리

// 좋아요의 움직임입니다(2026-12-30 예랑님 요청).
// 본문을 두 번 눌러 켜면 가운데에 하트가 뿅 나타났다가 좋아요 버튼으로 쏙 빨려 들어가고,
// 두 번 눌러 끄면 버튼에서 하트가 빠져나와 가운데로 날아와 톡 터지며 사라집니다.
// 버튼을 직접 눌러 켜면 버튼 둘레로 고리와 점이 퍼집니다.
// 진동은 하트가 버튼에 들어가는 순간과 버튼에서 빠지는 순간에 한 번씩만 울립니다.
export function useLikeFlight(center: Spot, icon: Spot, still: boolean, onLand: () => void) {
  const tint = useTint();
  const [mode, setMode] = useState<'in' | 'out' | null>(null);
  const [show] = useState(() => new Animated.Value(0)); // 0 없음, 1 가운데에 다 보임, 2 터져서 사라짐
  const [move] = useState(() => new Animated.Value(0)); // 0 가운데, 1 좋아요 버튼
  const [spray] = useState(() => new Animated.Value(0)); // 가운데에서 흩어지는 작은 하트
  const [ring] = useState(() => new Animated.Value(0)); // 버튼 둘레로 퍼지는 고리와 점
  useEffect(() => () => { [show, move, spray, ring].forEach(value => value.stopAnimation()); }, [show, move, spray, ring]);
  const timing = (value: Animated.Value, toValue: number, duration: number, easing = Easing.out(Easing.cubic)) => Animated.timing(value, { toValue, duration, easing, useNativeDriver: native });
  const burst = () => { ring.stopAnimation(); ring.setValue(0); timing(ring, 1, 520).start(); };
  const stop = () => { [show, move, spray].forEach(value => value.stopAnimation()); };

  // 본문을 두 번 눌러 켰을 때
  const flyIn = () => {
    if (still) { haptic('heart'); onLand(); return; }
    stop(); show.setValue(0); move.setValue(0); spray.setValue(0); setMode('in');
    // 뿅 튀어나오는 용수철은 따로 돌립니다. 용수철이 다 멎기를 기다리면 하트가 가운데에 1초 가까이 머뭅니다.
    Animated.spring(show, { toValue: 1, stiffness: 380, damping: 11, mass: 0.7, useNativeDriver: native }).start();
    timing(spray, 1, 560).start();
    Animated.sequence([Animated.delay(pop), timing(move, 1, 320, Easing.in(Easing.quad))]).start(({ finished }) => {
      if (!finished) return;
      setMode(null); show.setValue(0); haptic('heart'); onLand(); burst();
    });
  };
  // 본문을 두 번 눌러 껐을 때
  const flyOut = () => {
    haptic('heart');
    if (still) return;
    stop(); show.setValue(1); move.setValue(1); spray.setValue(0); setMode('out');
    Animated.sequence([
      timing(move, 0, 340, Easing.out(Easing.back(1.4))),
      Animated.delay(60),
    ]).start(({ finished }) => {
      if (!finished) return;
      Animated.parallel([timing(show, 2, 300), timing(spray, 1, 420)]).start(({ finished: gone }) => { if (gone) { setMode(null); show.setValue(0); } });
    });
  };
  // 버튼을 직접 눌러 켰을 때
  const tapOn = () => { haptic('heart'); onLand(); if (!still) burst(); };

  const dx = icon.x - center.x, dy = icon.y - center.y;
  const layer: ReactNode = <>
    {mode !== null && <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      {sparks.map((spark, index) => <Animated.View key={index} style={{ position: 'absolute', left: center.x - spark.size / 2, top: center.y - spark.size / 2,
        opacity: spray.interpolate({ inputRange: [0, 0.12, 0.7, 1], outputRange: [0, 1, 0.8, 0] }),
        transform: [{ translateX: spray.interpolate({ inputRange: [0, 1], outputRange: [0, spark.x] }) },
          { translateY: spray.interpolate({ inputRange: [0, 1], outputRange: [0, spark.y + (mode === 'out' ? 46 : -10)] }) }, // 끌 때는 아래로 떨어집니다.
          { rotate: spark.turn }, { scale: spray.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0.3, 1, 0.4] }) }] }}>
        <LineIcon name="heart" size={spark.size} filled={mode === 'in'} color={index % 2 ? tint.mainStrong : tint.mainEdge} />
      </Animated.View>)}
      <Animated.View style={{ position: 'absolute', left: center.x - big / 2, top: center.y - big / 2,
        opacity: show.interpolate({ inputRange: [0, 0.2, 1, 2], outputRange: [0, 1, 1, 0] }),
        transform: [{ translateX: move.interpolate({ inputRange: steps, outputRange: steps.map(part => late(part) * dx) }) },
          { translateY: move.interpolate({ inputRange: steps, outputRange: steps.map(part => early(part) * dy) }) },
          { rotate: move.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '16deg', '0deg'] }) },
          { scale: Animated.multiply(show.interpolate({ inputRange: [0, 1, 2], outputRange: [0.2, 1, 1.5] }), move.interpolate({ inputRange: [0, 1], outputRange: [1, small / big] })) }] }}>
        <LineIcon name="heart" size={big} filled />
      </Animated.View>
    </View>}
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.landing, { left: icon.x - ringSize / 2, top: icon.y - ringSize / 2 }]}>
      <Animated.View style={[styles.ring, { borderColor: tint.mainStrong, opacity: ring.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.7, 0] }),
        transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.9] }) }] }]} />
      {dots.map((dot, index) => <Animated.View key={index} style={[styles.dot, { backgroundColor: index % 2 ? tint.mainStrong : tint.mainEdge,
        opacity: ring.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [0, 1, 1, 0] }),
        transform: [{ translateX: ring.interpolate({ inputRange: [0, 1], outputRange: [dot.x * 0.3, dot.x] }) },
          { translateY: ring.interpolate({ inputRange: [0, 1], outputRange: [dot.y * 0.3, dot.y] }) }, { scale: ring.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.4, 1, 0.3] }) }] }]} />)}
    </View>
  </>;
  // arriving: 하트가 날아오는 동안에는 버튼의 하트를 아직 채우지 않습니다.
  return { flyIn, flyOut, tapOn, layer, arriving: mode === 'in' };
}

const styles = StyleSheet.create({
  landing: { position: 'absolute', width: ringSize, height: ringSize, alignItems: 'center', justifyContent: 'center', zIndex: 4 },
  ring: { position: 'absolute', width: ringSize, height: ringSize, borderRadius: ringSize / 2, borderWidth: 3 },
  dot: { position: 'absolute', width: 6, height: 6, borderRadius: 3 },
});
