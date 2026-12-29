import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, AppState, Easing, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { motto } from '../data/bible';
import { introDue } from '../domain/intro';
import { haptic } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { useReader } from '../state/ReaderState';
import { useTint } from '../state/Tint';
import { colors, motion, serif } from '../theme';
import { AppText as Text } from './AppText';
import { BigLamp } from './Lamp';
import { Pressable } from './Touch';

const litAt = 460; // 불씨가 날아와 등불이 켜지는 때(BigLamp)
const wordsAt = 560, wordGap = 70, wordRise = 380; // 구절이 한 어절씩 떠오릅니다.
const stay = 650; // 다 나온 뒤 읽을 시간
const stillFor = 1500; // '동작 줄이기'에서는 다 켜진 모습을 이만큼만 보여 줍니다.

// 인트로가 화면을 덮고 있는 동안에는 그 아래에서 칭찬 화면 같은 것이 먼저 시작되지 않게 다른 화면이 물어볼 수 있습니다.
let covering = Platform.OS !== 'web';
const watchers = new Set<() => void>();
const watch = (watcher: () => void) => { watchers.add(watcher); return () => { watchers.delete(watcher); }; };
const setCovering = (value: boolean) => { if (covering !== value) { covering = value; watchers.forEach(watcher => watcher()); } };
export const useIntroCovering = () => useSyncExternalStore(watch, () => covering);

// 앱을 켤 때마다 등불이 켜지고 상징 구절이 떠오른 뒤 저절로 앱을 엽니다(2026-12-30 예랑님 요청). 누르면 바로 넘어갑니다.
// 켤 때마다 나오므로 2초 남짓으로 짧습니다. 로그인하지 않았으면 로그인 화면이 첫 화면이라 여기서는 비켜 줍니다.
export function Intro() {
  const reader = useReader();
  const { ready: looked } = useAppearance();
  const [show, setShow] = useState<'decide' | 'play' | 'gone'>(Platform.OS === 'web' ? 'gone' : 'decide');
  const known = looked && reader.ready, signedIn = Boolean(reader.userId);
  if (show === 'decide' && known) setShow(signedIn ? 'play' : 'gone');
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

function Playing({ onEnd }: { onEnd: () => void }) {
  const insets = useSafeAreaInsets();
  const { reduceMotion } = useAppearance();
  const tint = useTint();
  const lines = motto.lines.map(line => line.split(' ')), count = lines.flat().length;
  const [rises] = useState(() => Array.from({ length: count + 1 }, () => new Animated.Value(0))); // 어절들과 맨 끝의 '시편 119:105'
  const [cover] = useState(() => new Animated.Value(1));
  const leaving = useRef(false);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  const [leave] = useState(() => () => {
    if (leaving.current) return;
    leaving.current = true;
    Animated.timing(cover, { toValue: 0, duration: motion.base, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => end.current());
  });
  useEffect(() => {
    if (reduceMotion) rises.forEach(rise => rise.setValue(1));
    else Animated.parallel(rises.map((rise, index) => Animated.timing(rise, { toValue: 1, duration: wordRise, delay: wordsAt + index * wordGap + (index === count ? 120 : 0),
      easing: Easing.out(Easing.cubic), useNativeDriver: true }))).start();
    const lit = reduceMotion ? null : setTimeout(() => haptic('heart'), litAt);
    const timer = setTimeout(leave, reduceMotion ? stillFor : wordsAt + count * wordGap + wordRise + stay);
    return () => { clearTimeout(timer); if (lit) clearTimeout(lit); };
  }, [reduceMotion, rises, count, leave]);
  const risen = (index: number) => ({ opacity: rises[index], transform: [{ translateY: rises[index].interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] });
  let order = 0;
  return <Animated.View accessibilityViewIsModal style={[styles.cover, { opacity: cover }]}>
    <Pressable feel="none" accessibilityRole="button" accessibilityLabel={`업바이블. ${motto.text}. ${motto.spoken}. 누르면 바로 시작합니다`} onPress={leave}
      style={[styles.inside, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.middle}>
        <BigLamp size={160} lit light />
        <View style={styles.verse}>
          {lines.map((line, row) => <View key={row} style={styles.line}>
            {line.map((word, index) => { const at = order++; return <Animated.View key={at} style={risen(at)}>
              <Text style={styles.word}>{row === 0 && index === 0 ? '“' : ''}{word}{row === lines.length - 1 && index === line.length - 1 ? '”' : ''}</Text>
            </Animated.View>; })}
          </View>)}
          <Animated.View style={risen(count)}><Text style={styles.place}>{motto.place}</Text></Animated.View>
        </View>
      </View>
      <Text style={[styles.name, { color: tint.mainDeep }]}>업바이블</Text>
    </Pressable>
  </Animated.View>;
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.paper },
  inside: { flex: 1, paddingHorizontal: 24, alignItems: 'center' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  verse: { alignItems: 'center', gap: 8 },
  line: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  word: { color: colors.navy, fontFamily: serif, fontSize: 24, lineHeight: 36 },
  place: { color: colors.muted, fontSize: 14, lineHeight: 22 },
  name: { fontSize: 15, fontWeight: '800' },
});
