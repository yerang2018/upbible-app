import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Animated, AppState, Easing, Platform, StyleSheet, View } from 'react-native';

import { haptic } from '../services/haptics';
import { useDailyReading } from '../state/DailyReading';
import { useTint } from '../state/Tint';
import { colors } from '../theme';
import { Pill } from './Pill';

const restAfter = 120_000; // 한 절에 이만큼 머물면 화면만 켜 둔 것으로 보고 다음 절로 넘길 때까지 멈춥니다.
const saveEvery = 15_000;
const cheerFor = 2400;
const afterFull = 1000; // 목표를 채운 뒤 칭찬 화면이 열릴 때까지는 1초마다 더합니다.

// '읽기'에서 말씀을 읽은 시간을 잽니다. 맨 위 가는 선이 다 차면 오늘 목표를 채운 것입니다.
// 다른 화면으로 가거나 앱을 나가면 멈춥니다.
// 절반을 지날 때와 1분 남았을 때만 짧게 응원합니다.
export function ReadingClock({ verseId, today, pillTop }: { verseId: string; today: string; pillTop: number }) {
  const { ready, goal, addTime, left } = useDailyReading();
  const tint = useTint();
  const [focused, setFocused] = useState(false);
  const [awake, setAwake] = useState(true);
  const [rested, setRested] = useState<string | null>(null);
  const [say, setSay] = useState<string | null>(null);
  const [fill] = useState(() => new Animated.Value(0));
  const seconds = (goal?.minutes ?? 0) * 60;
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => setAwake(state === 'active'));
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (!focused || !awake) return;
    const timer = setTimeout(() => setRested(verseId), restAfter);
    return () => { clearTimeout(timer); setRested(null); };
  }, [verseId, focused, awake]);

  const running = ready && focused && awake && seconds > 0 && rested !== verseId;
  useEffect(() => {
    if (!running) return;
    const rest = left() * 1000;
    let last = Date.now();
    const count = () => {
      const now = Date.now(), passed = Math.max(0, Math.min(now - last, saveEvery + 5000)) / 1000;
      last = now;
      if (addTime(passed)) haptic('success');
    };
    fill.setValue(1 - rest / 1000 / seconds);
    Animated.timing(fill, { toValue: 1, duration: rest, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }).start();
    let after: ReturnType<typeof setInterval> | undefined;
    const save = setInterval(count, saveEvery), full = setTimeout(() => { count(); clearInterval(save); after = setInterval(count, afterFull); }, rest + 50);
    const cheers = ([[seconds / 2, '벌써 절반을 읽었어요'], [60, '1분 남았어요. 거의 다 왔어요']] as const)
      .filter(([at]) => rest / 1000 > at && (at === 60 || at > 120)) // 짧은 목표에서는 두 응원이 붙어 나오지 않게 하나만 합니다.
      .map(([at, text]) => setTimeout(() => { haptic('select'); setSay(text); }, rest - at * 1000));
    return () => { clearInterval(save); clearTimeout(full); clearInterval(after); cheers.forEach(clearTimeout); fill.stopAnimation(); count(); };
  }, [running, seconds, today, left, addTime, fill]);

  return <>
    <View pointerEvents="none" accessibilityRole="progressbar" accessibilityLabel={`오늘 목표 ${goal?.minutes ?? 0}분 진행`} style={styles.track}>
      <Animated.View style={[styles.fill, { backgroundColor: tint.mainStrong, transform: [{ scaleX: fill }] }]} />
    </View>
    {say !== null && <Pill key={say} text={say} top={pillTop} stay={cheerFor} />}
  </>;
}

const styles = StyleSheet.create({
  track: { position: 'absolute', top: 0, left: 24, right: 24, height: 5, borderRadius: 2.5, overflow: 'hidden', backgroundColor: colors.line },
  fill: { height: 5, borderRadius: 2.5, transformOrigin: 'left' },
});
