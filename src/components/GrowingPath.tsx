import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { haptic } from '../services/haptics';
import { useTint } from '../state/Tint';
import { AppText as Text } from './AppText';

const native = Platform.OS !== 'web';
const Trail = Animated.createAnimatedComponent(Path);
const board = { width: 284, height: 370 };
const step = 56, lip = 6; // 칸의 지름과 아래로 보이는 두께
// 맨 아래 첫날부터 위로 닷새입니다. 길의 굽이가 칸의 가운데를 지납니다.
const stops = [[80, 326], [176, 259], [119, 191], [204, 124], [142, 59]] as const;
const line = 'M80 326 C80 292 176 292 176 259 C176 225 119 225 119 191 C119 157 204 157 204 124 C204 91 142 91 142 59';
const long = 420; // 길의 실제 길이보다 조금 긴 값. 이만큼 밀어 두었다가 당기면 길이 그려집니다.
export const grownAfter = 1900; // 길이 다 자라는 때. 로그인 화면의 글과 버튼이 이어서 나타납니다.

// 처음 만나는 화면에서 길이 한 칸씩 자라납니다. 하루에 한 칸씩 쌓이는 앱이라는 것을 글보다 먼저 보여 줍니다(2026-12-29 예랑님이 고른 시안).
export function GrowingPath({ still }: { still: boolean }) {
  const tint = useTint();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [draw] = useState(() => new Animated.Value(0));
  const [pops] = useState(() => stops.map(() => new Animated.Value(0)));
  useEffect(() => {
    if (still) { draw.setValue(1); pops.forEach(pop => pop.setValue(1)); return; }
    draw.setValue(0); pops.forEach(pop => pop.setValue(0));
    const animation = Animated.parallel([
      // 선이 그려지는 값은 아이폰이 직접 움직일 수 없어 앱에서 움직입니다.
      Animated.timing(draw, { toValue: 1, duration: 1500, delay: 350, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
      ...pops.map((pop, index) => Animated.sequence([Animated.delay(200 + index * 320),
        Animated.spring(pop, { toValue: 1, stiffness: 320, damping: 13, mass: 0.8, useNativeDriver: native })])),
    ]);
    animation.start();
    // 칸이 튀어나올 때마다 톡, 마지막 칸은 두 번 울립니다.
    const taps = stops.map((_, index) => setTimeout(() => haptic(index === stops.length - 1 ? 'success' : 'press'), 260 + index * 320));
    return () => { animation.stop(); taps.forEach(clearTimeout); };
  }, [still, draw, pops]);
  const across = size.width / board.width, down = size.height / board.height;
  return <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.area}
    onLayout={event => { const { width, height } = event.nativeEvent.layout; setSize({ width, height }); }}>
    {size.height > 0 && <>
      <Svg width={size.width} height={size.height} viewBox={`0 0 ${board.width} ${board.height}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Trail d={line} fill="none" stroke={tint.mainEdge} strokeWidth={5} strokeLinecap="round" strokeDasharray={[long, long]}
          strokeDashoffset={draw.interpolate({ inputRange: [0, 1], outputRange: [long, 0] })} />
      </Svg>
      {stops.map(([x, y], index) => <Animated.View key={index} style={[styles.step, { left: x * across - step / 2, top: y * down - step / 2,
        opacity: pops[index].interpolate({ inputRange: [0, 0.3], outputRange: [0, 1], extrapolate: 'clamp' }),
        transform: [{ translateY: pops[index].interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }, { scale: pops[index] }] }]}>
        <View style={[styles.disc, { top: lip, backgroundColor: tint.mainEdge }]} />
        <View style={[styles.disc, { backgroundColor: tint.main }]}><Text style={[styles.number, { color: tint.mainDeep }]}>{index + 1}</Text></View>
      </Animated.View>)}
    </>}
  </View>;
}

const styles = StyleSheet.create({
  area: { flex: 1, minHeight: 250, width: '100%', maxWidth: 320, alignSelf: 'center' },
  step: { position: 'absolute', width: step, height: step + lip },
  disc: { position: 'absolute', width: step, height: step, borderRadius: step / 2, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 21, lineHeight: 28, fontWeight: '800' },
});
