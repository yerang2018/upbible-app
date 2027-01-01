import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppText as Text } from '../components/AppText';
import { PathStep, pathGap, pathRow } from '../components/BookPath';
import { BottomSheet } from '../components/BottomSheet';
import { useIntroCovering } from '../components/Intro';
import { LineIcon } from '../components/LineIcon';
import { BigButton } from '../components/Raised';
import { Segmented } from '../components/Segmented';
import { StreakCard } from '../components/StreakCard';
import { TabBarSpace, useTabSpace } from '../components/TabBarSpace';
import { Pressable } from '../components/Touch';
import { bookSpans } from '../data/bible';
import { countIn, percentOf, quizMinutes, readSpans } from '../domain/daily-reading';
import type { Step } from '../domain/daily-reading';
import { askForStars } from '../services/stars';
import { useAppearance } from '../state/Appearance';
import { placeOf } from '../state/dayQuiz';
import { useLighting } from '../state/praiseReturn';
import { useTint } from '../state/Tint';
import { useDailyPath } from '../state/useDailyPath';
import type { DailyPath, Tile } from '../state/useDailyPath';
import { useToday } from '../state/useToday';
import { colors } from '../theme';

const fade = 24, floor = 72; // floor는 아래 큰 버튼이 놓이는 자리의 높이
const above = 1.1; // 지금 칸 위로 방금 지나온 칸이 보이게 합니다.

// 하루에 한 칸씩 채워 가는 길입니다. 아래에서 오늘 말씀을 바로 시작합니다.
export default function PathScreen() {
  const { background, reduceMotion } = useAppearance();
  const path = useDailyPath(useToday());
  const { daily, now, done, tiles, book, goal, bookDay, bookTotal } = path, total = tiles.length;
  const { ask } = daily;
  const [choosing, setChoosing] = useState(false);
  const [picked, setPicked] = useState<Tile | null>(null); // 눌러 본 채운 칸
  const pick = (index: number) => { if (tiles[index].step) setPicked(tiles[index]); else path.read(); };
  const list = useRef<FlatList<number>>(null);
  const seen = useRef(false);
  // 칭찬 화면을 보고 돌아온 순간에만 방금 채운 칸이 튀어나오고 등불이 켜집니다. 이 화면의 state로 두지 않습니다(praiseReturn의 설명).
  const fresh = useLighting() && done ? now - 1 : null;
  // 목표를 이룬 날 등불이 다 켜진 뒤에 별점을 부탁합니다. 그 전에 다른 화면으로 넘어가면 묻지 않습니다.
  const celebrate = fresh !== null && path.won;
  useFocusEffect(useCallback(() => {
    if (!celebrate) return;
    const timer = setTimeout(() => { void askForStars(); }, 2400);
    return () => clearTimeout(timer);
  }, [celebrate]));
  const tabSpace = useTabSpace() ?? 0;
  // 새 색으로 시작하는 칸은 위를 띄운 만큼 줄이 높습니다.
  const tops = useMemo(() => {
    const list: number[] = [];
    for (const index of tiles.keys()) list.push(index === 0 ? 0 : list[index - 1] + pathRow + (tiles[index - 1].starts ? pathGap : 0));
    return list;
  }, [tiles]);
  const place = Math.max(0, tops[Math.min(now, total - 1)] - above * pathRow);
  const steps = useMemo(() => Array.from({ length: total }, (_, index) => index), [total]);
  // 시간을 채우고 말씀을 넘기지 않은 채 돌아왔으면 칭찬 화면을 여기서 엽니다.
  // 인트로가 덮고 있는 동안에는 기다립니다. 그 아래에서 칭찬이 먼저 시작되면 앞부분을 못 봅니다.
  const covered = useIntroCovering();
  useFocusEffect(useCallback(() => { if (!covered && ask()) router.push('/done'); }, [ask, covered]));
  // 읽고 돌아오면 방금 채운 칸에서 다음 칸으로 길이 미끄러집니다.
  useFocusEffect(useCallback(() => {
    const timer = setTimeout(() => { list.current?.scrollToOffset({ offset: place, animated: seen.current && !reduceMotion }); seen.current = tabSpace > 0; }, 60);
    return () => clearTimeout(timer);
  }, [place, reduceMotion, tabSpace])); // 탭의 높이를 안 뒤에 한 번 더 맞춥니다. 그 전에는 마지막 칸이 큰 버튼에 가려집니다.

  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: background }}>
    <TabBarSpace />
    <View style={styles.head}>
      <Pressable feel="firm" haptic="select" accessibilityRole="button" accessibilityLabel={`${book.name}. 다른 책 고르기`} disabled={!daily.ready}
        onPress={() => setChoosing(true)} style={styles.book}>
        <Text style={styles.title}>{book.name}</Text>
        <LineIcon name="chevron" size={14} color={colors.muted} />
      </Pressable>
      {/* 이 책을 하루 분량씩 나눈 날 수입니다. 시간으로 정했으면 어림한 값이라 '약'을 붙입니다. */}
      {daily.ready && <Text style={styles.days}>{goal.by === 'minutes' && !path.ended ? '약 ' : ''}{bookTotal}일 중 {bookDay}일</Text>}
    </View>
    {daily.ready && <View style={styles.card}><StreakCard path={path} fresh={fresh !== null} onPress={() => router.push('/goal')} /></View>}
    <View style={{ flex: 1 }}>
      {!daily.ready ? <ActivityIndicator color={colors.navy} style={{ flex: 1 }} /> : <FlatList key={book.id} ref={list} data={steps}
        keyExtractor={String} extraData={[path, fresh]} renderItem={({ item: index }) => <PathStep index={index} path={path} fresh={index === fresh} onPick={pick} />}
        getItemLayout={(_, index) => ({ index, length: pathRow + (tiles[index]?.starts ? pathGap : 0), offset: fade + (tops[index] ?? 0) })} initialNumToRender={12} windowSize={7}
        initialScrollIndex={Math.min(total - 1, Math.floor(place / pathRow))} showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingTop: fade, paddingBottom: tabSpace + floor + fade }} />}
      <Fade top={0} color={background} />
      <View pointerEvents="none" style={[styles.floor, { height: tabSpace + floor, backgroundColor: background }]}><Fade top={-fade} up color={background} /></View>
      <View pointerEvents="box-none" style={[styles.bottom, { bottom: tabSpace }]}>
        <BigButton label={path.label} disabled={!daily.ready} onPress={path.read} />
      </View>
    </View>
    {picked?.step && <DaySheet path={path} step={picked.step} day={tiles.findIndex(tile => tile.step?.date === picked.step?.date) + 1} onClose={() => setPicked(null)} />}
    {choosing && <BookSheet path={path} onClose={() => setChoosing(false)}
      onChoose={index => { path.chooseBook(index); setChoosing(false); }} />}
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
function DaySheet({ path, step, day, onClose }: { path: DailyPath; step: Step; day: number; onClose: () => void }) {
  const count = path.quizCount(step), [, month, date] = step.date.split('-').map(Number);
  const again = () => { onClose(); path.again(step); };
  const solve = () => { onClose(); router.push({ pathname: '/quiz', params: { date: step.date } }); };
  return <BottomSheet visible title={`${day}번째 날`} onClose={onClose}>
    <Text style={styles.day}>{month}월 {date}일에 읽은 말씀입니다.{'\n'}{placeOf(step)}, 모두 {step.to - step.from + 1}절</Text>
    <View style={styles.choices}>
      <BigButton label="다시 읽기" quiet={count > 0 && !step.quiz} onPress={again} />
      {count > 0 && <BigButton label={step.quiz ? '퀴즈 다시 풀기' : `퀴즈 풀기 (${count}문제, ${quizMinutes(count)}분쯤)`} quiet={step.quiz === true} onPress={solve} />}
    </View>
  </BottomSheet>;
}

const testaments = [{ id: 'old', label: '구약', hint: '구약 성경 선택' }, { id: 'new', label: '신약', hint: '신약 성경 선택' }] as const;
// 창의 높이는 책이 몇 권이든 그대로입니다. 읽다가 둔 책에는 얼마나 읽었는지 함께 보여 줍니다.
function BookSheet({ path, onChoose, onClose }: { path: DailyPath; onChoose: (index: number) => void; onClose: () => void }) {
  const current = path.book.id;
  const [part, setPart] = useState<'old' | 'new'>(() => bookSpans.findIndex(book => book.id === current) < 39 ? 'old' : 'new');
  const spans = useMemo(() => readSpans(path.state), [path.state]);
  const { height } = useWindowDimensions();
  const tint = useTint();
  return <BottomSheet visible title="읽을 책" onClose={onClose}>
    <Segmented options={testaments} value={part} onChange={setPart} />
    <ScrollView key={part} style={{ height: height * 0.5, flexGrow: 0 }} contentContainerStyle={styles.books} showsVerticalScrollIndicator={false}>
      {(part === 'old' ? bookSpans.slice(0, 39) : bookSpans.slice(39)).map(book => {
        const on = book.id === current, read = percentOf(countIn(spans, book), book.last - book.first + 1);
        return <Pressable key={book.id} accessibilityRole="button" accessibilityLabel={`${book.name}${read ? `, ${read} 읽음` : ''}`}
          accessibilityState={{ selected: on }} haptic="select" onPress={() => onChoose(book.first)} style={[styles.choice, on && { backgroundColor: tint.main }]}>
          <Text numberOfLines={1} style={[styles.choiceText, on && [styles.chosenText, { color: tint.mainDeep }]]}>{book.name}</Text>
          {read !== '' && <Text style={[styles.read, { color: on ? tint.mainDeep : tint.mainMid }]}>{read}</Text>}
        </Pressable>;
      })}
    </ScrollView>
  </BottomSheet>;
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 8 },
  book: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: colors.navy, fontSize: 28, lineHeight: 40, fontWeight: '800' },
  days: { color: colors.muted, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  card: { paddingHorizontal: 24 },
  fade: { position: 'absolute', left: 0, right: 0, height: fade },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bottom: { position: 'absolute', left: 24, right: 24, paddingBottom: 16 },
  books: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 16 },
  choice: { width: '48%', minHeight: 48, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 16 },
  choiceText: { flexShrink: 1, color: colors.navy, fontSize: 16 },
  read: { fontSize: 13, fontWeight: '700' },
  chosenText: { fontWeight: '600' },
  day: { color: colors.muted, fontSize: 15, lineHeight: 24 },
  choices: { gap: 8, paddingVertical: 16 },
});
