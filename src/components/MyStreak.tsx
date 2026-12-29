import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { stretchOf } from '../domain/praise';
import { useTint } from '../state/Tint';
import { useDailyPath } from '../state/useDailyPath';
import { useToday } from '../state/useToday';
import { AppText as Text } from './AppText';
import { BigLamp, LampBoard } from './Lamp';
import { Motto } from './Motto';
import { Pressable } from './Touch';

// MY 맨 위에는 며칠을 이어 왔는지만 크게 보여 줍니다(2026-12-30 예랑님 요청). 하루를 채울 때마다 등불이 하나씩 켜집니다.
// 매일 들어오게 하는 것은 몇 %인지가 아니라 끊기 아까운 날 수이므로, 읽은 비율과 다른 숫자는 여기에 두지 않습니다.
export function MyStreak() {
  const { daily, streak, done, goal, message } = useDailyPath(useToday());
  const tint = useTint(), deep = { color: tint.mainDeep };
  if (!daily.ready) return null;
  const board = stretchOf(streak, done, goal.days);
  return <Pressable feel="firm" haptic="press" accessibilityRole="button" accessibilityLabel={`${streak}일 연속. ${message}. 목표 ${board.size}일. 길 열기`}
    onPress={() => router.navigate('/')} style={[styles.card, { backgroundColor: tint.mist }]}>
    <BigLamp size={112} lit={done} />
    <View style={styles.count}>
      <Text style={[styles.number, deep]}>{streak}</Text>
      <Text style={[styles.unit, deep]}>일 연속</Text>
    </View>
    <Text style={[styles.message, deep]}>{message}</Text>
    <LampBoard count={streak} size={board.size} />
    <View style={styles.motto}><Motto color={tint.mainDeep} /></View>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', overflow: 'hidden', gap: 8, paddingTop: 24, paddingBottom: 24, paddingHorizontal: 16, borderRadius: 24, borderCurve: 'continuous', marginBottom: 24 },
  count: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  number: { fontSize: 68, lineHeight: 84, fontWeight: '800' },
  unit: { fontSize: 24, lineHeight: 32, fontWeight: '800' },
  motto: { marginTop: 16, opacity: 0.75 },
  message: { fontSize: 15, lineHeight: 22, fontWeight: '600', textAlign: 'center', marginBottom: 16 },
});
