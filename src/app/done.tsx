import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText as Text } from '../components/AppText';
import { Confetti } from '../components/Confetti';
import { BigButton } from '../components/Raised';
import { bible } from '../data/bible';
import { haptic } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { useDailyPath } from '../state/useDailyPath';
import { useToday } from '../state/useToday';
import { colors, serif } from '../theme';

// 오늘 목표를 채우면 나오는 칭찬 화면입니다. 숫자가 튀어나오는 순간 종이 조각이 터지고 크게 두 번 진동합니다.
export default function DoneScreen() {
  const { trail, streak, goal, left } = useDailyPath(useToday());
  const { background, reduceMotion } = useAppearance();
  const [count] = useState(() => new Animated.Value(0));
  const [words] = useState(() => new Animated.Value(0));
  const [burst, setBurst] = useState(false);
  const reached = streak === goal.days, title = reached ? `${goal.days}일 목표 달성!` : '해냈습니다!';
  const step = trail[trail.length - 1];
  const ended = step && bible.verses.slice(step.from, step.to + 1).findLast((verse, at) => bible.verses[step.from + at + 1]?.bookId !== verse.bookId);
  useEffect(() => {
    const pop = (value: Animated.Value) => reduceMotion ? value.setValue(1)
      : Animated.spring(value, { toValue: 1, stiffness: 320, damping: 11, mass: 0.9, useNativeDriver: Platform.OS !== 'web' }).start();
    const timers = [
      setTimeout(() => { haptic('finish'); setBurst(true); pop(count); }, 350),
      setTimeout(() => { haptic('press'); pop(words); }, 850),
    ];
    AccessibilityInfo.announceForAccessibility(`${title} ${streak}일 연속으로 읽었습니다.`);
    return () => timers.forEach(clearTimeout);
  }, [count, words, reduceMotion, title, streak]);
  const jump = (value: Animated.Value, from: number) => ({ opacity: value.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
    transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [reduceMotion ? 1 : from, 1] }) }] });
  const close = () => { router.back(); router.navigate('/path'); };
  return <SafeAreaView style={[styles.screen, { backgroundColor: background }]}>
    <View style={styles.body}>
      <Animated.View style={[styles.streak, jump(count, 0.2)]}>
        <Text style={styles.number}>{streak}</Text>
        <Text style={styles.unit}>일 연속</Text>
      </Animated.View>
      <Animated.View style={[styles.words, jump(words, 0.5)]}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <Text style={styles.summary}>{ended ? `${ended.bookName} 끝까지 읽었습니다` : `오늘 ${goal.minutes}분을 채웠습니다`}</Text>
        {left > 0 && <Text style={styles.left}>{goal.days}일 목표까지 {left}일 남았습니다</Text>}
      </Animated.View>
    </View>
    {burst && !reduceMotion && <Confetti />}
    {burst && !reduceMotion && reached && <Confetti delay={700} />}
    <View style={styles.buttons}>
      <BigButton label="마치기" onPress={close} />
      {left > 0 ? <BigButton quiet label="더 읽기" onPress={() => router.back()} />
        : <BigButton quiet label="다음 목표 정하기" onPress={() => router.replace('/goal')} />}
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, paddingHorizontal: 24 },
  streak: { alignItems: 'center' },
  number: { color: colors.navy, fontFamily: serif, fontSize: 160, lineHeight: 176 },
  unit: { color: colors.navy, fontSize: 20, lineHeight: 28, fontWeight: '700' },
  words: { alignItems: 'center', gap: 8 },
  title: { color: colors.navy, fontSize: 34, lineHeight: 46, fontWeight: '800', textAlign: 'center' },
  summary: { color: colors.navy, fontSize: 16, lineHeight: 24, textAlign: 'center' },
  left: { color: colors.muted, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  buttons: { gap: 8, paddingHorizontal: 24, paddingBottom: 24 },
});
