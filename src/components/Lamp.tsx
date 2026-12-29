import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { haptic } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { useTint } from '../state/Tint';
import { light } from '../theme';

// 이어 온 날의 상징인 등불입니다. "주의 말씀은 내 발에 등이요 내 길에 빛이니이다"(시편 119:105)에서 가져왔습니다(2026-12-30).
// 성경 시대의 기름 등잔 모양이고, 하루를 채울 때마다 불이 하나씩 켜집니다.
const native = Platform.OS !== 'web';
const box = 48;
const body = 'M8 34.5C8 30 13 27.6 19.500 27.6C25.500 27.6 29.500 29.700 34 29.900C38 30.100 42.500 29.300 46 27.900C45.400 33.800 40.500 35.900 36.700 38.100C32.600 40.500 27.500 42.600 20.500 42.600C13 42.600 8 39.200 8 34.500Z';
const handle = 'M10.500 30C5.500 27.700 2.600 30.700 3 33.900C3.400 36.900 6.400 38.700 10 38.100', foot = 'M13.500 43.700H27';
const flame = 'M38 1.500C43 8.500 46.400 12.600 46.400 18.600A8.400 8.400 0 0 1 29.600 18.600C29.600 12.600 33 8.500 38 1.500Z';
const core = 'M38 12.500C40.600 16.200 42.300 18.200 42.300 21.100A4.300 4.300 0 0 1 33.700 21.100C33.700 18.200 35.400 16.200 38 12.500Z';
const fire = { x: 38 / box, y: 27 / box }; // 불꽃의 뿌리. 켜질 때와 흔들릴 때 여기를 붙잡고 움직입니다.
// 크게 보여 줄 때만 그리는 것들: 아래쪽 그늘, 위쪽 가장자리의 빛, 불꽃 가운데 층. 작은 등불에서는 뭉개져서 그리지 않습니다.
const shade = 'M8.5 36.6C10.6 40.4 15.2 42.6 20.5 42.6C27.5 42.6 32.6 40.5 36.7 38.1C40 36.2 44 34.4 45.5 30.6C41.2 34.6 34.6 37.4 27 38.3C19.4 39.2 12.4 38.7 8.500 36.600Z';
const rim = 'M12.4 30.7C14.4 29.6 16.9 29.1 19.5 29.1C24.9 29.1 29.2 31.1 34 31.3C37.4 31.4 40.6 30.9 43.3 30';
const middle = 'M38 8.2C41.6 13.3 44 16.2 44 20.4A6 6 0 0 1 32 20.4C32 16.2 34.4 13.3 38 8.200Z';
const heart = 'M38 14C40.3 17.2 41.8 19 41.8 21.6A3.8 3.8 0 0 1 34.2 21.6C34.2 19 35.7 17.2 38 14Z';
export const lampFire = fire, lampBox = box;

// fine이면 그늘과 가장자리 빛을 더해 크게 봐도 납작해 보이지 않게 합니다. unlit은 꺼진 등잔의 색을 바꿀 때 씁니다.
export function Bowl({ size, lit, fine = false, unlit }: { size: number; lit: boolean; fine?: boolean; unlit?: string }) {
  const tint = useTint(), color = lit ? tint.mainMid : unlit ?? tint.stoneEdge;
  return <Svg width={size} height={size} viewBox={`0 0 ${box} ${box}`}>
    <Path d={handle} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
    <Path d={foot} fill="none" stroke={color} strokeWidth={3.4} strokeLinecap="round" />
    <Path d={body} fill={color} />
    {fine && lit && <Path d={shade} fill={tint.mainDeep} opacity={0.4} />}
    {fine && lit && <Path d={rim} fill="none" stroke={tint.mainEdge} strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />}
  </Svg>;
}
const sheet = (size: number) => ({ width: size, height: size, viewBox: `0 0 ${box} ${box}` });
// 크게 그린 불꽃의 세 층입니다. 인트로에서는 층마다 따로 일렁입니다.
export const FlameOuter = ({ size }: { size: number }) => <Svg {...sheet(size)}>
  <Defs><LinearGradient id="flame" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={light.top} /><Stop offset="1" stopColor={light.low} /></LinearGradient></Defs>
  <Path d={flame} fill="url(#flame)" />
</Svg>;
export const FlameMiddle = ({ size }: { size: number }) => <Svg {...sheet(size)}><Path d={middle} fill={light.mid} /></Svg>;
export const FlameHeart = ({ size }: { size: number }) => <Svg {...sheet(size)}><Path d={heart} fill={light.heart} /></Svg>;
const Flame = ({ size, fine = false }: { size: number; fine?: boolean }) => fine
  ? <View style={{ width: size, height: size }}><FlameOuter size={size} /><View style={StyleSheet.absoluteFill}><FlameMiddle size={size} /></View><View style={StyleSheet.absoluteFill}><FlameHeart size={size} /></View></View>
  : <Svg {...sheet(size)}><Path d={flame} fill={light.flame} /><Path d={core} fill={light.core} /></Svg>;

// 작은 등불입니다. fresh면 delay 뒤에 불이 확 켜집니다.
// unlit을 주면 꺼진 등잔을 그 색으로 그리고, 불꽃이 켜질 자리를 같은 색의 가는 테두리로 비워 둡니다. 길의 칸에서 씁니다.
export function Lamp({ size, lit, fresh = false, delay = 0, unlit }: { size: number; lit: boolean; fresh?: boolean; delay?: number; unlit?: string }) {
  const { reduceMotion } = useAppearance();
  const moves = fresh && lit && !reduceMotion;
  const [fireUp] = useState(() => new Animated.Value(moves ? 0 : 1));
  const [on, setOn] = useState(!moves);
  useEffect(() => {
    if (!moves) return;
    const timer = setTimeout(() => {
      setOn(true); haptic('heart');
      Animated.spring(fireUp, { toValue: 1, stiffness: 240, damping: 8, mass: 0.8, useNativeDriver: native }).start();
    }, delay);
    return () => clearTimeout(timer);
  }, [moves, delay, fireUp]);
  return <View accessible={false} style={{ width: size, height: size }}>
    <Bowl size={size} lit={lit && on} unlit={unlit} />
    {unlit && !(lit && on) && <View style={StyleSheet.absoluteFill}><Svg {...sheet(size)}>
      <Path d={flame} fill="none" stroke={unlit} strokeWidth={2} strokeLinejoin="round" opacity={0.55} />
    </Svg></View>}
    {lit && <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [size * fire.x, size * fire.y, 0], transform: [{ scale: fireUp }] }]}><Flame size={size} /></Animated.View>}
  </View>;
}

const rays = Array.from({ length: 14 }, (_, index) => {
  const angle = index / 14 * Math.PI * 2, near = index % 2 ? 62 : 56, far = index % 2 ? 78 : 92;
  return `M${100 + Math.cos(angle) * near} ${100 + Math.sin(angle) * near}L${100 + Math.cos(angle) * far} ${100 + Math.sin(angle) * far}`;
}).join('');
const embers = Array.from({ length: 9 }, (_, index) => ({ side: ((index * 37) % 17 - 8) / 8, high: 0.7 + (index * 29 % 11) / 22, size: 4 + index % 3 * 1.5, wait: index * 330 }));

// 크게 보여 주는 등불입니다. light면 불씨가 날아와 켜지면서 빛살이 퍼지고, 그 뒤에는 불꽃이 살랑거립니다.
// quiet면 불티를 띄우지 않습니다. 목록처럼 등불 위에 다른 글이 있는 자리에 씁니다.
export function BigLamp({ size, lit, light: lighting = false, delay = 0, quiet = false }: { size: number; lit: boolean; light?: boolean; delay?: number; quiet?: boolean }) {
  const { reduceMotion } = useAppearance();
  const moves = lit && lighting && !reduceMotion;
  const [on, setOn] = useState(lit && !moves);
  const [come] = useState(() => new Animated.Value(moves ? 0 : 1)); // 불씨가 날아오는 만큼
  const [grow] = useState(() => new Animated.Value(moves ? 0 : 1)); // 불꽃이 켜진 만큼
  const [wave] = useState(() => new Animated.Value(moves ? 0 : 1)); // 빛살이 퍼진 만큼
  const [sway] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!moves) return;
    const spark = Animated.timing(come, { toValue: 1, duration: 460, delay, easing: Easing.in(Easing.quad), useNativeDriver: native });
    spark.start();
    const timer = setTimeout(() => {
      setOn(true);
      Animated.spring(grow, { toValue: 1, stiffness: 190, damping: 7, mass: 0.9, useNativeDriver: native }).start();
      Animated.timing(wave, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
    }, delay + 460);
    return () => { clearTimeout(timer); spark.stop(); };
  }, [moves, delay, come, grow, wave]);
  useEffect(() => {
    if (!on || reduceMotion) return;
    const step = (toValue: number, duration: number) => Animated.timing(sway, { toValue, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: native });
    const loop = Animated.loop(Animated.sequence([step(1, 520), step(-0.6, 640), step(0.5, 480), step(0, 560)]));
    loop.start();
    return () => loop.stop();
  }, [on, reduceMotion, sway]);
  const halo = size * 1.7, at = { left: size * fire.x, top: size * 0.4 }; // 빛의 가운데
  const around = (wide: number) => ({ position: 'absolute' as const, left: at.left - wide / 2, top: at.top - wide / 2, width: wide, height: wide });
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
    {lit && <Animated.View style={[around(halo), { opacity: grow.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
      transform: [{ scale: sway.interpolate({ inputRange: [-1, 1], outputRange: [0.97, 1.05] }) }] }]}>
      <Svg width={halo} height={halo}><Defs><RadialGradient id="halo" cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={light.glow} /><Stop offset="0.45" stopColor={light.glow} stopOpacity={0.75} /><Stop offset="1" stopColor={light.glow} stopOpacity={0} />
      </RadialGradient></Defs><Circle cx={halo / 2} cy={halo / 2} r={halo / 2} fill="url(#halo)" /></Svg>
    </Animated.View>}
    {moves && <Animated.View style={[around(halo), { opacity: wave.interpolate({ inputRange: [0, 0.08, 0.5, 1], outputRange: [0, 1, 0.9, 0] }),
      transform: [{ scale: wave.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1.25] }) }, { rotate: wave.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '8deg'] }) }] }]}>
      <Svg width={halo} height={halo} viewBox="0 0 200 200"><Path d={rays} stroke={light.flame} strokeWidth={5} strokeLinecap="round" /></Svg>
    </Animated.View>}
    <Bowl size={size} lit={on} fine />
    {lit && <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [size * fire.x, size * fire.y, 0], opacity: grow.interpolate({ inputRange: [0, 0.1], outputRange: [0, 1], extrapolate: 'clamp' }),
      transform: [{ rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: ['-4deg', '4deg'] }) }, { scaleX: grow },
        { scaleY: Animated.multiply(grow, sway.interpolate({ inputRange: [-1, 1], outputRange: [0.95, 1.07] })) }] }]}><Flame size={size} fine /></Animated.View>}
    {moves && !on && <Animated.View style={[styles.spark, { left: at.left - 7, top: size * fire.y - 12, opacity: come.interpolate({ inputRange: [0, 0.15], outputRange: [0, 1], extrapolate: 'clamp' }),
      transform: [{ translateX: come.interpolate({ inputRange: [0, 1], outputRange: [size * 0.75, 0] }) },
        { translateY: come.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-size * 0.5, -size * 0.62, 0] }) }, { scale: come.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.1] }) }] }]} />}
    {on && !reduceMotion && !quiet && embers.map((ember, index) => <Ember key={index} {...ember} left={at.left} top={size * 0.2} far={size} />)}
  </View>;
}

// 불꽃 위로 작은 불티가 하나씩 떠오릅니다.
function Ember({ side, high, size, wait, left, top, far }: (typeof embers)[number] & { left: number; top: number; far: number }) {
  const [rise] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    const timer = setTimeout(() => {
      loop = Animated.loop(Animated.timing(rise, { toValue: 1, duration: 2900, easing: Easing.out(Easing.quad), useNativeDriver: native }));
      loop.start();
    }, wait);
    return () => { clearTimeout(timer); loop?.stop(); };
  }, [rise, wait]);
  return <Animated.View style={{ position: 'absolute', left: left - size / 2, top, width: size, height: size, borderRadius: size / 2, backgroundColor: light.flame,
    opacity: rise.interpolate({ inputRange: [0, 0.12, 0.6, 1], outputRange: [0, 0.9, 0.5, 0] }),
    transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, -far * high] }) },
      { translateX: rise.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: [0, side * far * 0.18, side * far * 0.12, side * far * 0.3] }) }] }} />;
}

const inRow = (size: number) => size <= 7 ? size : size <= 10 ? 5 : size <= 21 && size % 7 === 0 ? 7 : 10;
// 스스로 정한 목표만큼 등불을 늘어놓고, 이어 온 날만큼 켭니다. 목표가 길면 지금 채우는 열 개만 보여 줍니다.
export function LampBoard({ count, size, fresh = false, delay = 0 }: { count: number; size: number; fresh?: boolean; delay?: number }) {
  const from = size > 30 ? Math.floor(Math.max(0, count - 1) / 10) * 10 : 0, many = Math.min(size - from, size > 30 ? 10 : size), wide = inRow(many);
  const lamp = many <= 7 ? 38 : many <= 14 ? 34 : 26;
  const rows = Array.from({ length: Math.ceil(many / wide) }, (_, row) => Array.from({ length: Math.min(wide, many - row * wide) }, (_, index) => from + row * wide + index));
  return <View accessible={false} style={styles.board}>{rows.map(row => <View key={row[0]} style={styles.row}>
    {row.map(index => <Lamp key={index} size={lamp} lit={index < count} fresh={fresh && index === count - 1} delay={delay} />)}
  </View>)}</View>;
}

const styles = StyleSheet.create({
  spark: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: light.flame },
  board: { alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
});
