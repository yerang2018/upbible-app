import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';

import { colors } from '../theme';

// 축하할 때 한 번 터지는 종이 조각입니다. 모두 앱의 초록을 밝기만 달리한 색입니다.
const shades = [colors.main, colors.mainPale, colors.mainEdge, colors.mainStrong];
const lights = [colors.paper, colors.mainPale, colors.paper, colors.mark]; // 초록 바탕 위
const moments = [0, 0.08, 0.18, 0.3, 0.45, 0.6, 0.8, 1];
type Piece = { x: number[]; y: number[]; turn: string; size: number; round: boolean; color: string };

function burst(count: number, width: number, height: number, tints: readonly string[]): Piece[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3, power = 0.35 + Math.random() * 0.65;
    const vx = Math.cos(angle) * power * width * 1.5, vy = Math.sin(angle) * power * height * 1.35;
    return {
      x: moments.map(t => vx * (1 - Math.exp(-2.6 * t)) / 2.6 * 1.6), // 공기에 밀려 점점 느려집니다.
      y: moments.map(t => vy * t + height * 1.45 * t * t),
      turn: `${Math.round((Math.random() - 0.5) * 1600)}deg`, size: 7 + Math.random() * 7, round: index % 4 === 0, color: tints[index % tints.length],
    };
  });
}

export function Confetti({ count = 70, delay = 0, light = false }: { count?: number; delay?: number; light?: boolean }) {
  const { width, height } = useWindowDimensions();
  const [pieces] = useState(() => burst(count, width, height, light ? lights : shades));
  const [time] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(time, { toValue: 1, duration: 2600, delay, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' });
    animation.start();
    return () => animation.stop();
  }, [time, delay]);
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    {pieces.map((piece, index) => <Animated.View key={index} style={{ position: 'absolute', left: width / 2, top: height * 0.36,
      width: piece.size, height: piece.round ? piece.size : piece.size * 1.7, borderRadius: piece.round ? piece.size / 2 : 2, backgroundColor: piece.color,
      opacity: time.interpolate({ inputRange: [0, 0.02, 0.75, 1], outputRange: [0, 1, 1, 0] }),
      transform: [{ translateX: time.interpolate({ inputRange: moments, outputRange: piece.x }) },
        { translateY: time.interpolate({ inputRange: moments, outputRange: piece.y }) },
        { rotate: time.interpolate({ inputRange: [0, 1], outputRange: ['0deg', piece.turn] }) }] }} />)}
  </View>;
}
