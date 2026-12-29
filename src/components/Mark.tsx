import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useAppearance } from '../state/Appearance';
import { verdicts } from '../theme';

const Stroke = Animated.createAnimatedComponent(Path);
const long = 132; // 가장 긴 획보다 조금 긴 값
const ring = 'M24 6A18 18 0 1 1 23.99 6', cross = ['M9 9L39 39', 'M39 9L9 39'];

// 맞으면 동그라미, 틀리면 X를 채점하듯 그립니다. still이면 다 그린 모양입니다.
export function Mark({ good, size, still = false }: { good: boolean; size: number; still?: boolean }) {
  const { reduceMotion } = useAppearance();
  const moves = !still && !reduceMotion;
  const [draw] = useState(() => new Animated.Value(moves ? 0 : 1));
  useEffect(() => {
    if (!moves) return;
    // 획이 그려지는 값은 아이폰이 직접 움직일 수 없어 앱에서 움직입니다.
    const animation = Animated.timing(draw, { toValue: 1, duration: good ? 460 : 380, delay: 80, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [draw, good, moves]);
  const line = { fill: 'none', stroke: verdicts[good ? 'right' : 'wrong'].strong, strokeWidth: 8, strokeLinecap: 'round' as const, strokeDasharray: [long, long] };
  const from = (start: number, end: number) => draw.interpolate({ inputRange: [start, end], outputRange: [long, 0], extrapolate: 'clamp' });
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width={size} height={size} viewBox="0 0 48 48">
      {good ? <Stroke d={ring} {...line} strokeDashoffset={from(0, 1)} />
        : cross.map((path, index) => <Stroke key={path} d={path} {...line} strokeDashoffset={from(index * 0.5, 0.5 + index * 0.5)} />)}
    </Svg>
  </View>;
}
