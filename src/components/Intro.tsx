import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, AppState, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { motto } from '../data/bible';
import { introDue } from '../domain/intro';
import { haptic } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { useDailyReading } from '../state/DailyReading';
import { useReader } from '../state/ReaderState';
import { useTint } from '../state/Tint';
import { colors, light, serif } from '../theme';
import { AppText as Text } from './AppText';
import { Bowl, FlameHeart, FlameMiddle, FlameOuter, lampBox, lampFire } from './Lamp';
import { Pressable } from './Touch';

const native = Platform.OS !== 'web';
// 인트로의 시간표(ms)입니다. 모든 것이 같은 감속 곡선으로 '빠르게 나와 천천히 멈추고', 나갈 때는 '천천히 떠나 빠르게 사라집니다'.
const glide = Easing.bezier(0.16, 1, 0.3, 1), hurry = Easing.bezier(0.5, 0, 0.75, 0);
const at = { bowl: 0, shade: 120, name: 260, spark: 430, fire: 540, glow: 560, pool: 640, line: 700, lineGap: 120, rule: 1300, place: 1400, leave: 2380 };
const stillFor = 1500; // '동작 줄이기'에서는 다 켜진 모습을 이만큼만 보여 줍니다.
const lamp = 120;
const root = { x: lamp * lampFire.x, y: lamp * lampFire.y }, glowAt = { x: root.x, y: root.y - lamp * 9.5 / lampBox }; // 불꽃의 뿌리와 한가운데
// 불꽃에서 멀어질수록 넓고 옅어지는 빛 세 겹입니다. 한 겹만 쓰면 색칠한 동그라미처럼 보입니다.
const glows = [{ wide: lamp * 3, color: light.glow, strong: 0.36 }, { wide: lamp * 1.73, color: light.warm, strong: 0.46 }, { wide: lamp * 0.77, color: light.halo, strong: 0.6 }];
const around = (x: number, y: number, wide: number, high = wide) => ({ position: 'absolute' as const, left: x - wide / 2, top: y - high / 2, width: wide, height: high });

// 인트로가 화면을 덮고 있는 동안에는 그 아래에서 칭찬 화면 같은 것이 먼저 시작되지 않게 다른 화면이 물어볼 수 있습니다.
let covering = Platform.OS !== 'web';
const watchers = new Set<() => void>();
const watch = (watcher: () => void) => { watchers.add(watcher); return () => { watchers.delete(watcher); }; };
const setCovering = (value: boolean) => { if (covering !== value) { covering = value; watchers.forEach(watcher => watcher()); } };
export const useIntroCovering = () => useSyncExternalStore(watch, () => covering);

// 앱을 켤 때마다 등불이 켜지고 상징 구절이 떠오른 뒤 저절로 앱을 엽니다(2026-12-30 예랑님 요청). 누르면 바로 넘어갑니다.
// 켤 때마다 나오므로 3초를 넘기지 않습니다. 로그인하지 않았으면 로그인 화면이 첫 화면이라 여기서는 비켜 줍니다.
export function Intro() {
  const reader = useReader();
  const { ready: looked } = useAppearance();
  const daily = useDailyReading();
  const [show, setShow] = useState<'decide' | 'play' | 'gone'>(Platform.OS === 'web' ? 'gone' : 'decide');
  const known = looked && reader.ready, signedIn = Boolean(reader.userId);
  // 로그인한 사람은 길 화면까지 준비된 뒤에 시작합니다. 먼저 시작하면 길을 그리는 동안 인트로가 끊깁니다.
  if (show === 'decide' && known && (!signedIn || daily.ready)) setShow(signedIn ? 'play' : 'gone');
  useEffect(() => { setCovering(show !== 'gone'); }, [show]);

  // 앱을 끄지 않고 오래 있다가 다시 연 때에도 보여 줍니다.
  const left = useRef<number | null>(null);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background') left.current = Date.now();
      if (state !== 'active' || left.current === null) return;
      const away = Date.now() - left.current;
      left.current = null;
      if (Platform.OS !== 'web' && known && signedIn && introDue(away)) setShow('play');
    });
    return () => subscription.remove();
  }, [known, signedIn]);

  if (show === 'gone') return null;
  return show === 'play' ? <Playing onEnd={() => setShow('gone')} /> : <View style={styles.cover} />;
}

// 바닥에 깔리는 그늘이나 빛입니다. 가운데가 진하고 가장자리로 갈수록 사라지는 납작한 타원입니다.
function Floor({ wide, high, color, strong }: { wide: number; high: number; color: string; strong: number }) {
  return <Svg width={wide} height={high}>
    <Defs><RadialGradient id="floor" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={color} stopOpacity={strong} /><Stop offset="1" stopColor={color} stopOpacity={0} /></RadialGradient></Defs>
    <Ellipse cx={wide / 2} cy={high / 2} rx={wide / 2} ry={high / 2} fill="url(#floor)" />
  </Svg>;
}
const Glow = ({ wide, color, strong }: (typeof glows)[number]) => <Svg width={wide} height={wide}>
  <Defs><RadialGradient id="glow" cx="50%" cy="50%" r="50%">
    <Stop offset="0" stopColor={color} stopOpacity={strong} /><Stop offset="0.36" stopColor={color} stopOpacity={strong * 0.42} /><Stop offset="0.72" stopColor={color} stopOpacity={0} />
  </RadialGradient></Defs>
  <Circle cx={wide / 2} cy={wide / 2} r={wide / 2} fill="url(#glow)" />
</Svg>;
// 불빛을 받아 밝아지는 등잔 부리의 가장자리
const lip = 'M33.6 31.3C37.2 31.5 40.6 30.9 43.4 30';

type Moves = ReturnType<typeof makeMoves>;
const makeMoves = (still: boolean, rows: number) => {
  const value = () => new Animated.Value(still ? 1 : 0), rest = () => new Animated.Value(0);
  return { bowl: value(), shade: value(), name: value(), spark: rest(), fire: value(), glows: glows.map(value), pool: value(),
    lines: Array.from({ length: rows }, value), rule: value(), place: value(), slow: rest(), fast: rest(),
    outs: Array.from({ length: rows }, rest), fade: new Animated.Value(1), cover: new Animated.Value(1) };
};

// 등잔이 내려앉고, 심지에 불씨가 맺혔다가 불꽃으로 자라고, 빛이 세 겹으로 번집니다. 그 뒤로는 불꽃이 층마다 따로 일렁입니다.
function Lantern({ moves }: { moves: Moves }) {
  const { bowl, shade, spark, fire, pool, slow, fast } = moves;
  const cast = { wide: lamp * 0.71, high: lamp * 0.08 }, lit = { wide: lamp * 1.04, high: lamp * 0.125 };
  const breath = fast.interpolate({ inputRange: [-1, 1], outputRange: [0.985, 1.02] });
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.lamp}>
    {glows.map((glow, index) => <Animated.View key={index} style={[around(glowAt.x, glowAt.y, glow.wide), {
      opacity: moves.glows[index].interpolate({ inputRange: [0, 0.5], outputRange: [0, 1], extrapolate: 'clamp' }),
      transform: [{ scale: Animated.multiply(moves.glows[index].interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }), breath) }] }]}><Glow {...glow} /></Animated.View>)}
    <Animated.View style={[around(lamp * 21 / lampBox, lamp * 46.2 / lampBox, cast.wide, cast.high), {
      opacity: Animated.multiply(shade, pool.interpolate({ inputRange: [0, 1], outputRange: [1, 0.25] })),
      transform: [{ scaleX: shade.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }] }]}><Floor {...cast} color={colors.navy} strong={0.16} /></Animated.View>
    <Animated.View style={[around(lamp * 25 / lampBox, lamp * 46.4 / lampBox, lit.wide, lit.high), {
      opacity: pool, transform: [{ scaleX: pool.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}><Floor {...lit} color={light.top} strong={0.5} /></Animated.View>
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: bowl.interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], extrapolate: 'clamp' }),
      transform: [{ translateY: bowl.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }, { scale: bowl.interpolate({ inputRange: [0, 1], outputRange: [0.965, 1] }) }] }]}>
      <Bowl size={lamp} lit fine />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fire.interpolate({ inputRange: [0, 1], outputRange: [0, 0.9], extrapolate: 'clamp' }) }]}>
        <Svg width={lamp} height={lamp} viewBox={`0 0 ${lampBox} ${lampBox}`}><Path d={lip} fill="none" stroke={light.mid} strokeWidth={1.1} strokeLinecap="round" /></Svg>
      </Animated.View>
    </Animated.View>
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [root.x, root.y, 0], opacity: fire.interpolate({ inputRange: [0, 0.08], outputRange: [0, 1], extrapolate: 'clamp' }),
      transform: [{ rotate: slow.interpolate({ inputRange: [-1, 1], outputRange: ['-2.4deg', '2.4deg'] }) }, { scaleX: fire.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
        { scaleY: Animated.multiply(fire, fast.interpolate({ inputRange: [-1, 1], outputRange: [0.955, 1.05] })) }] }]}>
      <FlameOuter size={lamp} />
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: slow.interpolate({ inputRange: [-1, 1], outputRange: [-0.6, 0.6] }) }, { translateY: fast.interpolate({ inputRange: [-1, 1], outputRange: [0.9, -0.9] }) }] }]}><FlameMiddle size={lamp} /></Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: slow.interpolate({ inputRange: [-1, 1], outputRange: [-1.1, 1.1] }) }] }]}><FlameHeart size={lamp} /></Animated.View>
    </Animated.View>
    <Animated.View style={[around(root.x, root.y - 3, 6), styles.spark, { backgroundColor: light.top,
      opacity: Animated.multiply(spark.interpolate({ inputRange: [0, 0.2], outputRange: [0, 1], extrapolate: 'clamp' }), fire.interpolate({ inputRange: [0, 0.2], outputRange: [1, 0], extrapolate: 'clamp' })),
      transform: [{ scale: spark.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1.25, 1] }) }] }]} />
  </View>;
}

function Playing({ onEnd }: { onEnd: () => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { reduceMotion: still } = useAppearance();
  const tint = useTint();
  const lines = motto.lines, last = lines.length - 1;
  const type = width < 360 ? 27 : 31, tall = Math.round(type * 1.52), sized = { fontSize: type, lineHeight: tall };
  const [moves] = useState(() => makeMoves(still, lines.length));
  const [drawn] = useState(() => new Animated.Value(0)); // 화면이 실제로 그려지기 시작했는지 알아보는 값
  const leaving = useRef(false);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  // 구절이 한 줄씩 위로 빠져나가고, 등불이 옅어진 뒤 앱이 드러납니다. '동작 줄이기'에서는 조용히 옅어지기만 합니다.
  const [leave] = useState(() => () => {
    if (leaving.current) return;
    leaving.current = true;
    const cover = Animated.timing(moves.cover, { toValue: 0, duration: 280, delay: still ? 0 : 170, easing: Easing.out(Easing.quad), useNativeDriver: native });
    (still ? cover : Animated.parallel([
      ...moves.outs.map((out, index) => Animated.timing(out, { toValue: 1, duration: 260, delay: index * 45, easing: hurry, useNativeDriver: native })),
      Animated.timing(moves.fade, { toValue: 0, duration: 280, delay: 60, easing: Easing.inOut(Easing.cubic), useNativeDriver: native }), cover,
    ])).start(() => end.current());
  });
  useEffect(() => {
    if (still) { const wait = setTimeout(leave, stillFor); return () => clearTimeout(wait); }
    // 앱이 켜지면서 첫 화면을 그리느라 바쁜 동안 시작하면, 앞부분이 보이지 않은 채 지나가 버립니다.
    // 아주 짧은 움직임 하나를 먼저 보내서, 화면이 실제로 그려지기 시작한 것을 확인한 뒤에 시작합니다.
    let stop = () => {}, begun = false;
    const play = () => {
      const to = (value: Animated.Value, duration: number, delay: number, easing = glide) => Animated.timing(value, { toValue: 1, duration, delay, easing, useNativeDriver: native });
      const entrance = Animated.parallel([
        to(moves.bowl, 560, at.bowl), to(moves.shade, 520, at.shade), to(moves.name, 640, at.name, Easing.out(Easing.quad)), to(moves.spark, 130, at.spark, Easing.out(Easing.quad)),
        // 불꽃은 살짝 넘치게 자랐다가 제 크기로 돌아옵니다. 통통 튀지 않게 한 번만 넘칩니다.
        Animated.sequence([Animated.delay(at.fire), Animated.spring(moves.fire, { toValue: 1, stiffness: 150, damping: 11, mass: 1, useNativeDriver: native })]),
        ...moves.glows.map((glow, index) => to(glow, 1120 - index * 140, at.glow + (glows.length - 1 - index) * 70)),
        to(moves.pool, 760, at.pool),
        ...moves.lines.map((line, index) => to(line, 780, at.line + index * at.lineGap)),
        to(moves.rule, 520, at.rule), to(moves.place, 520, at.place, Easing.out(Easing.cubic)),
      ]);
      entrance.start();
      // 두 박자가 서로 어긋나게 돌아서 같은 흔들림이 되풀이되어 보이지 않습니다.
      const step = (value: Animated.Value, toValue: number, duration: number) => Animated.timing(value, { toValue, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: native });
      const flickers = [
        Animated.loop(Animated.sequence([step(moves.slow, 1, 610), step(moves.slow, -0.7, 730), step(moves.slow, 0.45, 520), step(moves.slow, -1, 680), step(moves.slow, 0, 590)])),
        Animated.loop(Animated.sequence([step(moves.fast, 1, 380), step(moves.fast, -0.5, 450), step(moves.fast, 0.8, 330), step(moves.fast, -1, 470), step(moves.fast, 0, 360)])),
      ];
      const live = setTimeout(() => flickers.forEach(flicker => flicker.start()), at.fire + 260);
      const lit = setTimeout(() => haptic('heart'), at.fire + 40);
      const timer = setTimeout(leave, at.leave);
      return () => { entrance.stop(); flickers.forEach(flicker => flicker.stop()); clearTimeout(live); clearTimeout(lit); clearTimeout(timer); };
    };
    const begin = () => { if (!begun) { begun = true; stop = play(); } };
    const probe = Animated.timing(drawn, { toValue: 1, duration: 16, useNativeDriver: native });
    probe.start(({ finished }) => { if (finished) requestAnimationFrame(begin); });
    const late = setTimeout(begin, 4000); // 확인이 끝내 오지 않을 때만 씁니다. 느린 기기에서 첫 화면을 그리는 데 1초 넘게 걸리기도 해서 넉넉히 둡니다.
    return () => { probe.stop(); clearTimeout(late); stop(); };
  }, [still, moves, drawn, leave]);
  return <Animated.View accessibilityViewIsModal style={[styles.cover, { opacity: moves.cover }]}>
    <Pressable feel="none" accessibilityRole="button" accessibilityLabel={`업바이블. ${motto.text}. ${motto.spoken}. 누르면 바로 시작합니다`} onPress={leave}
      style={[styles.inside, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <Animated.View pointerEvents="none" style={[styles.probe, { opacity: drawn }]} />
      <View style={styles.above} />
      <Animated.View style={{ opacity: moves.fade }}><Lantern moves={moves} /></Animated.View>
      <View style={styles.verse}>
        {lines.map((line, row) => <View key={row} style={[styles.mask, { height: tall }]}>
          <Animated.View style={{ transform: [{ translateY: Animated.add(moves.lines[row].interpolate({ inputRange: [0, 1], outputRange: [tall + 2, 0] }),
            moves.outs[row].interpolate({ inputRange: [0, 1], outputRange: [0, -tall - 2] })) }] }}>
            {row === 0 && <Text style={[styles.word, sized, styles.hang, { left: -type * 0.42 }]}>“</Text>}
            <Text numberOfLines={1} style={[styles.word, sized]}>{line}{row === last ? '”' : ''}</Text>
          </Animated.View>
        </View>)}
      </View>
      <Animated.View style={{ opacity: moves.fade }}>
        <Animated.View style={[styles.rule, { transformOrigin: [0, 0, 0], transform: [{ scaleX: moves.rule }] }]} />
        <Animated.View style={{ opacity: moves.place, transform: [{ translateY: moves.place.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}><Text style={styles.place}>{motto.place}</Text></Animated.View>
      </Animated.View>
      <View style={styles.below} />
      <Animated.View style={{ opacity: Animated.multiply(moves.name, moves.fade) }}><Text style={[styles.name, { color: tint.mainDeep }]}>업바이블</Text></Animated.View>
    </Pressable>
  </Animated.View>;
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.paper },
  inside: { flex: 1, paddingHorizontal: 24 },
  above: { flex: 2 }, below: { flex: 3 }, probe: { position: 'absolute', width: 1, height: 1 },
  lamp: { width: lamp, height: lamp, left: -4 }, // 손잡이의 왼쪽 끝이 글의 시작선에 닿게 합니다.
  spark: { borderRadius: 3 },
  verse: { marginTop: 24 },
  mask: { overflow: 'hidden', marginLeft: -16, paddingLeft: 16 }, // 여는 따옴표가 시작선 바깥에 걸리도록 가림막을 왼쪽으로 넓힙니다.
  word: { color: colors.navy, fontFamily: serif, letterSpacing: -0.6 },
  hang: { position: 'absolute', top: 0 },
  rule: { width: 36, height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.navy, opacity: 0.3, marginTop: 24, marginBottom: 16 },
  place: { color: colors.muted, fontSize: 12, lineHeight: 18, letterSpacing: 1.8 },
  name: { fontSize: 15, fontWeight: '800' },
});
