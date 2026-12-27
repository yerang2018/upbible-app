import { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { bible, books } from '../data/bible';
import { bookRange, dailyMinutes, isFinished, streakOf } from '../domain/daily-reading';
import { useDailyReading } from '../state/DailyReading';
import { colors } from '../theme';
import { AppText as Text } from './AppText';
import { BottomSheet } from './BottomSheet';
import { LineIcon } from './LineIcon';
import { ProgressArc } from './Motion';
import { Segmented } from './Segmented';
import { Pressable } from './Touch';

function useDailyStatus(today: string) {
  const daily = useDailyReading();
  const portion = daily.portionFor(today);
  const [start, end] = bookRange(bible.verses, portion.from);
  return { daily, portion, finished: isFinished(portion), bookName: bible.verses[portion.from].bookName,
    percent: Math.floor((portion.reached - start + 1) / (end - start + 1) * 1000) / 10,
    bookDone: portion.reached >= end, streak: streakOf(daily.days, today) };
}

export function DailyCard({ today, onRead }: { today: string; onRead: (id: string) => void }) {
  const { daily, portion, finished, bookName, percent, streak } = useDailyStatus(today);
  const [choosing, setChoosing] = useState(false);
  const label = finished ? `${dailyMinutes}분 더 읽기` : portion.reached >= portion.from ? '이어서 읽기' : '오늘 말씀 읽기';
  const read = () => onRead(bible.verses[finished ? daily.more() : portion.reached + 1].id);
  return <View>
    <View style={styles.status}>
      <ProgressArc percent={percent} label={`${bookName} 진도`} title={bookName} text={finished ? '읽음' : `${dailyMinutes}분`} />
      {streak > 0 && <Text style={styles.streak}>{streak}일 연속</Text>}
    </View>
    <Pressable feel="firm" haptic="light" accessibilityRole="button" disabled={!daily.ready} onPress={read} style={styles.button}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
    <Pressable feel="firm" accessibilityRole="button" disabled={!daily.ready} onPress={() => setChoosing(true)} style={styles.row}>
      <Text style={styles.rowLabel}>다른 책 읽기</Text>
      <LineIcon name="forward" size={12} color={colors.faint} />
    </Pressable>
    {choosing && <BookSheet current={bible.verses[portion.from].bookId} onClose={() => setChoosing(false)}
      onChoose={index => { daily.chooseBook(index); setChoosing(false); }} />}
  </View>;
}

const testaments = [{ id: 'old', label: '구약', hint: '구약 성경 선택' }, { id: 'new', label: '신약', hint: '신약 성경 선택' }] as const;
function BookSheet({ current, onChoose, onClose }: { current: string; onChoose: (index: number) => void; onClose: () => void }) {
  const [part, setPart] = useState<'old' | 'new'>(() => books.findIndex(book => book.abbrev === current) < 39 ? 'old' : 'new');
  const { height } = useWindowDimensions();
  return <BottomSheet visible title="읽을 책" onClose={onClose}>
    <Segmented options={testaments} value={part} onChange={setPart} />
    <ScrollView key={part} style={{ maxHeight: height * 0.5 }} contentContainerStyle={styles.books} showsVerticalScrollIndicator={false}>
      {(part === 'old' ? books.slice(0, 39) : books.slice(39)).map(book => <Pressable key={book.abbrev} accessibilityRole="button"
        accessibilityState={{ selected: book.abbrev === current }} haptic="select" onPress={() => onChoose(bible.positionOf(`${book.abbrev}:1:1`))}
        style={[styles.book, book.abbrev === current && styles.chosen]}>
        <Text style={[styles.bookText, book.abbrev === current && styles.buttonText]}>{book.name}</Text>
      </Pressable>)}
    </ScrollView>
  </BottomSheet>;
}

// 오늘 분량이 끝났음을 분명하게 보여 주는 화면입니다.
export function DailyDone({ today, onMore, onClose }: { today: string; onMore: () => void; onClose: () => void }) {
  const { bookName, percent, bookDone, streak } = useDailyStatus(today);
  return <View accessibilityViewIsModal style={styles.done}>
    <View style={styles.doneBody}>
      <ProgressArc percent={percent} label={`${bookName} 진도`} title={bookName} text={`${Math.max(1, streak)}일 연속`} />
      <Text accessibilityRole="header" style={styles.doneTitle}>{bookDone ? `${bookName} 끝까지 읽었습니다` : '오늘 말씀을 읽었습니다'}</Text>
    </View>
    <Pressable feel="firm" haptic="light" accessibilityRole="button" onPress={onClose} style={styles.button}><Text style={styles.buttonText}>마치기</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={onMore} style={styles.more}><Text style={styles.moreText}>{dailyMinutes}분 더 읽기</Text></Pressable>
  </View>;
}

const styles = StyleSheet.create({
  status: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  streak: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  button: { minHeight: 48, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.navy },
  buttonText: { color: colors.paper, fontSize: 14, fontWeight: '600' },
  row: { minHeight: 54, marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  rowLabel: { color: colors.navy, fontSize: 15, fontWeight: '600' },
  books: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 16 },
  book: { width: '48%', minHeight: 48, borderRadius: 12, justifyContent: 'center', paddingHorizontal: 16 },
  chosen: { backgroundColor: colors.navy },
  bookText: { color: colors.navy, fontSize: 16 },
  done: { flex: 1, paddingHorizontal: 24, paddingBottom: 24 },
  doneBody: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  doneTitle: { color: colors.navy, fontSize: 20, lineHeight: 30, textAlign: 'center' },
  more: { minHeight: 48, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
  moreText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
});
