import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef, releaseCapture } from 'react-native-view-shot';

import { AppText as Text } from '../components/AppText';
import { Confetti } from '../components/Confetti';
import { LineIcon } from '../components/LineIcon';
import { Mark } from '../components/Mark';
import { BigButton, Raised } from '../components/Raised';
import type { Tone } from '../components/Raised';
import { Pressable } from '../components/Touch';
import { Brand } from '../components/Welcome';
import { bible } from '../data/bible';
import { defaultGoal, roundOn } from '../domain/daily-reading';
import type { Question } from '../domain/quiz';
import { haptic } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { useDailyReading } from '../state/DailyReading';
import { dayOf, placeOf, quizOf } from '../state/dayQuiz';
import { Tinted, useTint } from '../state/Tint';
import { useToday } from '../state/useToday';
import { colors, motion, serif, verdicts } from '../theme';

const native = Platform.OS !== 'web';
const counts = ['한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const addressOf = ({ bookName, chapter, verse }: { bookName: string; chapter: number; verse: number }) => `${bookName} ${chapter}장 ${verse}절`;

// 채운 칸에서 원할 때 푸는 복습 퀴즈입니다. 칭찬 화면 끝에서 권하고, 길에서 칸을 누르면 며칠 뒤에도 풀 수 있습니다.
export default function QuizScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const daily = useDailyReading();
  const { background } = useAppearance();
  if (!daily.ready) return <View style={[styles.screen, { backgroundColor: background }]}><ActivityIndicator color={colors.navy} style={styles.loading} /></View>;
  return <Quiz date={date ?? ''} />;
}

function Quiz({ date }: { date: string }) {
  const daily = useDailyReading();
  const { solve, finish } = daily;
  const { background } = useAppearance();
  const today = useToday();
  // 푸는 동안 문제와 색이 바뀌지 않도록 처음 열 때의 기록으로 정해 둡니다.
  const [start] = useState(() => {
    const day = daily.on(today), at = day.trail.findIndex(step => step.date === date), step = day.trail[at];
    const quiz = step ? quizOf(step, day, (day.goal ?? defaultGoal).quiz) : [], all = quiz.map((_, index) => index);
    // 오늘 풀다가 나갔으면 남은 문제부터, 이미 다 푼 날은 처음부터 다시 풉니다.
    const left = step && !step.quiz && day.today.date === date ? all.filter(index => !day.today.solved.includes(index)) : all;
    return { quiz, left: left.length > 0 ? left : all, round: step ? roundOn(day, date) : daily.round, number: step ? dayOf(at) : 1, place: step ? placeOf(step) : '' };
  });
  const { quiz } = start, none = quiz.length === 0;
  // again은 한 번 틀려서 끝에 다시 내는 문제입니다.
  const [queue, setQueue] = useState(() => start.left.map(index => ({ index, again: false })));
  const [turn, setTurn] = useState(0);
  const [firsts, setFirsts] = useState<Record<number, boolean>>({}); // 문제마다 처음 고른 답이 맞았는지
  const now = queue[0] as typeof queue[number] | undefined;
  const cleared = quiz.length - new Set(queue.map(({ index }) => index)).size;

  useEffect(() => { if (none) router.replace('/'); }, [none]);
  // 나가도 오늘 푼 문제는 남습니다. 길에서 이어서 풀 수 있습니다.
  const leave = () => { router.back(); router.navigate('/'); };
  const next = (right: boolean) => {
    if (!now) return;
    const rest = queue.slice(1), over = right || now.again;
    if (!now.again) setFirsts({ ...firsts, [now.index]: right });
    if (over) solve(date, now.index);
    if (over && rest.length === 0) finish(date);
    setQueue(over ? rest : [...rest, { index: now.index, again: true }]);
    setTurn(turn + 1);
  };
  if (none) return null;
  return <Tinted round={start.round}><SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: background }]}>
    <View style={styles.head}>
      <Pressable haptic="light" accessibilityRole="button" accessibilityLabel="퀴즈 닫기" onPress={leave} style={styles.close}>
        <LineIcon name="close" size={18} color={colors.muted} />
      </Pressable>
      <Progress count={cleared} size={quiz.length} />
    </View>
    {now ? <Ask key={turn} question={quiz[now.index]} again={now.again} onNext={next} />
      : <Finish number={start.number} place={start.place} marks={quiz.map((_, index) => firsts[index] ?? null)} onClose={leave} />}
  </SafeAreaView></Tinted>;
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

// 다 풀면 길의 그 칸에 테두리가 하나 더 둘러집니다. 여기서 둘러지는 모습을 먼저 보여 줍니다.
const disc = 132, hoop = 184, hoopLine = 9;
// 다 풀면 칭찬하고, 결과를 그림으로 자랑할 수 있습니다(2026-12-30 예랑님 요청). 그림에는 답이 드러나지 않게 맞고 틀린 칸의 색만 넣습니다.
// marks는 문제마다 처음 고른 답이 맞았는지이고, 앞서 풀어 둔 문제는 null입니다.
function Finish({ number, place, marks, onClose }: { number: number; place: string; marks: (boolean | null)[]; onClose: () => void }) {
  const tint = useTint(), insets = useSafeAreaInsets();
  const { reduceMotion } = useAppearance();
  const [grow] = useState(() => new Animated.Value(0));
  const [burst, setBurst] = useState(false);
  const [sharing, setSharing] = useState(false);
  const card = useRef<ComponentRef<typeof View>>(null);
  const count = marks.length, clean = marks.every(mark => mark === true);
  const title = count === 1 ? clean ? '한 번에 맞혔어요!' : '퀴즈까지 풀었어요!' : `${counts[count - 1]} 문제를 ${clean ? '한 번에 다 맞혔어요!' : '모두 풀었어요!'}`;
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(title);
    const animation = Animated.sequence([Animated.delay(250), Animated.spring(grow, { toValue: 1, stiffness: 260, damping: 11, mass: 0.9, useNativeDriver: native })]);
    animation.start();
    const timer = setTimeout(() => { haptic('finish'); setBurst(true); }, 380);
    return () => { clearTimeout(timer); animation.stop(); };
  }, [grow, title]);
  const share = async () => {
    if (sharing) return;
    setSharing(true);
    let uri: string | null = null;
    try {
      uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: '퀴즈 결과 자랑하기' });
    } catch { /* 공유 창을 닫았거나 열 수 없으면 그대로 둡니다. */ }
    if (uri && native) releaseCapture(uri);
    setSharing(false);
  };
  const discs = <>
    <View style={[styles.disc, { top: (hoop - disc) / 2 + 5, backgroundColor: tint.mainEdge }]} />
    <View style={[styles.disc, { top: (hoop - disc) / 2 - 4, backgroundColor: tint.main }]}><Text style={[styles.discNumber, { color: tint.mainDeep }]}>{number}</Text></View>
  </>;
  const result = <>
    <Text accessibilityRole="header" style={[styles.unit, { color: tint.mainDeep }]}>{title}</Text>
    <View accessible accessibilityLabel={`${count}문제 가운데 ${marks.filter(mark => mark !== false).length}문제를 한 번에 맞혔습니다`} style={styles.squares}>
      {marks.map((mark, index) => <View key={index} style={[styles.square, { backgroundColor: mark === null ? tint.mainEdge : verdicts[mark ? 'right' : 'wrong'].main }]} />)}
    </View>
  </>;
  return <View style={styles.body}>
    {burst && !reduceMotion && <Confetti />}
    <View style={styles.intro}>
      <View style={styles.medal}>
        <Animated.View style={[styles.hoop, { borderColor: tint.mainStrong, opacity: grow.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
          transform: [{ scale: grow.interpolate({ inputRange: [0, 1], outputRange: [reduceMotion ? 1 : 1.7, 1] }) }] }]} />
        {discs}
      </View>
      {result}
      <Text style={styles.line}>{place}, 읽고 복습까지 마쳤습니다</Text>
    </View>
    {/* 자랑하기로 보내는 그림입니다. 화면 밖에 있어 보이지 않고, 받는 사람이 어떤 앱인지 알 수 있게 로고와 이름을 넣습니다. */}
    <View ref={card} collapsable={false} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.sent}>
      <View style={styles.medal}><View style={[styles.hoop, { borderColor: tint.mainStrong }]} />{discs}</View>
      {result}
      <Text style={styles.line}>{number}번째 날 · {place}</Text>
      <View style={styles.sentBrand}><Brand /><Text style={styles.sentLine}>매일 조금씩 읽고 퀴즈로 익히는 성경</Text></View>
    </View>
    <View style={[styles.ends, { paddingBottom: Math.max(24, insets.bottom) }]}>
      <BigButton label="마치기" onPress={onClose} />
      <BigButton tone="mist" label="자랑하기" disabled={sharing} busy={sharing ? <ActivityIndicator color={tint.mainDeep} /> : undefined} onPress={share} />
    </View>
  </View>;
}

const heads = { choice: '읽은 내용', truth: '맞을까요, 아닐까요?', blank: '빈칸에 들어갈 말을 골라 주세요', match: '서로 어울리는 것끼리 이어 주세요' };
// 맞히면 어떤 문제든 "정답입니다!" 하나로 말합니다(2026-12-29 예랑님 요청). 성경 구절을 그대로 옮긴 곳에는 큰따옴표를 붙입니다.
function Ask({ question, again, onNext }: { question: Question; again: boolean; onNext: (right: boolean) => void }) {
  const tint = useTint(), insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [picked, setPicked] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [tall, setTall] = useState(0); // 빈칸이 채워지며 줄이 줄어도 아래 보기가 움직이지 않게 합니다.
  const matching = question.kind === 'match', answered = matching ? joined : picked !== null;
  const right = matching || picked === question.answer;
  const title = right ? '정답입니다!' : '아쉬워요', verdict = verdicts[right ? 'right' : 'wrong'], deep = { color: verdict.deep };
  const verse = bible.verses[question.verse];
  // 다시 낼 때는 자리만 외워 맞히지 않게 보기의 차례를 바꿉니다.
  const options = question.kind === 'match' ? [] : again && question.kind !== 'truth' ? [...question.options.slice(1), question.options[0]] : question.options;
  const pick = (option: string) => {
    if (question.kind === 'match' || picked !== null) return;
    const good = option === question.answer;
    setPicked(option);
    haptic(good ? 'success' : 'miss');
    AccessibilityInfo.announceForAccessibility(good ? '정답입니다' : `아쉬워요. 답은 ${question.answer}입니다`);
  };
  const toneOf = (option: string): Tone => picked === null || matching ? 'mist' : option === question.answer ? 'right' : option === picked ? 'wrong' : 'mist';
  return <Enter style={styles.body}>
    <ScrollView style={styles.ask} contentContainerStyle={styles.askInside} showsVerticalScrollIndicator={false}>
      <Text style={[styles.head2, { color: tint.mainDeep }]}>{again ? `한 번 더. ${heads[question.kind]}` : heads[question.kind]}</Text>
      {question.kind === 'blank' ? <>
        <Text accessibilityRole="header" accessibilityLabel={`${question.before}${answered ? question.answer : ' 빈칸 '}${question.after}`}
          onLayout={event => { if (!answered) setTall(event.nativeEvent.layout.height); }} style={[styles.verse, { minHeight: tall }]}>“{question.before}
          <Text style={[styles.hole, answered ? { color: verdicts.right.strong, textDecorationColor: verdicts.right.strong } : { textDecorationColor: tint.mainStrong }]}>
            {answered ? question.answer : '\u00A0'.repeat(12)}</Text>{question.after}”</Text>
        <Text style={styles.place}>{addressOf(verse)}</Text>
      </> : question.kind !== 'match' && <Text accessibilityRole="header" style={styles.question}>{question.ask}</Text>}
      {question.kind === 'match' ? <Match question={question} onDone={() => { setJoined(true); haptic('success'); AccessibilityInfo.announceForAccessibility('정답입니다'); }} />
        : <View style={question.kind === 'truth' ? styles.pair : styles.options}>{options.map(option => <Raised key={option} tone={toneOf(option)} radius={18} haptic="none"
          disabled={answered} accessibilityState={{ disabled: answered, selected: option === picked }} onPress={() => pick(option)}
          style={[question.kind === 'truth' && styles.half, answered && option !== question.answer && option !== picked && styles.faded]}
          faceStyle={[styles.option, question.kind === 'truth' && styles.tall]}>
          <Text style={[styles.optionText, { color: !answered ? tint.mainDeep : option === question.answer ? verdicts.right.deep : option === picked ? verdicts.wrong.deep : tint.mainDeep }]}>{option}</Text>
          {answered && (option === question.answer || option === picked) && <Mark still good={option === question.answer} size={22} />}
        </Raised>)}</View>}
    </ScrollView>
    {answered && <Enter from="below" style={[styles.panel, { backgroundColor: verdict.pale, paddingBottom: Math.max(24, insets.bottom) }]}>
      {/* 동그라미와 X는 위의 보기에 이미 붙어 있어 여기에는 말만 둡니다(2026-12-30 예랑님 요청). */}
      <Text accessibilityRole="header" style={[styles.title, deep]}>{title}</Text>
      {!matching && <>
        {!right && <Text style={[styles.answer, deep]}>답은 {question.answer}입니다{again ? '' : '. 끝에 한 번 더 풀어 볼게요.'}</Text>}
        {/* 빈칸 채우기는 위에 말씀이 이미 채워져 있어 다시 보여 주지 않습니다. */}
        {question.kind !== 'blank' && <ScrollView style={{ maxHeight: height * 0.24, flexGrow: 0 }} showsVerticalScrollIndicator={false}>
          <Text style={[styles.proof, deep]}>“<Proof text={verse.text} words={question.words} />”</Text>
          <Text style={[styles.proofPlace, deep]}>{addressOf(verse)}</Text>
        </ScrollView>}
      </>}
      <BigButton label="계속" tone={right ? 'right' : 'wrong'} onPress={() => onNext(right)} />
    </Enter>}
  </Enter>;
}
// 답이 되는 말에 밑줄을 긋습니다.
function Proof({ text, words }: { text: string; words: string }) {
  const at = text.indexOf(words);
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<Text style={{ textDecorationLine: 'underline', textDecorationColor: verdicts.right.strong }}>{words}</Text>{text.slice(at + words.length)}</>;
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
    if (held === null || held.side === side) { haptic('light'); setHeld(held?.text === text ? null : { side, text }); return; }
    const left = side === 'left' ? text : held.text, right = side === 'right' ? text : held.text;
    setHeld(null);
    if (question.pairs.some(pair => pair.left === left && pair.right === right)) {
      const all = [...joined, left, right];
      setJoined(all);
      if (all.length === question.pairs.length * 2) onDone();
      else { haptic('success'); AccessibilityInfo.announceForAccessibility('정답입니다'); }
      return;
    }
    haptic('miss');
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
    const done = joined.includes(text), wrong = missed.includes(text), on = held?.text === text;
    // 고르는 중인 칸은 진한 테두리만, 맞힌 칸은 파랗게 채우고 동그라미를 붙여 한눈에 다르게 보입니다.
    return <Animated.View key={text} style={wrong && { transform: [{ translateX: move }] }}>
      <Raised tone={done ? 'right' : wrong ? 'wrong' : 'mist'} radius={16} haptic="none" disabled={done} accessibilityState={{ selected: on, disabled: done }}
        accessibilityLabel={`${text}${done ? '. 정답' : ''}`} onPress={() => press(side, text)}
        faceStyle={[styles.cell, { borderColor: done ? verdicts.right.strong : on ? tint.mainStrong : 'transparent' }]}>
        <Text style={[styles.cellText, side === 'left' && styles.cellLeft, { color: done ? verdicts.right.deep : wrong ? verdicts.wrong.deep : tint.mainDeep }]}>{text}</Text>
        {done && <View style={styles.tick}><Mark still good size={18} /></View>}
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
  medal: { width: hoop, height: hoop, alignItems: 'center', justifyContent: 'center' },
  hoop: { ...StyleSheet.absoluteFill, borderRadius: hoop / 2, borderWidth: hoopLine },
  disc: { position: 'absolute', width: disc, height: disc, borderRadius: disc / 2, alignItems: 'center', justifyContent: 'center' }, // 두 겹을 살짝 어긋나게 놓아 길의 칸처럼 두께를 냅니다.
  discNumber: { fontSize: 54, lineHeight: 68, fontWeight: '800' },
  unit: { fontSize: 28, lineHeight: 40, fontWeight: '800', textAlign: 'center' },
  line: { color: colors.muted, fontSize: 16, lineHeight: 25, textAlign: 'center' },
  squares: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  square: { width: 28, height: 28, borderRadius: 8, borderCurve: 'continuous' },
  ends: { gap: 8, paddingHorizontal: 24 },
  sent: { position: 'absolute', left: -2000, top: 0, width: 390, height: 560, alignItems: 'center', justifyContent: 'center', gap: 24, paddingHorizontal: 24, backgroundColor: colors.paper },
  sentBrand: { alignItems: 'center', gap: 8, paddingTop: 16 },
  sentLine: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' },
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
  cell: { height: 84, paddingHorizontal: 16, borderWidth: 2.5 },
  tick: { position: 'absolute', top: 4, right: 4 },
  cellText: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  cellLeft: { fontWeight: '700' },
  panel: { gap: 8, paddingHorizontal: 24, paddingTop: 24 },
  title: { fontSize: 26, lineHeight: 36, fontWeight: '800' },
  answer: { fontSize: 15, lineHeight: 23, fontWeight: '600' },
  proof: { fontFamily: serif, fontSize: 17, lineHeight: 28 },
  proofPlace: { fontSize: 13, lineHeight: 20, marginBottom: 8 },
});
