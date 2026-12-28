import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText as Text } from '../components/AppText';
import { Appear } from '../components/Motion';
import { BigButton } from '../components/Raised';
import { Ruler } from '../components/Ruler';
import { BackBar } from '../components/ScreenFrame';
import { bible } from '../data/bible';
import { dayChoices, daysToRead, defaultGoal, minuteChoices, quizChoices, quizMinutes } from '../domain/daily-reading';
import { useAppearance } from '../state/Appearance';
import { useDailyReading } from '../state/DailyReading';
import { useDailyPath } from '../state/useDailyPath';
import { useToday } from '../state/useToday';
import { colors, serif } from '../theme';

const mark = bible.verses.findIndex(verse => verse.bookName === '마가복음');
const markText = bible.verses.slice(mark, bible.verses.findIndex(verse => verse.bookName === '누가복음'));

type Page = 'minutes' | 'quiz' | 'days';
const pages: Page[] = ['minutes', 'quiz', 'days'];
const titles: Record<Page, string> = { minutes: '하루에 몇 분\n읽을까요?', quiz: '복습 퀴즈는\n몇 문제가 좋을까요?', days: '며칠 연속에\n도전할까요?' };
const units: Record<Page, string> = { minutes: '분', quiz: '문제', days: '일' };

// 처음 가입하면 하루에 읽을 시간, 복습 퀴즈 문제 수, 연속 일수 목표를 스스로 정합니다. 나중에는 설정과 길에서 다시 엽니다.
export default function GoalScreen() {
  const { background } = useAppearance();
  const { goal, chooseGoal } = useDailyReading();
  const { streak } = useDailyPath(useToday());
  const [first] = useState(goal === null);
  const [before] = useState(goal?.days);
  const { next } = useLocalSearchParams<{ next?: string }>(); // 칭찬 화면에서 다음 목표를 정하러 왔으면 며칠만 고르고, 끝나면 길로 돌아갑니다.
  const [page, setPage] = useState<Page>(next === 'path' ? 'days' : 'minutes');
  const [picked, setPicked] = useState(() => {
    const start = goal ?? defaultGoal;
    // 목표를 이룬 뒤에는 다음 목표를 먼저 가리킵니다.
    return goal && streak >= goal.days ? { ...start, days: dayChoices.find(item => item > streak) ?? start.days } : start;
  });
  const pick = (part: Page) => (value: number) => setPicked(now => ({ ...now, [part]: value }));
  const leave = () => {
    if (!router.canGoBack()) { router.replace('/'); return; }
    router.back();
    if (next === 'path') router.navigate('/');
  };
  const save = () => { chooseGoal(picked); if (first) router.replace('/'); else leave(); };
  const at = pages.indexOf(page), opened = next === 'path' ? pages.length - 1 : 0; // 이 화면을 연 장
  const { minutes, quiz, days } = picked;
  return <SafeAreaView style={[styles.screen, { backgroundColor: background }]}>
    <View style={styles.bar}>{(!first || at > opened) && <BackBar onPress={() => at > opened ? setPage(pages[at - 1]) : leave()} />}</View>
    <Appear key={page} order={0}>
      <Text accessibilityRole="header" style={styles.title}>{titles[page]}</Text>
    </Appear>
    <View style={styles.middle}>
      <View style={styles.value}>
        <Text style={styles.number}>{picked[page]}</Text>
        <Text style={styles.unit}>{units[page]}</Text>
      </View>
      {page === 'minutes' && <Ruler key={page} label="하루에 읽을 시간, 분" values={minuteChoices} value={minutes} onChange={pick(page)} gap={16} labelOf={item => item % 5 === 0 || item === minuteChoices[0] ? String(item) : null} />}
      {page === 'quiz' && <Ruler key={page} label="복습 퀴즈 문제 수" values={quizChoices} value={quiz} onChange={pick(page)} gap={48} labelOf={String} />}
      {page === 'days' && <Ruler key={page} label="연속 일수 목표, 일" values={dayChoices} value={days} onChange={pick(page)} gap={64} labelOf={String} />}
      <Text style={styles.hint}>{page === 'minutes' ? `마가복음을 ${daysToRead(markText, minutes)}일쯤이면 다 읽습니다.`
        : page === 'quiz' ? `읽고 나서 원할 때만 풉니다. ${quizMinutes(quiz)}분쯤 걸립니다.` : '하루를 빠뜨려도 한 번은 이어 드립니다.'}</Text>
    </View>
    <View style={styles.bottom}>
      {page !== 'days' ? <BigButton label="다음" onPress={() => setPage(pages[at + 1])} />
        : <BigButton label={first || days !== before ? `${days}일 도전하기` : '저장하기'} onPress={save} />}
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: { height: 60 },
  title: { color: colors.navy, fontSize: 28, lineHeight: 40, fontWeight: '800', paddingHorizontal: 24 },
  middle: { flex: 1, justifyContent: 'center', gap: 24 },
  value: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 8 },
  number: { color: colors.navy, fontFamily: serif, fontSize: 104, lineHeight: 120 }, // 앱의 색이 바뀌어도 늘 먹색입니다(2026-12-29 예랑님 요청).
  unit: { color: colors.navy, fontSize: 22, fontWeight: '700' },
  hint: { color: colors.muted, fontSize: 15, lineHeight: 22, textAlign: 'center', paddingHorizontal: 24 },
  bottom: { paddingHorizontal: 24, paddingBottom: 24 },
});
