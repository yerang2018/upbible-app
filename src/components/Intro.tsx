import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { introDue } from '../domain/intro';
import { dateKeyOf } from '../domain/reading-log';
import { useAppearance } from '../state/Appearance';
import { useReader } from '../state/ReaderState';
import { colors, motion } from '../theme';
import { GrowingPath, grownAfter } from './GrowingPath';
import { Pressable } from './Touch';
import { Brand, Slogan } from './Welcome';

const key = 'upbible:intro-seen:v1'; // 마지막으로 끝까지 보았거나 눌러서 넘긴 날
const stay = 1100; // 소개가 다 나온 뒤 읽을 시간
const stillFor = 1500; // '동작 줄이기'에서는 다 자란 길을 이만큼만 보여 줍니다.

// 로그인되어 있어도 하루에 처음 켤 때는 길이 자라나는 인트로를 보여 준 뒤 저절로 앱을 엽니다. 누르면 바로 넘어갑니다.
// 로그인하지 않았으면 같은 그림이 로그인 화면에 나오므로 여기서는 비켜 줍니다.
export function Intro() {
  const reader = useReader();
  const { ready: looked } = useAppearance();
  const [seen, setSeen] = useState<string | null | undefined>(undefined); // 아직 못 읽었으면 undefined
  const [show, setShow] = useState<'decide' | 'play' | 'gone'>(Platform.OS === 'web' ? 'gone' : 'decide');
  const known = looked && reader.ready && seen !== undefined, signedIn = Boolean(reader.userId);
  useEffect(() => { AsyncStorage.getItem(key).then(setSeen, () => setSeen(null)); }, []);
  if (show === 'decide' && known) setShow(signedIn && introDue(seen, dateKeyOf(new Date()), null) ? 'play' : 'gone');

  // 도중에 앱을 나갔으면 적지 않아 다음에 켤 때 다시 나옵니다. 로그인 화면에서 본 것도 오늘 본 것으로 적습니다.
  const mark = useCallback(() => {
    const today = dateKeyOf(new Date());
    void AsyncStorage.setItem(key, today).catch(() => {}).then(() => setSeen(today));
  }, []);
  const onLogin = Platform.OS !== 'web' && known && !signedIn;
  useEffect(() => { if (onLogin) mark(); }, [onLogin, mark]);

  // 앱을 끄지 않고 다음 날 다시 연 때에도 보여 줍니다.
  const left = useRef<number | null>(null);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background') left.current = Date.now();
      if (state !== 'active' || left.current === null) return;
      const away = Date.now() - left.current;
      left.current = null;
      if (Platform.OS !== 'web' && known && signedIn && introDue(seen, dateKeyOf(new Date()), away)) setShow('play');
    });
    return () => subscription.remove();
  }, [known, signedIn, seen]);

  if (show === 'gone') return null;
  return show === 'play' ? <Playing onEnd={() => { mark(); setShow('gone'); }} /> : <View style={styles.cover} />;
}

function Playing({ onEnd }: { onEnd: () => void }) {
  const insets = useSafeAreaInsets();
  const { reduceMotion } = useAppearance();
  const [words] = useState(() => new Animated.Value(0));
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
    if (reduceMotion) words.setValue(1);
    else Animated.timing(words, { toValue: 1, duration: motion.enter, delay: grownAfter - 400, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const timer = setTimeout(leave, reduceMotion ? stillFor : grownAfter + stay);
    return () => clearTimeout(timer);
  }, [reduceMotion, words, leave]);
  return <Animated.View accessibilityViewIsModal style={[styles.cover, { opacity: cover }]}>
    <Pressable feel="none" accessibilityRole="button" accessibilityLabel="업바이블. 하루 5분, 말씀이 쌓입니다. 누르면 바로 시작합니다" onPress={leave}
      style={[styles.inside, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 72 }]}>
      <Brand />
      <GrowingPath still={reduceMotion} />
      <Animated.View style={{ opacity: words, transform: [{ translateY: words.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}><Slogan /></Animated.View>
    </Pressable>
  </Animated.View>;
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.paper },
  inside: { flex: 1, paddingHorizontal: 24 },
});
