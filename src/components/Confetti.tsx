import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';

import { useTint } from '../state/Tint';
import { colors, light as glow } from '../theme';
import type { Tint } from '../theme';

// 축하할 때 화면 양쪽 아래에서 쏘아 올리는 꽃가루입니다. 종이가 팔랑팔랑 뒤집히며 천천히 내려옵니다(2026-12-30 예랑님 요청으로 풍성하게).
// 지금 색을 밝기만 달리해 쓰고, 등불의 빛을 조금 섞습니다.
const shadesOf = (tint: Tint) => [tint.main, tint.mainEdge, tint.mainPale, tint.mainStrong, glow.flame];
const lightsOf = (tint: Tint) => [colors.paper, tint.mainPale, colors.paper, tint.mark, glow.core]; // 색 있는 바탕 위
const life = 3.8, slow = 2.3; // 떨어지는 시간(초), 공기에 느려지는 정도
const moments = Array.from({ length: 16 }, (_, index) => (index / 15) ** 1.7); // 솟는 처음을 더 촘촘히 셈합니다.
const shapes = ['strip', 'square', 'petal', 'dot', 'strip', 'ribbon'] as const;
type Piece = { left: boolean; x: number[]; y: number[]; shape: (typeof shapes)[number]; size: number; color: string; turn: string; flips: number; start: number };

function burst(count: number, width: number, height: number, tints: readonly string[]): Piece[] {
  return Array.from({ length: count }, (_, index) => {
    const left = index % 2 === 0, power = 0.45 + Math.random() * 0.75, angle = (48 + Math.random() * 38) * Math.PI / 180;
    const vx = Math.cos(angle) * power * width * 3.4 * (left ? 1 : -1), vy = -Math.sin(angle) * power * height * 2.1;
    const fall = height * (0.62 + Math.random() * 0.34), sway = 10 + Math.random() * 22, pace = 3 + Math.random() * 3, phase = Math.random() * 6;
    const slowed = (t: number) => (1 - Math.exp(-slow * t)) / slow;
    return {
      left, shape: shapes[index % shapes.length], size: 8 + Math.random() * 7, color: tints[index % tints.length],
      x: moments.map(part => { const t = part * life; return vx * slowed(t) + Math.sin(t * pace + phase) * sway * Math.min(1, t); }),
      y: moments.map(part => { const t = part * life; return vy * slowed(t) + fall * (t - slowed(t)); }),
      turn: `${Math.round((Math.random() - 0.5) * 900)}deg`, flips: 3 + Math.floor(Math.random() * 5), start: Math.random() * 180,
    };
  });
}
const frameOf = (shape: Piece['shape'], size: number) => shape === 'dot' ? { width: size * 0.8, height: size * 0.8, borderRadius: size }
  : shape === 'petal' ? { width: size * 1.1, height: size * 1.1, borderTopLeftRadius: size, borderBottomRightRadius: size, borderTopRightRadius: 2, borderBottomLeftRadius: 2 }
    : shape === 'ribbon' ? { width: size * 0.42, height: size * 3, borderRadius: size } : shape === 'square' ? { width: size, height: size, borderRadius: 2 } : { width: size * 0.7, height: size * 1.7, borderRadius: 2 };

export function Confetti({ count = 80, delay = 0, light = false }: { count?: number; delay?: number; light?: boolean }) {
  const { width, height } = useWindowDimensions();
  const tint = useTint();
  const [pieces] = useState(() => burst(count, width, height, (light ? lightsOf : shadesOf)(tint)));
  const [time] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(time, { toValue: 1, duration: life * 1000, delay, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' });
    animation.start();
    return () => animation.stop();
  }, [time, delay]);
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    {pieces.map((piece, index) => <Animated.View key={index} style={[frameOf(piece.shape, piece.size), { position: 'absolute', [piece.left ? 'left' : 'right']: -16, top: height * 0.78, backgroundColor: piece.color,
      opacity: time.interpolate({ inputRange: [0, 0.01, 0.78, 1], outputRange: [0, 1, 1, 0] }),
      transform: [{ translateX: time.interpolate({ inputRange: moments, outputRange: piece.x }) },
        { translateY: time.interpolate({ inputRange: moments, outputRange: piece.y }) },
        { rotate: time.interpolate({ inputRange: [0, 1], outputRange: ['0deg', piece.turn] }) },
        { rotateX: time.interpolate({ inputRange: [0, 1], outputRange: [`${piece.start}deg`, `${piece.start + piece.flips * 360}deg`] }) }] }]} />)}
  </View>;
}
