import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef, releaseCapture } from 'react-native-view-shot';

import { AppText as Text } from '../components/AppText';
import { Confetti } from '../components/Confetti';
import { Laurel, leafSteps } from '../components/Laurel';
import { BigButton } from '../components/Raised';
import { Stretch } from '../components/StreakCard';
import { bible } from '../data/bible';
import { isMark } from '../domain/daily-reading';
import { aheadOf, cheerFor, markTitle, stretchOf } from '../domain/praise';
import { haptic } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { reminderLabel, useDailyReminder } from '../state/DailyReminder';
import { Tinted, useTint } from '../state/Tint';
import { useDailyPath } from '../state/useDailyPath';
import { useToday } from '../state/useToday';
import { colors, serif, tints } from '../theme';

const native = Platform.OS !== 'web';
type Page = 'today' | 'streak' | 'mark' | 'remind';

// 복습 퀴즈를 끝까지 풀어 오늘 칸을 채우면 나오는 칭찬 화면입니다. 오늘 읽은 것, 이어 온 날, 중간 목표를 한 장씩 넘기며 크게 축하합니다.
export default function DoneScreen() {
  const today = useToday();
  const path = useDailyPath(today);
  const { trail, streak, left, won, round, roundAt } = path;
  const { background } = useAppearance();
  const reminder = useDailyReminder();
  const [page, setPage] = useState<Page>('today');
  // 이어 온 날이 끊겼던 사람도 채운 칸으로 중간 목표를 이룹니다.
  const crowned = won || isMark(streak) || isMark(trail.length);
  // 첫날과 중간 목표를 이룬 날에만 알림을 권합니다. 한 번 켜면 다시 묻지 않습니다.
  const offers = reminder.ready && !reminder.setting.enabled && (streak === 1 || isMark(streak));
  const [asked, setAsked] = useState(false);

  const close = () => { router.back(); router.navigate('/'); };
  const after = (from: Page) => {
    if (from === 'today') setPage('streak');
    else if (from === 'streak' && crowned) setPage('mark');
    else if (from !== 'remind' && offers) setPage('remind');
    else close();
  };
  const accept = () => { setAsked(true); reminder.setEnabled(true); };
  const promised = asked && !reminder.busy && reminder.setting.enabled;
  // 스스로 정한 목표를 이룬 날에는 마지막 장에서 다음 색으로 넘어갑니다. 그 앞 장까지는 오늘 채운 칸의 색입니다.
  const marked = page === 'mark', shade = marked ? round : roundAt(trail.length - 1);
  return <Tinted round={shade}><SafeAreaView style={[styles.screen, { backgroundColor: marked ? tints[shade % tints.length].main : background }]}>
    {page === 'today' && <TodayPage path={path} onNext={() => after('today')} />}
    {page === 'streak' && <StreakPage path={path} onNext={() => after('streak')} />}
    {page === 'mark' && <MarkPage path={path} onNext={() => after('mark')}
      onGoal={left <= 0 ? () => router.replace({ pathname: '/goal', params: { next: 'path' } }) : undefined} />}
    {page === 'remind' && <>
      <View style={styles.body}>
        <Text accessibilityRole="header" style={styles.ask}>{promised ? '좋아요!\n내일 또 만나요' : '내일도 잊지 않게\n알려 드릴까요?'}</Text>
        {promised ? <Text role="alert" style={styles.line}>내일 {reminderLabel(reminder.setting)}에 알려 드리겠습니다.{'\n'}시각은 설정에서 바꿀 수 있습니다.</Text>
          : asked && reminder.message ? <Text role="alert" style={styles.line}>{reminder.message}</Text>
            : <Text style={styles.line}>매일 {reminderLabel(reminder.setting)}에 한 번 알려 드리고,{'\n'}연속이 끊길 것 같은 날에는{'\n'}밤 9시에 한 번 더 알려 드립니다.</Text>}
      </View>
      <View style={styles.buttons}>
        {asked && !reminder.busy ? <BigButton label="마치기" onPress={close} /> : <>
          <BigButton label="알림 받기" disabled={reminder.busy} onPress={accept} />
          <BigButton quiet label="나중에" disabled={reminder.busy} onPress={close} />
        </>}
      </View>
    </>}
  </SafeAreaView></Tinted>;
}
type PageProps = { path: ReturnType<typeof useDailyPath>; onNext: () => void };

// 차례로 튀어나오게 합니다. '동작 줄이기'에서는 처음부터 다 보입니다.
function usePops(count: number, start: number, step: number, feel: 'press' | 'select' | null = 'press') {
  const { reduceMotion } = useAppearance();
  const [values] = useState(() => Array.from({ length: count }, () => new Animated.Value(0)));
  useEffect(() => {
    if (reduceMotion) { values.forEach(value => value.setValue(1)); return; }
    const timers = values.map((value, index) => setTimeout(() => {
      if (feel) haptic(feel);
      Animated.spring(value, { toValue: 1, stiffness: 320, damping: 11, mass: 0.9, useNativeDriver: native }).start();
    }, start + index * step));
    return () => timers.forEach(clearTimeout);
  }, [values, reduceMotion, start, step, feel]);
  return values.map(value => ({ opacity: value.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' as const }),
    transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [reduceMotion ? 1 : 0.3, 1] }) }] }));
}
// 정해진 순간에 종이 조각을 터뜨리고 크게 진동합니다.
function useBurst(delay: number, words: string) {
  const { reduceMotion } = useAppearance();
  const [on, setOn] = useState(false);
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(words);
    const timer = setTimeout(() => { haptic('finish'); setOn(true); }, delay);
    return () => clearTimeout(timer);
  }, [delay, words]);
  return on && !reduceMotion;
}
// 숫자가 0에서 끝까지 빠르게 올라갑니다.
function CountUp({ to, delay }: { to: number; delay: number }) {
  const { reduceMotion } = useAppearance();
  const [shown, setShown] = useState(reduceMotion ? to : 0);
  useEffect(() => {
    if (reduceMotion) return;
    const begin = Date.now() + delay;
    const timer = setInterval(() => {
      const part = Math.min(1, Math.max(0, (Date.now() - begin) / 700));
      setShown(Math.round(to * (1 - (1 - part) ** 3)));
      if (part === 1) clearInterval(timer);
    }, 32);
    return () => clearInterval(timer);
  }, [to, delay, reduceMotion]);
  return <>{shown}</>;
}

// 1장. 칭찬의 말이 한 글자씩 튀어나오고 오늘 읽은 양이 올라갑니다.
function TodayPage({ path, onNext }: PageProps) {
  const { trail, goal, daily } = path;
  const tint = useTint();
  const step = trail[trail.length - 1], cheer = cheerFor(trail.length), letters = [...cheer];
  const spoken = daily.on(step.date).today.seconds;
  const minutes = Math.max(goal.minutes, Math.floor(spoken / 60)), verses = step.to - step.from + 1;
  const first = bible.verses[step.from];
  const ended = bible.verses.slice(step.from, step.to + 1).findLast((verse, at) => bible.verses[step.from + at + 1]?.bookId !== verse.bookId);
  const words = usePops(letters.length, 250, 70, 'select'), facts = usePops(2, 1100, 220);
  const burst = useBurst(300, `${cheer} 오늘 ${minutes}분 동안 ${verses}절을 읽었습니다.`);
  // 낱말 가운데에서 줄이 바뀌지 않게 낱말마다 묶습니다.
  const groups = cheer.split(' ').map((word, index, all) => ({ word, start: all.slice(0, index).join(' ').length + (index > 0 ? 1 : 0) }));
  return <>
    {burst && <Confetti />}
    {burst && <Confetti delay={800} count={40} />}
    <View style={styles.body}>
      <View accessible accessibilityRole="header" accessibilityLabel={cheer} style={styles.letters}>
        {groups.map(({ word, start }) => <View key={start} style={styles.word}>{[...word].map((letter, index) =>
          <Animated.View key={index} style={words[start + index]}><Text style={[styles.cheer, { color: tint.mainStrong }]}>{letter}</Text></Animated.View>)}</View>)}
      </View>
      <Text style={styles.line}>{ended ? `${ended.bookName}${hasFinal(ended.bookName) ? '을' : '를'} 끝까지 읽었습니다` : `${first.bookName} ${first.chapter}장, 오늘 목표를 채웠습니다`}</Text>
      <View style={styles.facts}>
        <Animated.View style={[styles.fact, { backgroundColor: tint.main }, facts[0]]}><Text style={[styles.factNumber, { color: tint.mainDeep }]}><CountUp to={minutes} delay={1100} /></Text><Text style={[styles.factUnit, { color: tint.mainDeep }]}>분 읽음</Text></Animated.View>
        <Animated.View style={[styles.fact, { backgroundColor: tint.mainPale }, facts[1]]}><Text style={[styles.factNumber, { color: tint.mainDeep }]}><CountUp to={verses} delay={1320} /></Text><Text style={[styles.factUnit, { color: tint.mainDeep }]}>절 읽음</Text></Animated.View>
      </View>
    </View>
    <Buttons delay={1500}><BigButton label="계속" onPress={onNext} /></Buttons>
  </>;
}
// 마지막 글자에 받침이 있는지
const hasFinal = (word: string) => (word.charCodeAt(word.length - 1) - 0xAC00) % 28 > 0;

// 2장. 어제까지의 날 수가 밀려 올라가고 오늘의 날 수가 튀어나옵니다.
function StreakPage({ path, onNext }: PageProps) {
  const { streak, done, goal } = path;
  const { reduceMotion } = useAppearance();
  const tint = useTint();
  const [roll] = useState(() => new Animated.Value(0));
  const [line] = usePops(1, 1500, 0);
  const burst = useBurst(750, `${streak}일 연속입니다.`);
  useEffect(() => {
    if (reduceMotion) { roll.setValue(1); return; }
    const animation = Animated.sequence([Animated.delay(550), Animated.spring(roll, { toValue: 1, stiffness: 210, damping: 13, mass: 1, useNativeDriver: native })]);
    animation.start();
    return () => animation.stop();
  }, [roll, reduceMotion]);
  const stretch = stretchOf(streak, done, goal.days);
  return <>
    {burst && <Confetti count={90} />}
    {burst && <Confetti delay={600} />}
    <View style={styles.body}>
      <View accessible accessibilityRole="header" accessibilityLabel={`${streak}일 연속`} style={styles.streak}>
        <View>
          <Animated.View style={[styles.old, { opacity: roll.interpolate({ inputRange: [0, 0.5], outputRange: [1, 0], extrapolate: 'clamp' }),
            transform: [{ translateY: roll.interpolate({ inputRange: [0, 1], outputRange: [0, -150] }) }] }]}><Text style={[styles.number, { color: tint.stoneEdge }]}>{streak - 1}</Text></Animated.View>
          <Animated.View style={{ opacity: roll.interpolate({ inputRange: [0, 0.3], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [{ translateY: roll.interpolate({ inputRange: [0, 1], outputRange: [150, 0] }) }, { scale: roll.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
            <Text style={[styles.number, { color: tint.mainStrong }]}>{streak}</Text>
          </Animated.View>
        </View>
        <Text style={[styles.unit, { color: tint.mainDeep }]}>일 연속!</Text>
      </View>
      <Animated.View style={[styles.next, line]}>
        <Text style={styles.ahead}>{stretch.full ? `${streak}일을 모두 채웠습니다` : aheadOf(streak, goal.days)}</Text>
        <View style={styles.stretch}><Stretch count={stretch.count} size={stretch.size} lit={false} fresh delay={1700} /></View>
      </Animated.View>
    </View>
    <Buttons delay={1900}><BigButton label="계속" onPress={onNext} /></Buttons>
  </>;
}

// 3장. 중간 목표를 이룬 날에만 나옵니다. 화면이 색으로 가득 차고 흰 월계관 잎이 하나씩 자랍니다.
// 스스로 정한 목표를 이룬 날에는 다음 색으로 바뀌고, 그 색으로 길이 이어진다고 알려 줍니다.
function MarkPage({ path, onNext, onGoal }: PageProps & { onGoal?: () => void }) {
  const { streak, trail, goal, won } = path;
  const { reduceMotion } = useAppearance();
  const tint = useTint(), deep = { color: tint.mainDeep };
  const [grown, setGrown] = useState(reduceMotion ? leafSteps : 0);
  const [sharing, setSharing] = useState(false);
  const card = useRef<ComponentRef<typeof View>>(null);
  const linked = won || isMark(streak), days = linked ? streak : trail.length;
  const title = won ? streak === goal.days ? `${goal.days}일 목표 달성!` : `${goal.days}일을 또 채웠습니다!` : linked ? markTitle(streak) : `${days}칸을 채웠습니다`;
  const total = trail.reduce((sum, step) => sum + step.to - step.from + 1, 0);
  const [number, words] = usePops(2, 900, 350);
  const burst = useBurst(1000, title);
  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => setGrown(count => {
      if (count >= leafSteps) { clearInterval(timer); return count; }
      haptic('select');
      return count + 1;
    }), 110);
    return () => clearInterval(timer);
  }, [reduceMotion]);
  const share = async () => {
    if (sharing) return;
    setSharing(true);
    let uri: string | null = null;
    try {
      uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: '기록 자랑하기' });
    } catch { /* 공유 창을 닫았거나 열 수 없으면 그대로 둡니다. */ }
    if (uri && native) releaseCapture(uri);
    setSharing(false);
  };
  return <>
    <View ref={card} collapsable={false} style={[styles.body, { backgroundColor: tint.main }]}>
      <Laurel size={300} color={colors.paper} grown={grown}>
        <Animated.View style={[styles.crowned, number]}>
          <Text style={[styles.markNumber, deep, days > 99 && styles.markLong]}>{days}</Text>
          <Text style={[styles.markUnit, deep]}>{linked ? '일 연속' : '칸'}</Text>
        </Animated.View>
      </Laurel>
      <Animated.View style={[styles.words, words]}>
        <Text accessibilityRole="header" style={[styles.title, deep]}>{title}</Text>
        <Text style={[styles.onTint, deep]}>지금까지 말씀 {total}절을 읽었습니다</Text>
        <Text style={[styles.brand, deep]}>업바이블</Text>
      </Animated.View>
    </View>
    {burst && <Confetti light count={90} />}
    {burst && <Confetti light delay={700} />}
    {burst && <Confetti light delay={1500} />}
    <Buttons delay={1900}>
      {won && <Text style={[styles.onTint, styles.turn, deep]}>다음 칸부터 {tint.name} 길이 시작됩니다</Text>}
      <BigButton tone="pale" label={onGoal ? '다음 목표 정하기' : '계속'} onPress={onGoal ?? onNext} />
      <BigButton tone="paper" label="자랑하기" disabled={sharing} busy={sharing ? <ActivityIndicator color={tint.mainDeep} /> : undefined} onPress={share} />
    </Buttons>
  </>;
}

// 축하가 끝나갈 때 버튼이 떠오릅니다. 급한 사람은 떠오르기 전에도 누를 수 있습니다.
function Buttons({ delay, children }: { delay: number; children: ReactNode }) {
  const { reduceMotion } = useAppearance();
  const [show] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduceMotion) { show.setValue(1); return; }
    const animation = Animated.timing(show, { toValue: 1, duration: 300, delay, useNativeDriver: native });
    animation.start();
    return () => animation.stop();
  }, [show, delay, reduceMotion]);
  return <Animated.View style={[styles.buttons, { opacity: show }]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, paddingHorizontal: 24 },
  letters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16 },
  word: { flexDirection: 'row' },
  cheer: { fontFamily: serif, fontSize: 56, lineHeight: 74 },
  line: { color: colors.muted, fontSize: 16, lineHeight: 25, textAlign: 'center' },
  ask: { color: colors.navy, fontFamily: serif, fontSize: 32, lineHeight: 46, textAlign: 'center' },
  facts: { flexDirection: 'row', gap: 16, alignSelf: 'stretch' },
  fact: { flex: 1, alignItems: 'center', paddingVertical: 24, borderRadius: 24, borderCurve: 'continuous' },
  factNumber: { fontFamily: serif, fontSize: 52, lineHeight: 62 },
  factUnit: { fontSize: 15, lineHeight: 22, fontWeight: '700' },
  streak: { alignItems: 'center' },
  old: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  number: { fontFamily: serif, fontSize: 200, lineHeight: 220, textAlign: 'center' },
  unit: { fontSize: 34, lineHeight: 46, fontWeight: '800' },
  next: { alignSelf: 'stretch', alignItems: 'center', gap: 16 },
  ahead: { color: colors.navy, fontSize: 17, lineHeight: 26, fontWeight: '600', textAlign: 'center' },
  stretch: { alignSelf: 'stretch' },
  crowned: { alignItems: 'center' },
  markNumber: { fontFamily: serif, fontSize: 104, lineHeight: 118 },
  markLong: { fontSize: 76, lineHeight: 90 },
  markUnit: { fontSize: 18, lineHeight: 26, fontWeight: '700' },
  words: { alignItems: 'center', gap: 8 },
  title: { fontSize: 30, lineHeight: 42, fontWeight: '800', textAlign: 'center' },
  turn: { fontWeight: '700', marginBottom: 8 },
  onTint: { fontSize: 16, lineHeight: 25, textAlign: 'center' },
  brand: { fontFamily: serif, fontSize: 14, lineHeight: 22 },
  buttons: { gap: 8, paddingHorizontal: 24, paddingBottom: 24 },
});
