import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { bible, bookAt, bookSpans } from '../data/bible';
import { isInReadingScope } from '../data/reading-scope';
import { reference } from '../domain/bible-model';
import type { Verse } from '../domain/bible-model';
import { countIn, longestOf, percentOf, readSpans } from '../domain/daily-reading';
import { useDailyReading } from '../state/DailyReading';
import { useReader } from '../state/ReaderState';
import { useTint } from '../state/Tint';
import { useToday } from '../state/useToday';
import { colors } from '../theme';
import { AppText as Text } from './AppText';
import { LineIcon } from './LineIcon';
import { Appear } from './Motion';
import { Pressable } from './Touch';

const shown = 3; // 읽던 책은 최근 것부터 이만큼만 보여 줍니다.
const enough = 3; // 간직한 말씀이 이만큼 모이면 하루에 하나씩 다시 보여 줍니다.
const dayNumber = (date: string) => { const [year, month, day] = date.split('-').map(Number); return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000); };

// MY 위쪽에서 지금까지 읽은 만큼, 읽던 책, 간직한 말씀 하나를 보여 줍니다(2026-12-29 예랑님 요청).
// 도움이 되는 것만 둡니다. 읽던 책을 누르면 그 책의 길이 열리고, 다시 보는 말씀을 누르면 읽기에서 그 절이 열립니다.
export function MyReading({ onOpen }: { onOpen: (verse: Verse) => void }) {
  const { on, chooseBook, ready } = useDailyReading();
  const reader = useReader();
  const tint = useTint(), today = useToday();
  const state = useMemo(() => on(today), [on, today]);
  const { trail, at } = state;
  const { total, finished, reading, longest } = useMemo(() => {
    const spans = readSpans(state), here = bookAt(at).id;
    const counted = bookSpans.map(book => ({ book, read: countIn(spans, book), all: book.last - book.first + 1 }));
    // 지금 길에 있는 책을 맨 위에, 그다음은 가장 최근에 읽은 책 차례로 놓습니다.
    const lately = (id: string) => id === here ? Infinity : trail.findLastIndex(step => bookAt(step.from).id === id);
    return { total: counted.reduce((sum, { read }) => sum + read, 0), finished: counted.filter(({ read, all }) => read >= all).length, longest: longestOf(state),
      reading: counted.filter(({ book, read, all }) => read < all && (read > 0 || book.id === here)).sort((left, right) => lately(right.book.id) - lately(left.book.id)).slice(0, shown) };
  }, [state, trail, at]);
  const kept = useMemo(() => [...new Set([...reader.bookmarks, ...reader.likes])].filter(isInReadingScope).sort(), [reader.bookmarks, reader.likes]);
  const again = kept.length >= enough ? bible.find(kept[dayNumber(today) % kept.length]) : undefined;
  if (!ready) return null;
  const whole = bible.verses.length, part = total / whole;
  const facts = [{ value: trail.length, unit: '일', label: '읽은 날' }, { value: longest, unit: '일', label: '최고 연속' }, { value: finished, unit: '권', label: '다 읽은 책' }];
  return <>
    <Appear order={0}><View style={[styles.card, { backgroundColor: tint.mist }]}>
      <View style={styles.line}>
        <Text style={styles.name}>성경 66권 통독</Text>
        <Text style={[styles.percent, { color: tint.mainDeep }]}>{(Math.floor(part * 1000) / 10).toFixed(1)}%</Text>
      </View>
      <Bar part={part} />
      <Text style={styles.small}>{whole.toLocaleString('ko-KR')}절 가운데 {total.toLocaleString('ko-KR')}절을 읽었습니다</Text>
      <View style={styles.facts}>{facts.map(({ value, unit, label }) => <View key={label} accessible accessibilityLabel={`${label} ${value}${unit}`} style={styles.fact}>
        <Text style={styles.value}>{value}<Text style={styles.unit}>{unit}</Text></Text>
        <Text style={styles.small}>{label}</Text>
      </View>)}</View>
    </View></Appear>
    <Appear order={1}><View style={styles.group}>
      <Text accessibilityRole="header" style={styles.heading}>읽고 있는 책</Text>
      {reading.map(({ book, read, all }) => <Pressable key={book.id} feel="firm" haptic="select" accessibilityRole="button"
        accessibilityLabel={`${book.name}, ${percentOf(read, all) || '0%'} 읽음. 이어 읽기`} onPress={() => { const place = chooseBook(book.first); if (place !== null) reader.setPosition(bible.verses[place].id); router.navigate('/'); }} style={styles.book}>
        <Text numberOfLines={1} style={styles.bookName}>{book.name}</Text>
        <View style={styles.bookBar}><Bar part={read / all} /></View>
        <Text style={styles.bookPercent}>{percentOf(read, all) || '0%'}</Text>
        <LineIcon name="forward" size={12} color={colors.faint} />
      </Pressable>)}
    </View></Appear>
    {again && <Appear order={2}><View style={styles.group}>
      <Text accessibilityRole="header" style={styles.heading}>오늘 다시 보는 말씀</Text>
      <Pressable feel="firm" accessibilityRole="button" accessibilityLabel={`${reference(again)}, 간직한 말씀 다시 읽기`} onPress={() => onOpen(again)} style={styles.again}>
        <Text style={styles.verse}>“{again.text}”</Text>
        <Text style={styles.small}>{reference(again)}</Text>
      </Pressable>
    </View></Appear>}
  </>;
}

function Bar({ part }: { part: number }) {
  const tint = useTint();
  return <View accessible={false} style={[styles.track, { backgroundColor: tint.mistEdge }]}>
    {part > 0 && <View style={[styles.fill, { width: `${Math.min(1, part) * 100}%`, backgroundColor: tint.mainStrong }]} />}
  </View>;
}

const styles = StyleSheet.create({
  card: { gap: 8, padding: 16, borderRadius: 20, borderCurve: 'continuous', marginBottom: 24 },
  line: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 },
  name: { color: colors.navy, fontSize: 16, lineHeight: 24, fontWeight: '700' },
  percent: { fontSize: 28, lineHeight: 36, fontWeight: '800' },
  small: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, minWidth: 8, borderRadius: 4 },
  facts: { flexDirection: 'row', gap: 8, paddingTop: 8 },
  fact: { flex: 1 },
  value: { color: colors.navy, fontSize: 22, lineHeight: 30, fontWeight: '800' },
  unit: { fontSize: 14, fontWeight: '700' },
  group: { marginBottom: 24 },
  heading: { color: colors.navy, fontSize: 16, lineHeight: 24, fontWeight: '700', marginBottom: 8 },
  book: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 16 },
  bookName: { width: 96, color: colors.navy, fontSize: 15, fontWeight: '600' },
  bookBar: { flex: 1 },
  bookPercent: { width: 40, color: colors.muted, fontSize: 14, fontWeight: '600', textAlign: 'right' },
  again: { gap: 8 },
  verse: { color: colors.navy, fontSize: 16, lineHeight: 27 },
});
