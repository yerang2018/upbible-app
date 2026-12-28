import { Link, router } from 'expo-router';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from '../components/AppText';
import { Pressable } from '../components/Touch';
import { LineIcon } from '../components/LineIcon';
import { ListeningOptions } from '../components/ListeningOptions';
import { chosen, plate } from '../components/Segmented';
import { BackBar } from '../components/ScreenFrame';
import { backgrounds, useAppearance } from '../state/Appearance';
import { useDailyReading } from '../state/DailyReading';
import { reminderLabel, useDailyReminder } from '../state/DailyReminder';
import { defaultGoal } from '../domain/daily-reading';
import { turns } from '../domain/page-turn';
import { widgetThemes } from '../domain/widget-themes';
import { haptic } from '../services/haptics';
import { widgetSupported } from '../services/widget';
import { useListeningChoice } from '../state/ListeningChoice';
import { usePremium } from '../state/Premium';
import { useWidgetTheme } from '../state/WidgetTheme';
import { colors } from '../theme';
export default function Settings() {
  const { background, setBackground, ready, error, turn, setTurn, reduceMotion } = useAppearance();
  const reminder = useDailyReminder();
  const goal = useDailyReading().goal ?? defaultGoal;
  const premium = usePremium();
  const widget = useWidgetTheme();
  const listening = useListeningChoice();
  // 구독을 아직 열지 않았으면 살 수 없는 색은 보여 주지 않습니다.
  const shift = (minutes: number) => {
    const total = (reminder.setting.hour * 60 + reminder.setting.minute + minutes + 24 * 60) % (24 * 60);
    reminder.setTime(Math.floor(total / 60), total % 60);
  };
  return <SafeAreaView style={{ flex: 1, backgroundColor: background }}>
    <BackBar />
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>설정</Text>
      <Text style={styles.heading}>읽기 배경</Text>
      <View style={styles.grid}>{backgrounds.map(item => <Pressable key={item.color} disabled={!ready}
        accessibilityRole="button" accessibilityLabel={`${item.name} 배경`}
        accessibilityState={{ selected: background === item.color }}
        haptic="select" onPress={() => setBackground(item.color)} style={styles.swatchOption}>
        <View style={[styles.swatch, { backgroundColor: item.color }, background === item.color && styles.selectedSwatch]}>
          {background === item.color && <Text style={styles.check}>✓</Text>}
        </View>
        <Text style={[styles.swatchName, background === item.color && styles.selectedName]}>{item.name}</Text>
      </Pressable>)}</View>
      {error && <Text role="alert">고른 것을 저장하지 못했습니다. 저장 공간을 확인해 주세요.</Text>}
      <Text style={styles.heading}>성경 본문 크기</Text>
      <Text style={styles.body}>성경 읽기 화면 왼쪽 위의 ‘가가가’에서 본문을 보며 바로 조절하세요. 버튼과 메뉴 크기는 유지됩니다.</Text>
      <Pressable feel="firm" accessibilityRole="button" onPress={() => router.navigate('/read')} style={styles.readButton}>
        <Text style={styles.settingLabel}>성경 읽으며 크기 조절하기</Text><LineIcon name="forward" size={12} color={colors.faint} />
      </Pressable>

      <Text style={styles.heading}>말씀 넘기는 효과</Text>
      <Text style={styles.body}>{reduceMotion ? '아이폰 설정에서 ‘동작 줄이기’를 켜 두셔서 지금은 효과 없이 넘어갑니다.' : '고른 뒤 읽기 화면에서 말씀을 위로 넘겨 보세요.'}</Text>
      <View accessibilityRole="radiogroup" style={styles.list}>
        {turns.map(item => <Pressable key={item.id} feel="firm" haptic="select" disabled={!ready} accessibilityRole="radio"
          accessibilityLabel={`${item.name}. ${item.note}`} accessibilityState={{ checked: turn === item.id }}
          onPress={() => setTurn(item.id)} style={[styles.choice, turn === item.id && chosen]}>
          <Text style={[styles.choiceName, turn === item.id && styles.selectedName]}>{item.name}</Text>
          <Text style={styles.choiceNote}>{item.note}</Text>
        </Pressable>)}
      </View>

      <Text style={styles.heading}>읽기 목표</Text>
      <Pressable feel="firm" accessibilityRole="button" onPress={() => router.push('/goal')} style={styles.readButton}>
        <Text style={styles.settingLabel}>하루 {goal.minutes}분, 퀴즈 {goal.quiz}문제, {goal.days}일 연속</Text><LineIcon name="forward" size={12} color={colors.faint} />
      </Pressable>

      <Text style={styles.heading}>오늘 말씀 알림</Text>
      <Text style={styles.body}>정한 시각에 한 번 알려 드리고, 연속이 끊길 것 같은 날에는 밤 9시에 한 번 더 알려 드립니다. 오늘 칸을 채운 날에는 울리지 않습니다.</Text>
      <View style={styles.settingRow}>
        <Text style={styles.settingLabel}>알림 받기</Text>
        <Switch accessibilityLabel="오늘 말씀 알림 받기" value={reminder.setting.enabled}
          disabled={!reminder.ready || reminder.busy} trackColor={{ true: colors.navy }}
          onValueChange={value => { haptic('select'); reminder.setEnabled(value); }} style={styles.toggle} />
      </View>
      {reminder.setting.enabled && <View style={styles.settingRow}>
        <Text style={styles.settingLabel}>알림 시각</Text>
        <View style={styles.timeControl}>
          <Pressable accessibilityRole="button" accessibilityLabel="알림 시각 30분 앞당기기"
            disabled={reminder.busy} haptic="select" onPress={() => shift(-30)} style={styles.timeButton}>
            <Text style={styles.timeButtonText}>−</Text>
          </Pressable>
          <Text style={styles.timeValue}>{reminderLabel(reminder.setting)}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="알림 시각 30분 늦추기"
            disabled={reminder.busy} haptic="select" onPress={() => shift(30)} style={styles.timeButton}>
            <Text style={styles.timeButtonText}>+</Text>
          </Pressable>
        </View>
      </View>}
      {reminder.message ? <Text role="alert" style={styles.notice}>{reminder.message}</Text> : null}
      <Text style={styles.heading}>듣기 목소리와 속도</Text>
      <Text style={styles.body}>읽기 화면의 ‘듣기’에서 쓸 목소리와 빠르기를 고르세요. 듣는 중에도 화면 위쪽에서 바로 바꿀 수 있습니다.</Text>
      <ListeningOptions voice={listening.voice} speed={listening.speed} onVoice={listening.setVoice} onSpeed={listening.setSpeed} />
      {widgetSupported && <>
        <Text style={styles.heading}>첫 화면 위젯</Text>
        <Text style={styles.body}>아이폰 첫 화면의 빈 곳을 길게 누르고 편집, 위젯 추가를 차례로 눌러 업바이블을 고르세요. 오늘의 말씀과 연속 일수가 보입니다.</Text>
        <View style={styles.grid}>{widgetThemes.map(item => <Pressable key={item.id} accessibilityRole="button"
          accessibilityLabel={`${item.name} 위젯${item.free || premium.active ? '' : ', 플러스 기능'}`} accessibilityState={{ selected: widget.theme === item.id }}
          haptic="select" onPress={() => item.free || premium.active ? widget.setTheme(item.id) : router.push('/plus')} style={styles.swatchOption}>
          <View style={[styles.swatch, { backgroundColor: item.background }, widget.theme === item.id && styles.selectedSwatch]}>
            {widget.theme === item.id && <Text style={[styles.check, { color: item.text }]}>✓</Text>}
          </View>
          <Text style={styles.swatchName}>{item.name}{item.free || premium.active ? '' : ' (플러스)'}</Text>
        </Pressable>)}
          {/* 마지막 줄이 두 칸일 때 가운데가 비지 않게 채웁니다. */}
          {widgetThemes.length % 3 === 2 && <View style={styles.swatchOption} />}
        </View>
      </>}
      <View style={styles.footer}>
        {([{ href: '/privacy', label: '개인정보' }, { href: '/support', label: '문의' }, { href: '/licenses', label: '출처와 라이선스' }] as const).map(item =>
          <Link key={item.href} href={item.href} asChild>
            <Pressable feel="firm" accessibilityRole="link" style={styles.footerLink}>
              <Text style={styles.footerText}>{item.label}</Text>
            </Pressable>
          </Link>)}
      </View>
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingBottom: 24, gap: 8, maxWidth: 680, width: '100%', alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '700', color: colors.navy, marginTop: 8 },
  heading: { fontSize: 17, color: colors.navy, fontWeight: '700', marginTop: 16 },
  body: { fontSize: 14, lineHeight: 22, color: colors.muted },
  readButton: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, backgroundColor: colors.fill, borderRadius: 16, borderCurve: 'continuous' },
  list: { ...plate, padding: 3 },
  choice: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingHorizontal: 16 },
  choiceName: { color: colors.muted, fontSize: 15, fontWeight: '500' },
  choiceNote: { flexShrink: 1, color: colors.muted, fontSize: 13, lineHeight: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16, paddingVertical: 8 },
  swatchOption: { width: '31%', minHeight: 64, justifyContent: 'center', gap: 8 },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  selectedSwatch: { borderWidth: 2, borderColor: colors.navy },
  check: { color: colors.navy, fontSize: 14, fontWeight: '700' },
  swatchName: { color: colors.muted, fontSize: 12 },
  selectedName: { color: colors.navy, fontWeight: '700' },
  settingRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, backgroundColor: colors.fill, borderRadius: 16, borderCurve: 'continuous' },
  settingLabel: { color: colors.navy, fontSize: 15, fontWeight: '500' },
  // 스위치는 기본값이 위쪽 맞춤이라 줄 가운데로 맞춥니다.
  toggle: { alignSelf: 'center' },
  timeControl: { flexDirection: 'row', alignItems: 'center', right: -16 },
  timeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  timeButtonText: { color: colors.navy, fontSize: 20, fontWeight: '600' },
  timeValue: { minWidth: 92, textAlign: 'center', color: colors.navy, fontSize: 15, fontWeight: '600' },
  notice: { color: colors.navy, fontSize: 13, lineHeight: 20 },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingTop: 24 },
  footerLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  footerText: { color: colors.faint, fontSize: 12 },
});
