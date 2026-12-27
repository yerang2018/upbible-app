import { StyleSheet, View } from 'react-native';

import { addDays, weekOf } from '../domain/year-plan';
import type { ReadingLog } from '../domain/reading-log';
import { colors, serif } from '../theme';
import { AppText as Text } from './AppText';
import { CountUp } from './Motion';

const names = ['일', '월', '화', '수', '목', '금', '토'];

// 이번 주에 말씀을 읽은 날과 이어 읽은 날수입니다. 홈에서 본 말씀도 읽은 날로 셉니다.
export function WeekStrip({ log, today, streak, homeCount }: { log: ReadingLog; today: string; streak: number; homeCount: number }) {
  const start = weekOf(today);
  return <View style={styles.card}>
    <View style={styles.head}>
      <Text accessibilityRole="header" accessibilityLabel={`${streak}일 연속 읽는 중`} style={styles.heading}>
        {streak > 0 ? <><CountUp value={streak} />일 연속 읽는 중</> : '이번 주 말씀'}</Text>
      <Text style={styles.small}>홈에서 오늘 {homeCount}절</Text>
    </View>
    <View style={styles.week}>{names.map((name, index) => {
      const key = addDays(start, index);
      const read = (log.days[key] ?? 0) > 0;
      return <View key={name} accessible accessibilityLabel={`${name}요일, ${read ? '읽음' : key > today ? '아직 오지 않은 날' : '읽지 않음'}`} style={styles.day}>
        <Text style={[styles.small, key === today && styles.todayText]}>{name}</Text>
        <View style={[styles.dot, read && styles.read]} />
      </View>;
    })}</View>
  </View>;
}

const styles = StyleSheet.create({
  card: { marginBottom: 24, paddingBottom: 24, gap: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { color: colors.navy, fontFamily: serif, fontSize: 20, lineHeight: 28 },
  small: { color: colors.muted, fontSize: 12 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { width: 16, alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: colors.faint },
  read: { backgroundColor: colors.navy, borderColor: colors.navy },
  todayText: { color: colors.navy, fontWeight: '700' },
});
