import { StyleSheet, View } from 'react-native';

import { addDays, weekOf } from '../domain/year-plan';
import type { ReadingLog } from '../domain/reading-log';
import { colors } from '../theme';
import { AppText as Text } from './AppText';
import { LineIcon } from './LineIcon';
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
        <View style={[styles.circle, key === today && styles.today, read && styles.read]}>
          {read && <LineIcon name="check" size={14} color={colors.paper} />}
        </View>
        <Text style={[styles.small, key === today && styles.todayText]}>{name}</Text>
      </View>;
    })}</View>
  </View>;
}

const styles = StyleSheet.create({
  card: { marginBottom: 24, padding: 16, gap: 16, borderRadius: 18, borderCurve: 'continuous', backgroundColor: colors.fill },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  small: { color: colors.muted, fontSize: 12 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 8 },
  circle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.line },
  today: { borderColor: colors.navy },
  read: { backgroundColor: colors.navy, borderColor: colors.navy },
  todayText: { color: colors.navy, fontWeight: '700' },
});
