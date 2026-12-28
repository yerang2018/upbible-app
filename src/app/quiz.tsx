import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText as Text } from '../components/AppText';
import { LineIcon } from '../components/LineIcon';
import { BigButton, Raised } from '../components/Raised';
import type { Tone } from '../components/Raised';
import { Pressable } from '../components/Touch';
import { bible } from '../data/bible';
import { readyQuestions } from '../data/quiz';
import { defaultGoal, isDue } from '../domain/daily-reading';
import { makeQuiz } from '../domain/quiz';
import type { Question } from '../domain/quiz';
import { haptic } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { useDailyReading } from '../state/DailyReading';
import { Tinted, useTint } from '../state/Tint';
import { useToday } from '../state/useToday';
import { colors, motion, serif } from '../theme';

const native = Platform.OS !== 'web';
const counts = ['한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const addressOf = ({ bookName, chapter, verse }: { bookName: string; chapter: number; verse: number }) => `${bookName} ${chapter}장 ${verse}절`;

// 오늘 목표 시간을 읽고 나면 이어지는 복습 퀴즈입니다. 끝까지 풀면 길에 오늘 칸이 채워지고 칭찬 화면으로 넘어갑니다.
export default function QuizScreen() {
  const daily = useDailyReading();
  const { background } = useAppearance();
  return daily.ready ? <Quiz /> : <View style={[styles.screen, { backgroundColor: background }]}><ActivityIndicator color={colors.navy} style={styles.loading} /></View>;
}

function Quiz() {
  const daily = useDailyReading();
  const { solve, finish } = daily;
  const { background } = useAppearance();
  const [date] = useState(useToday());
  // 푸는 동안 문제와 색이 바뀌지 않도록 처음 열 때의 기록으로 정해 둡니다.
  const [start] = useState(() => {
    const day = daily.on(date), seen = day.today.seen.length > 0 ? day.today.seen : [day.today.from];
    const quiz = makeQuiz(seen, date, bible.verses, readyQuestions, (day.goal ?? defaultGoal).quiz);
    return { due: isDue(day), quiz, round: daily.round, minutes: (day.goal ?? defaultGoal).minutes, place: placeOf(seen),
      left: quiz.map((_, index) => index).filter(index => !day.today.solved.includes(index)) };
  });
  const { quiz, due } = start;
  const [begun, setBegun] = useState(start.left.length < quiz.length && start.left.length > 0);
  // again은 한 번 틀려서 끝에 다시 내는 문제입니다.
  const [queue, setQueue] = useState(() => start.left.map(index => ({ index, again: false })));
  const [turn, setTurn] = useState(0);
  const now = queue[0] as typeof queue[number] | undefined;
  const cleared = quiz.length - new Set(queue.map(({ index }) => index)).size;

  useEffect(() => { if (!due) router.replace('/'); }, [due]);
  // 나가도 푼 문제는 남습니다. 길에서 이어서 풀 수 있습니다.
  const leave = () => { router.back(); router.navigate('/'); };
  const end = () => { finish(date); router.replace('/done'); };
  const next = (right: boolean) => {
    if (!now) return;
    const rest = queue.slice(1), over = right || now.again;
    if (over) solve(date, now.index);
    if (over && rest.length === 0) { end(); return; }
    setQueue(over ? rest : [...rest, { index: now.index, again: true }]);
    setTurn(turn + 1);
  };
  if (!due) return null;
  return <Tinted round={start.round}><SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: background }]}>
    <View style={styles.head}>
      <Pressable haptic="light" accessibilityRole="button" accessibilityLabel="나가기. 길에서 이어서 풀 수 있습니다" onPress={leave} style={styles.close}>
        <LineIcon name="close" size={18} color={colors.muted} />
      </Pressable>
      {begun && <Progress count={cleared} size={quiz.length} />}
    </View>
    {begun && now ? <Ask key={turn} question={quiz[now.index]} again={now.again} turn={turn} onNext={next} />
      : <Intro minutes={start.minutes} place={start.place} count={queue.length} onStart={() => queue.length > 0 ? setBegun(true) : end()} />}
  </SafeAreaView></Tinted>;
}

// 오늘 읽은 곳을 짧게 부릅니다. 여러 책을 읽었으면 묶어서 부릅니다.
function placeOf(seen: readonly number[]) {
  const verses = [...seen].sort((left, right) => left - right).map(index => bible.verses[index]), first = verses[0], last = verses[verses.length - 1];
  if (first.bookId !== last.bookId) return '오늘 읽은 말씀에서';
  return `방금 읽은 ${first.bookName} ${first.chapter === last.chapter ? `${first.chapter}장` : `${first.chapter}~${last.chapter}장`}에서`;
}

function Progress({ count, size }: { count: number; size: number }) {
  const tint = useTint();
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={`${size}문제 가운데 ${count}문제를 풀었습니다`} style={styles.pieces}>
    {Array.from({ length: size }, (_, index) => <View key={index} style={[styles.piece, { backgroundColor: index < count ? tint.mainStrong : tint.mistEdge }]} />)}
  </View>;
}

// 새 장면이 살짝 떠오르며 들어옵니다.
function Enter({ children, style, from = 'right' }: { children: ReactNode; style?: object; from?: 'right' | 'below' }) {
  const { reduceMotion } = useAppearance();
  const [show] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(show, { toValue: 1, duration: motion.base, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    animation.start();
    return () => animation.stop();
  }, [show]);
  const move = show.interpolate({ inputRange: [0, 1], outputRange: [reduceMotion ? 0 : 40, 0] });
  return <Animated.View style={[style, { opacity: show, transform: [from === 'right' ? { translateX: move } : { translateY: move }] }]}>{children}</Animated.View>;
}

function Intro({ minutes, place, count, onStart }: { minutes: number; place: string; count: number; onStart: () => void }) {
  const tint = useTint(), insets = useSafeAreaInsets();
  return <Enter style={styles.body}>
    <View style={styles.intro}>
      <View accessible accessibilityRole="header" accessibilityLabel={`${minutes}분을 채웠습니다`} style={styles.filled}>
        <Text style={[styles.minutes, { color: tint.mainStrong }]}>{minutes}</Text>
        <Text style={[styles.unit, { color: tint.mainDeep }]}>분을 채웠습니다</Text>
      </View>
      <Text style={styles.line}>{count > 0 ? `${place}\n${counts[count - 1]} 문제만 풀면 오늘 칸이 채워집니다` : '오늘 칸을 채울 수 있습니다'}</Text>
    </View>
    <View style={{ paddingHorizontal: 24, paddingBottom: Math.max(24, insets.bottom) }}><BigButton label={count > 0 ? '복습 시작' : '오늘 칸 채우기'} onPress={onStart} /></View>
  </Enter>;
}

const heads = { choice: '읽은 내용', truth: '맞을까요, 아닐까요?', blank: '빈칸에 들어갈 말을 골라 주세요', match: '서로 어울리는 것끼리 이어 주세요' };
const cheers = ['맞았습니다!', '정확합니다!', '잘 기억하셨어요!'];
function Ask({ question, again, turn, onNext }: { question: Question; again: boolean; turn: number; onNext: (right: boolean) => void }) {
  const tint = useTint(), insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [picked, setPicked] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [tall, setTall] = useState(0); // 빈칸이 채워지며 줄이 줄어도 아래 보기가 움직이지 않게 합니다.
  const matching = question.kind === 'match', answered = matching ? joined : picked !== null;
  const right = matching || picked === question.answer;
  const title = matching ? '모두 이었습니다!' : right ? cheers[turn % cheers.length] : '아쉬워요';
  const verse = bible.verses[question.verse];
  // 다시 낼 때는 자리만 외워 맞히지 않게 보기의 차례를 바꿉니다.
  const options = question.kind === 'match' ? [] : again && question.kind !== 'truth' ? [...question.options.slice(1), question.options[0]] : question.options;
  const pick = (option: string) => {
    if (question.kind === 'match' || picked !== null) return;
    const good = option === question.answer;
    setPicked(option);
    haptic(good ? 'success' : 'light');
    AccessibilityInfo.announceForAccessibility(good ? '맞았습니다' : `아쉬워요. 답은 ${question.answer}입니다`);
  };
  const toneOf = (option: string): Tone => picked === null || matching ? 'mist' : option === question.answer ? 'main' : 'stone';
  return <Enter style={styles.body}>
    <ScrollView style={styles.ask} contentContainerStyle={styles.askInside} showsVerticalScrollIndicator={false}>
      <Text style={[styles.head2, { color: tint.mainDeep }]}>{again ? `한 번 더. ${heads[question.kind]}` : heads[question.kind]}</Text>
      {question.kind === 'blank' ? <>
        <Text accessibilityRole="header" accessibilityLabel={`${question.before}${answered ? question.answer : ' 빈칸 '}${question.after}`}
          onLayout={event => { if (!answered) setTall(event.nativeEvent.layout.height); }} style={[styles.verse, { minHeight: tall }]}>{question.before}
          <Text style={[{ backgroundColor: answered ? tint.main : tint.mainPale, color: tint.mainDeep }, !answered && [styles.hole, { textDecorationColor: tint.mainStrong }]]}>
            {answered ? question.answer : '\u00A0'.repeat(12)}</Text>{question.after}</Text>
        <Text style={styles.place}>{addressOf(verse)}</Text>
      </> : question.kind !== 'match' && <Text accessibilityRole="header" style={styles.question}>{question.ask}</Text>}
      {question.kind === 'match' ? <Match question={question} onDone={() => { setJoined(true); haptic('success'); AccessibilityInfo.announceForAccessibility('모두 이었습니다'); }} />
        : <View style={question.kind === 'truth' ? styles.pair : styles.options}>{options.map(option => <Raised key={option} tone={toneOf(option)} radius={18}
          disabled={answered} accessibilityState={{ disabled: answered, selected: option === picked }} onPress={() => pick(option)}
          style={[question.kind === 'truth' && styles.half, answered && option !== question.answer && option !== picked && styles.faded]}
          faceStyle={[styles.option, question.kind === 'truth' && styles.tall]}>
          <Text style={[styles.optionText, { color: tint.mainDeep }]}>{option}</Text>
          {answered && option === question.answer && <LineIcon name="check" size={18} color={tint.mainDeep} />}
          {answered && option === picked && !right && <LineIcon name="close" size={16} color={colors.muted} />}
        </Raised>)}</View>}
    </ScrollView>
    {answered && <Enter from="below" style={[styles.panel, { backgroundColor: right ? tint.mainPale : tint.stone, paddingBottom: Math.max(24, insets.bottom) }]}>
      <Text style={[styles.title, { color: tint.mainDeep }]}>{title}</Text>
      {!matching && <>
        {!right && <Text style={[styles.answer, { color: tint.mainDeep }]}>답은 {question.answer}입니다{again ? '' : '. 끝에 한 번 더 풀어 볼게요.'}</Text>}
        {/* 빈칸 채우기는 위에 말씀이 이미 채워져 있어 다시 보여 주지 않습니다. */}
        {question.kind !== 'blank' && <ScrollView style={{ maxHeight: height * 0.24, flexGrow: 0 }} showsVerticalScrollIndicator={false}>
          <Text style={[styles.proof, { color: tint.mainDeep }]}><Proof text={verse.text} words={question.words} /></Text>
          <Text style={[styles.proofPlace, { color: tint.mainDeep }]}>{addressOf(verse)}</Text>
        </ScrollView>}
      </>}
      <BigButton label="계속" onPress={() => onNext(right)} />
    </Enter>}
  </Enter>;
}
// 답이 되는 말에 형광펜처럼 색을 깝니다.
function Proof({ text, words }: { text: string; words: string }) {
  const tint = useTint(), at = text.indexOf(words);
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<Text style={{ backgroundColor: tint.main, color: tint.mainDeep }}>{words}</Text>{text.slice(at + words.length)}</>;
}

// 왼쪽과 오른쪽을 하나씩 눌러 잇습니다. 잘못 이으면 살짝 흔들리고 다시 고를 수 있습니다.
function Match({ question, onDone }: { question: Extract<Question, { kind: 'match' }>; onDone: () => void }) {
  const { reduceMotion } = useAppearance();
  const tint = useTint();
  const [held, setHeld] = useState<{ side: 'left' | 'right'; text: string } | null>(null);
  const [joined, setJoined] = useState<string[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [shake] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const press = (side: 'left' | 'right', text: string) => {
    if (held === null || held.side === side) { setHeld(held?.text === text ? null : { side, text }); return; }
    const left = side === 'left' ? text : held.text, right = side === 'right' ? text : held.text;
    setHeld(null);
    if (question.pairs.some(pair => pair.left === left && pair.right === right)) {
      const all = [...joined, left, right];
      setJoined(all);
      if (all.length === question.pairs.length * 2) onDone();
      else { haptic('select'); AccessibilityInfo.announceForAccessibility('이었습니다'); }
      return;
    }
    haptic('light');
    AccessibilityInfo.announceForAccessibility('다시 이어 보세요');
    setMissed([left, right]);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMissed([]), 420);
    if (reduceMotion) return;
    shake.setValue(0);
    Animated.timing(shake, { toValue: 1, duration: 380, easing: Easing.linear, useNativeDriver: native }).start();
  };
  const over = joined.length === question.pairs.length * 2; // 다 이으면 짝끼리 나란히 놓아 한 번 더 보게 합니다.
  const move = shake.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, -7, 7, -5, 5, 0] });
  const cell = (side: 'left' | 'right', text: string) => {
    const done = joined.includes(text), wrong = missed.includes(text), on = held?.text === text || over;
    return <Animated.View key={text} style={[wrong && { transform: [{ translateX: move }] }, done && !over && styles.joined]}>
      <Raised tone={on ? 'main' : done ? 'pale' : wrong ? 'stone' : 'mist'} radius={16} disabled={done} accessibilityState={{ selected: on, disabled: done }}
        accessibilityLabel={`${text}${done ? '. 이었습니다' : ''}`} onPress={() => press(side, text)} faceStyle={styles.cell}>
        <Text style={[styles.cellText, side === 'left' && styles.cellLeft, { color: tint.mainDeep }]}>{text}</Text>
      </Raised>
    </Animated.View>;
  };
  return <View style={styles.pair}>
    <View style={[styles.half, styles.column]}>{question.pairs.map(pair => cell('left', pair.left))}</View>
    <View style={[styles.half, styles.column]}>{(over ? question.pairs.map(pair => pair.right) : question.rights).map(right => cell('right', right))}</View>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { flex: 1 },
  body: { flex: 1 },
  head: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 16, paddingRight: 24 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pieces: { flex: 1, flexDirection: 'row', gap: 8 },
  piece: { flex: 1, height: 8, borderRadius: 4 },
  intro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, paddingHorizontal: 24 },
  filled: { alignItems: 'center' },
  minutes: { fontFamily: serif, fontSize: 160, lineHeight: 180 },
  unit: { fontSize: 28, lineHeight: 40, fontWeight: '800' },
  line: { color: colors.muted, fontSize: 16, lineHeight: 25, textAlign: 'center' },
  ask: { flex: 1 },
  askInside: { paddingHorizontal: 24, paddingVertical: 16, gap: 16 },
  head2: { fontSize: 14, lineHeight: 21, fontWeight: '700' },
  question: { color: colors.navy, fontSize: 23, lineHeight: 35, fontWeight: '800', marginBottom: 16 },
  verse: { color: colors.navy, fontFamily: serif, fontSize: 21, lineHeight: 36 },
  hole: { textDecorationLine: 'underline' },
  place: { color: colors.muted, fontSize: 14, lineHeight: 21, marginBottom: 8 },
  options: { gap: 8 },
  pair: { flexDirection: 'row', gap: 16 },
  half: { flex: 1 },
  option: { minHeight: 58, flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingHorizontal: 16, paddingVertical: 16 },
  tall: { minHeight: 76, justifyContent: 'center' },
  optionText: { flexShrink: 1, fontSize: 17, lineHeight: 25, fontWeight: '600' },
  faded: { opacity: 0.45 },
  column: { gap: 16 },
  joined: { opacity: 0.5 },
  cell: { height: 84, paddingHorizontal: 8 },
  cellText: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  cellLeft: { fontWeight: '700' },
  panel: { gap: 8, paddingHorizontal: 24, paddingTop: 24 },
  title: { fontSize: 20, lineHeight: 29, fontWeight: '800' },
  answer: { fontSize: 15, lineHeight: 23, fontWeight: '600' },
  proof: { fontFamily: serif, fontSize: 17, lineHeight: 28 },
  proofPlace: { fontSize: 13, lineHeight: 20, marginBottom: 8 },
});
