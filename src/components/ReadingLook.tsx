import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { turns } from '../domain/page-turn';
import { backgrounds, useAppearance } from '../state/Appearance';
import { colors } from '../theme';
import { AppText as Text } from './AppText';
import { BottomSheet } from './BottomSheet';
import { chosen, plate } from './Segmented';
import { Pressable } from './Touch';

// 읽기 배경과 말씀을 넘기는 효과입니다. 설정과 읽기 화면의 창에서 함께 씁니다(2026-12-29 예랑님 요청).
export function BackgroundChoices() {
  const { background, setBackground, ready } = useAppearance();
  return <View style={styles.grid}>{backgrounds.map(item => <Pressable key={item.color} disabled={!ready}
    accessibilityRole="button" accessibilityLabel={`${item.name} 배경`} accessibilityState={{ selected: background === item.color }}
    haptic="select" onPress={() => setBackground(item.color)} style={styles.swatchOption}>
    <View style={[styles.swatch, { backgroundColor: item.color }, background === item.color && styles.selectedSwatch]}>
      {background === item.color && <Text style={styles.check}>✓</Text>}
    </View>
    <Text numberOfLines={1} style={[styles.swatchName, background === item.color && styles.on]}>{item.name}</Text>
  </Pressable>)}</View>;
}

export function TurnChoices() {
  const { turn, setTurn, ready } = useAppearance();
  return <View accessibilityRole="radiogroup" style={styles.list}>
    {turns.map((item, index) => <Pressable key={item.id} feel="firm" haptic="select" disabled={!ready} accessibilityRole="radio"
      accessibilityLabel={`${index + 1}번 ${item.name}. ${item.note}`} accessibilityState={{ checked: turn === item.id }}
      onPress={() => setTurn(item.id)} style={[styles.choice, turn === item.id && chosen]}>
      <Text style={[styles.choiceName, turn === item.id && styles.on]}>{index + 1}. {item.name}</Text>
      <Text style={styles.choiceNote}>{item.note}</Text>
    </Pressable>)}
  </View>;
}

// 읽던 말씀을 보면서 바로 바꿉니다. 고르면 뒤에 보이는 화면에 곧바로 나타납니다.
export function ReadingLookSheet({ onClose }: { onClose: () => void }) {
  const { reduceMotion } = useAppearance();
  const { height } = useWindowDimensions();
  return <BottomSheet visible title="읽기 화면 꾸미기" onClose={onClose}>
    <ScrollView style={{ maxHeight: height * 0.62 }} contentContainerStyle={styles.sheet} showsVerticalScrollIndicator={false}>
      <Text style={styles.label}>배경</Text>
      <BackgroundChoices />
      <Text style={styles.label}>넘기는 효과</Text>
      {reduceMotion && <Text style={styles.choiceNote}>아이폰 설정에서 ‘동작 줄이기’를 켜 두셔서 지금은 효과 없이 넘어갑니다.</Text>}
      <TurnChoices />
    </ScrollView>
  </BottomSheet>;
}

const styles = StyleSheet.create({
  sheet: { gap: 8, paddingBottom: 16 },
  label: { color: colors.navy, fontSize: 14, fontWeight: '700', marginTop: 8 },
  grid: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  swatchOption: { width: 52, minHeight: 64, alignItems: 'center', gap: 8 },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  selectedSwatch: { borderWidth: 2, borderColor: colors.navy },
  check: { color: colors.navy, fontSize: 14, fontWeight: '700' },
  swatchName: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  list: { ...plate, padding: 3 },
  choice: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingHorizontal: 16 },
  choiceName: { color: colors.muted, fontSize: 15, fontWeight: '500' },
  choiceNote: { flexShrink: 1, color: colors.muted, fontSize: 13, lineHeight: 20 },
  on: { color: colors.navy, fontWeight: '700' },
});
