import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppText as Text } from '../components/AppText';
import { PathStep, pathGap, pathRow } from '../components/BookPath';
import { BottomSheet } from '../components/BottomSheet';
import { LineIcon } from '../components/LineIcon';
import { BigButton } from '../components/Raised';
import { Segmented } from '../components/Segmented';
import { StreakCard } from '../components/StreakCard';
import { TabBarSpace, useTabSpace } from '../components/TabBarSpace';
import { Pressable } from '../components/Touch';
import { bible, books } from '../data/bible';
import { quizMinutes } from '../domain/daily-reading';
import { useAppearance } from '../state/Appearance';
import { placeOf } from '../state/dayQuiz';
import { useTint } from '../state/Tint';
import { useDailyPath } from '../state/useDailyPath';
import type { DailyPath } from '../state/useDailyPath';
import { useToday } from '../state/useToday';
import { colors } from '../theme';

const fade = 24, floor = 72; // floor는 아래 큰 버튼이 놓이는 자리의 높이
const above = 1.1; // 지금 칸 위로 방금 지나온 칸이 보이게 합니다.

// 하루에 한 칸씩 채워 가는 길입니다. 아래에서 오늘 말씀을 바로 시작합니다.
export default function PathScreen() {
  const { background, reduceMotion } = useAppearance();
  const path = useDailyPath(useToday());
  const { daily, now, total, starts, roundAt, next: { bookId, bookName } } = path;
  const { ask } = daily;
  const [choosing, setChoosing] = useState(false);
  const [picked, setPicked] = useState<number | null>(null); // 눌러 본 채운 칸
  const pick = (index: number) => { if (index >= now) path.read(); else setPicked(index); };
  const list = useRef<FlatList<number>>(null);
  const seen = useRef(false);
  const counted = useRef<number | null>(null);
  const [fresh, setFresh] = useState<number | null>(null); // 방금 채운 칸
  const tabSpace = useTabSpace() ?? 0;
  // 새 색으로 시작하는 칸은 위를 띄운 만큼 줄이 높습니다.
  const topOf = (index: number) => pathRow * index + pathGap * (roundAt(index) - roundAt(0) - (starts(index) ? 1 : 0));
  const place = Math.max(0, topOf(now) - above * pathRow);
  const steps = useMemo(() => Array.from({ length: total }, (_, index) => index), [total]);
  // 시간을 채우고 말씀을 넘기지 않은 채 돌아왔으면 칭찬 화면을 여기서 엽니다.
  useFocusEffect(useCallback(() => { if (ask()) router.push('/done'); }, [ask]));
  // 칸을 채우고 돌아온 순간에만 그 칸이 튀어나옵니다.
  useFocusEffect(useCallback(() => {
    if (!daily.ready) return;
    if (counted.current !== null && now > counted.current) setFresh(now - 1);
    counted.current = now;
    return () => setFresh(null);
  }, [daily.ready, now]));
  // 읽고 돌아오면 방금 채운 칸에서 다음 칸으로 길이 미끄러집니다.
  useFocusEffect(useCallback(() => {
    const timer = setTimeout(() => { list.current?.scrollToOffset({ offset: place, animated: seen.current && !reduceMotion }); seen.current = tabSpace > 0; }, 60);
    return () => clearTimeout(timer);
  }, [place, reduceMotion, tabSpace])); // 탭의 높이를 안 뒤에 한 번 더 맞춥니다. 그 전에는 마지막 칸이 큰 버튼에 가려집니다.

  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: background }}>
    <TabBarSpace />
    <View style={styles.head}>
      <Pressable feel="firm" haptic="select" accessibilityRole="button" accessibilityLabel={`${bookName}. 다른 책 고르기`} disabled={!daily.ready}
        onPress={() => setChoosing(true)} style={styles.book}>
        <Text style={styles.title}>{bookName}</Text>
        <LineIcon name="chevron" size={14} color={colors.muted} />
      </Pressable>
    </View>
    {daily.ready && <View style={styles.card}><StreakCard path={path} fresh={fresh !== null} onPress={() => router.push('/goal')} /></View>}
    <View style={{ flex: 1 }}>
      {!daily.ready ? <ActivityIndicator color={colors.navy} style={{ flex: 1 }} /> : <FlatList ref={list} data={steps}
        keyExtractor={String} extraData={[path, fresh]} renderItem={({ item: index }) => <PathStep index={index} path={path} fresh={index === fresh} onPick={pick} />}
        getItemLayout={(_, index) => ({ index, length: pathRow + (starts(index) ? pathGap : 0), offset: fade + topOf(index) })} initialNumToRender={12} windowSize={7}
        initialScrollIndex={Math.min(total - 1, Math.floor(place / pathRow))} showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingTop: fade, paddingBottom: tabSpace + floor + fade }} />}
      <Fade top={0} color={background} />
      <View pointerEvents="none" style={[styles.floor, { height: tabSpace + floor, backgroundColor: background }]}><Fade top={-fade} up color={background} /></View>
      <View pointerEvents="box-none" style={[styles.bottom, { bottom: tabSpace }]}>
        <BigButton label={path.label} disabled={!daily.ready} onPress={path.read} />
      </View>
    </View>
    {picked !== null && picked < now && <DaySheet path={path} index={picked} onClose={() => setPicked(null)} />}
    {choosing && <BookSheet current={bookId} onClose={() => setChoosing(false)}
      onChoose={index => { daily.chooseBook(index); setChoosing(false); }} />}
  </SafeAreaView>;
}

// 위아래로 넘어가는 칸이 뚝 잘리지 않고 바탕으로 스며들게 합니다.
function Fade({ top, up = false, color }: { top: number; up?: boolean; color: string }) {
  const id = up ? 'up' : 'down';
  return <View pointerEvents="none" style={[styles.fade, { top }]}><Svg width="100%" height={fade}>
    <Defs><LinearGradient id={id} x1="0" y1={up ? '1' : '0'} x2="0" y2={up ? '0' : '1'}>
      <Stop offset="0" stopColor={color} stopOpacity="1" /><Stop offset="1" stopColor={color} stopOpacity="0" />
    </LinearGradient></Defs>
    <Rect width="100%" height={fade} fill={`url(#${id})`} />
  </Svg></View>;
}

// 채운 칸을 누르면 그날 읽은 말씀을 다시 읽거나 그날의 복습 퀴즈를 풉니다(2026-12-29 예랑님 요청).
function DaySheet({ path, index, onClose }: { path: DailyPath; index: number; onClose: () => void }) {
  const step = path.trail[index], count = path.quizCount(index), [, month, day] = step.date.split('-').map(Number);
  const again = () => { onClose(); path.again(index); };
  const solve = () => { onClose(); router.push({ pathname: '/quiz', params: { date: step.date } }); };
  return <BottomSheet visible title={`${index + 1}번째 칸`} onClose={onClose}>
    <Text style={styles.day}>{month}월 {day}일에 읽은 말씀입니다.{'\n'}{placeOf(step)}, 모두 {step.to - step.from + 1}절</Text>
    <View style={styles.choices}>
      <BigButton label="다시 읽기" quiet={count > 0 && !step.quiz} onPress={again} />
      {count > 0 && <BigButton label={step.quiz ? '퀴즈 다시 풀기' : `퀴즈 풀기 (${count}문제, ${quizMinutes(count)}분쯤)`} quiet={step.quiz === true} onPress={solve} />}
    </View>
  </BottomSheet>;
}

const testaments = [{ id: 'old', label: '구약', hint: '구약 성경 선택' }, { id: 'new', label: '신약', hint: '신약 성경 선택' }] as const;
function BookSheet({ current, onChoose, onClose }: { current: string; onChoose: (index: number) => void; onClose: () => void }) {
  const [part, setPart] = useState<'old' | 'new'>(() => books.findIndex(book => book.abbrev === current) < 39 ? 'old' : 'new');
  const { height } = useWindowDimensions();
  const tint = useTint();
  return <BottomSheet visible title="읽을 책" onClose={onClose}>
    <Segmented options={testaments} value={part} onChange={setPart} />
    <ScrollView key={part} style={{ maxHeight: height * 0.5 }} contentContainerStyle={styles.books} showsVerticalScrollIndicator={false}>
      {(part === 'old' ? books.slice(0, 39) : books.slice(39)).map(book => <Pressable key={book.abbrev} accessibilityRole="button"
        accessibilityState={{ selected: book.abbrev === current }} haptic="select" onPress={() => onChoose(bible.positionOf(`${book.abbrev}:1:1`))}
        style={[styles.choice, book.abbrev === current && { backgroundColor: tint.main }]}>
        <Text style={[styles.choiceText, book.abbrev === current && [styles.chosenText, { color: tint.mainDeep }]]}>{book.name}</Text>
      </Pressable>)}
    </ScrollView>
  </BottomSheet>;
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 8 },
  book: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: colors.navy, fontSize: 28, lineHeight: 40, fontWeight: '800' },
  card: { paddingHorizontal: 24 },
  fade: { position: 'absolute', left: 0, right: 0, height: fade },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bottom: { position: 'absolute', left: 24, right: 24, paddingBottom: 16 },
  books: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 16 },
  choice: { width: '48%', minHeight: 48, borderRadius: 12, justifyContent: 'center', paddingHorizontal: 16 },
  choiceText: { color: colors.navy, fontSize: 16 },
  chosenText: { fontWeight: '600' },
  day: { color: colors.muted, fontSize: 15, lineHeight: 24 },
  choices: { gap: 8, paddingVertical: 16 },
});
