import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { bible } from '../data/bible';
import { reference } from '../domain/bible-model';
import { dayState, goalOn, nextUnread, planEndDate, planStatus } from '../domain/year-plan';
import type { YearPlan } from '../domain/year-plan';
import { useReader } from '../state/ReaderState';
import { colors } from '../theme';
import { AppText as Text } from './AppText';
import { LineIcon } from './LineIcon';
import { Pressable } from './Touch';

const total = bible.verses.length;
const number = (value: number) => String(value).replace(/\B(?=(\d{3})+$)/g, ',');
const dateLabel = (key: string) => {
  const [year, month, day] = key.split('-').map(Number);
  return `${year}년 ${month}월 ${day}일`;
};

// 1년 통독의 진도와 날짜별 달력입니다. 진도는 '읽기'에서 읽은 절만 셉니다.
export function YearPlanCard({ today, onRead }: { today: string; onRead: (id: string) => void }) {
  const { plan, position, startPlan, catchUpPlan, ready } = useReader();
  const [restarting, setRestarting] = useState(false);
  const current = bible.find(position) ?? bible.verses[0];
  const first = bible.verses[0];
  const start = (id: string) => { startPlan(id); setRestarting(false); onRead(id); };
  const startButtons = <View style={styles.buttons}>
    <Pressable feel="firm" haptic="light" accessibilityRole="button" disabled={!ready} onPress={() => start(first.id)} style={[styles.button, styles.primary]}>
      <Text style={[styles.buttonText, styles.primaryText]}>창세기 1장 1절부터 시작</Text>
    </Pressable>
    {current.id !== first.id && <Pressable feel="firm" haptic="light" accessibilityRole="button" disabled={!ready} onPress={() => start(current.id)} style={styles.button}>
      <Text style={styles.buttonText}>읽던 곳({reference(current)})부터 시작</Text>
    </Pressable>}
  </View>;

  if (!plan) return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.heading}>1년 통독</Text>
    <Text style={styles.body}>오늘부터 365일 동안 하루 {goalPreview}절씩 읽으면 성경 {number(total)}절을 모두 읽습니다.</Text>
    {startButtons}
  </View>;

  const status = planStatus(plan, today, total);
  const next = nextUnread(plan, total);
  return <View style={styles.card}>
    <View style={styles.headRow}>
      <Text accessibilityRole="header" style={styles.heading}>1년 통독</Text>
      <Text style={styles.small}>{dateLabel(planEndDate(plan))}까지</Text>
    </View>
    <View style={styles.bigRow}>
      <Text style={styles.big}>{status.phase === 'done' ? '다 읽었습니다' : status.phase === 'ended' ? '1년이 지났습니다' : `${status.dayNumber}일째`}</Text>
      <Text style={styles.percent}>{status.percent}%</Text>
    </View>
    <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel="1년 통독 진도"
      accessibilityValue={{ min: 0, max: total, now: status.read }}>
      <View style={[styles.fill, { width: `${status.percent}%` }]} />
    </View>
    <Text style={styles.body}>전체 {number(total)}절 중 {number(status.read)}절 읽음</Text>
    {status.phase === 'active' && <Text style={styles.body}>오늘 <Text style={styles.strong}>{status.todayRead}/{status.todayGoal}절</Text>
      {status.todayRead >= status.todayGoal ? '  오늘 분량을 다 읽었습니다' : ''}</Text>}

    {status.behind > 0 && <View style={styles.notice}>
      <Text style={styles.body}>{number(status.behind)}절 밀렸습니다. 남은 분량을 남은 날에 고르게 다시 나눌 수 있습니다.</Text>
      <Pressable feel="firm" haptic="success" accessibilityRole="button" onPress={catchUpPlan} style={styles.button}>
        <Text style={styles.buttonText}>밀린 일정 다시 맞추기</Text>
      </Pressable>
    </View>}

    {next !== null && <Pressable feel="firm" haptic="light" accessibilityRole="button" onPress={() => onRead(bible.verses[next].id)} style={[styles.button, styles.primary, styles.next]}>
      <Text style={[styles.buttonText, styles.primaryText]}>{reference(bible.verses[next])}부터 이어 읽기</Text>
    </Pressable>}

    <Calendar key={plan.startedAt} plan={plan} today={today} />

    {restarting ? <View style={styles.notice}>
      <Text style={styles.body}>지금까지의 통독 진도와 달력을 지우고 오늘부터 새로 시작합니다. 지운 진도는 되돌릴 수 없습니다. 좋아요·저장·메모는 그대로 남습니다.</Text>
      {startButtons}
      <Pressable accessibilityRole="button" onPress={() => setRestarting(false)} style={styles.textButton}><Text style={styles.small}>취소</Text></Pressable>
    </View> : <Pressable accessibilityRole="button" onPress={() => setRestarting(true)} style={styles.textButton}>
      <Text style={styles.small}>통독 새로 시작하기</Text>
    </Pressable>}
  </View>;
}
const goalPreview = Math.ceil(total / 365);

const pad = (value: number) => String(value).padStart(2, '0');

function Calendar({ plan, today }: { plan: YearPlan; today: string }) {
  const end = planEndDate(plan);
  const [month, setMonth] = useState(() => (today > end ? end : today).slice(0, 7));
  const [selected, setSelected] = useState<string | null>(null);
  const [year, monthNumber] = month.split('-').map(Number);
  const move = (amount: number) => {
    const date = new Date(year, monthNumber - 1 + amount, 1);
    setMonth(`${date.getFullYear()}-${pad(date.getMonth() + 1)}`);
    setSelected(null);
  };
  const last = today > end ? today : end;
  const canGoBack = month > plan.startDate.slice(0, 7), canGoOn = month < last.slice(0, 7);
  const blanks = new Date(year, monthNumber - 1, 1).getDay();
  const length = new Date(year, monthNumber, 0).getDate();
  const cells: (string | null)[] = [...Array<null>(blanks).fill(null),
    ...Array.from({ length }, (_, index) => `${month}-${pad(index + 1)}`)];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
  const describe = (key: string) => {
    const goal = goalOn(plan, key, total);
    return `${Number(key.slice(5, 7))}월 ${Number(key.slice(8))}일, ${number(plan.days[key] ?? 0)}절 읽음${goal ? ` (하루 분량 ${goal}절)` : ''}`;
  };

  return <View style={styles.calendar}>
    <View style={styles.headRow}>
      <Pressable accessibilityRole="button" accessibilityLabel="이전 달" disabled={!canGoBack} onPress={() => move(-1)}
        haptic="select" style={[styles.arrow, !canGoBack && styles.arrowOff]}><LineIcon name="back" size={17} /></Pressable>
      <Text style={styles.month}>{year}년 {monthNumber}월</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="다음 달" disabled={!canGoOn} onPress={() => move(1)}
        haptic="select" style={[styles.arrow, !canGoOn && styles.arrowOff]}><LineIcon name="forward" size={17} /></Pressable>
    </View>
    <View style={styles.week}>{['일', '월', '화', '수', '목', '금', '토'].map(day =>
      <View key={day} style={styles.cell}><Text style={styles.weekday}>{day}</Text></View>)}</View>
    {weeks.map((week, index) => <View key={index} style={styles.week}>{week.map((key, column) => {
      if (!key) return <View key={column} style={styles.cell} />;
      const state = dayState(plan, key, total);
      const outside = key < plan.startDate || key > end;
      return <Pressable key={key} accessibilityRole="button" accessibilityLabel={describe(key)} accessibilityState={{ selected: selected === key }}
        onPress={() => setSelected(key)} style={styles.cell}>
        <View style={[styles.day, state === 'part' && styles.partDay, state === 'full' && styles.fullDay,
          key === today && styles.today, selected === key && styles.selectedDay]}>
          <Text style={[styles.dayText, outside && state === 'none' && styles.outsideText, state === 'full' && styles.fullText]}>{Number(key.slice(8))}</Text>
        </View>
      </Pressable>;
    })}</View>)}
    <Text accessibilityLiveRegion="polite" style={styles.caption}>{selected ? describe(selected) : '진한 날은 하루 분량을 채운 날, 옅은 날은 조금 읽은 날입니다.'}</Text>
  </View>;
}

const styles = StyleSheet.create({
  card: { marginBottom: 24, padding: 16, gap: 8, borderRadius: 18, borderCurve: 'continuous', backgroundColor: colors.fill },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  bigRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  big: { color: colors.navy, fontSize: 26, lineHeight: 34, fontWeight: '700' },
  percent: { color: colors.navy, fontSize: 17, fontWeight: '600', fontVariant: ['tabular-nums'] },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  strong: { color: colors.navy, fontWeight: '700' },
  small: { color: colors.muted, fontSize: 12 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.line },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.navy },
  notice: { gap: 8, marginTop: 8, paddingTop: 16, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  buttons: { gap: 8 },
  button: { minHeight: 48, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderCurve: 'continuous', backgroundColor: colors.fillStrong },
  primary: { backgroundColor: colors.navy },
  buttonText: { color: colors.navy, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  next: { marginTop: 8 },
  primaryText: { color: colors.paper },
  // 누르는 자리(44)가 카드 아래 여백까지 쓰게 해서, 눈에 보이는 아래 여백을 옆 여백과 같게 합니다.
  textButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginBottom: -16 },
  calendar: { marginTop: 16 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  arrowOff: { opacity: 0.25 },
  month: { color: colors.navy, fontSize: 15, fontWeight: '600' },
  week: { flexDirection: 'row' },
  cell: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  weekday: { color: colors.muted, fontSize: 12 },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  partDay: { backgroundColor: colors.fillStrong },
  fullDay: { backgroundColor: colors.navy },
  today: { borderColor: colors.navy },
  selectedDay: { borderColor: colors.faint },
  dayText: { color: colors.navy, fontSize: 13 },
  outsideText: { opacity: 0.35 },
  fullText: { color: colors.paper, fontWeight: '700' },
  caption: { marginTop: 8, color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
});
