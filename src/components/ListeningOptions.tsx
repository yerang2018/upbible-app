import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText as Text } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Pressable } from './Touch';
import { speedLabel, speeds, voices } from '../domain/listening';
import type { Speed, VoiceId } from '../domain/listening';
import { recordedVoices } from '../state/ListeningChoice';
import { colors } from '../theme';

type Props = { voice: VoiceId; speed: Speed; onVoice: (voice: VoiceId) => void; onSpeed: (speed: Speed) => void };

// 듣기 목소리와 속도를 고릅니다. 읽기 화면의 창과 설정 화면에서 함께 씁니다.
export function ListeningOptions({ voice, speed, onVoice, onSpeed }: Props) {
  // 녹음된 목소리를 쓸 수 없는 앱에서는 속도만 보여 줍니다.
  const choices = voices.filter(item => !item.recorded || recordedVoices);
  return <View style={styles.options}>
    {choices.length > 1 && <>
      <Text style={styles.label}>목소리</Text>
      <View accessibilityRole="radiogroup" style={styles.list}>
        {choices.map(item => <Pressable key={item.id} accessibilityRole="radio"
          accessibilityLabel={`${item.name}${item.recorded ? ', AI 목소리' : ''}. ${item.note}`}
          accessibilityState={{ checked: voice === item.id }} feel="firm" haptic="select" onPress={() => onVoice(item.id)}
          style={[styles.row, voice === item.id && styles.selectedRow]}>
          <View style={[styles.radio, voice === item.id && styles.radioOn]}>{voice === item.id && <View style={styles.dot} />}</View>
          <View style={styles.rowText}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{item.name}</Text>
              {item.recorded && <Text style={styles.badge}>AI 목소리</Text>}
            </View>
            <Text style={styles.note}>{item.note}</Text>
          </View>
        </Pressable>)}
      </View>
    </>}
    <Text style={styles.label}>속도</Text>
    <View style={styles.speeds}>
      {speeds.map(item => <Pressable key={item} accessibilityRole="button" accessibilityLabel={`${speedLabel(item)} 속도`}
        accessibilityState={{ selected: speed === item }} haptic="select" onPress={() => onSpeed(item)}
        style={[styles.speed, speed === item && styles.speedOn]}>
        <Text style={[styles.speedText, speed === item && styles.speedTextOn]}>{speedLabel(item)}</Text>
      </Pressable>)}
    </View>
    {choices.length > 1 && <Text style={styles.footnote}>여성·남성 목소리는 사람이 아니라 AI가 만든 목소리입니다. 처음 듣는 장은 소리를 받느라 잠깐 기다릴 수 있고, 한 장에 2MB쯤 데이터를 씁니다.</Text>}
  </View>;
}

export function ListeningSheet({ onClose, ...props }: Props & { onClose: () => void }) {
  return <BottomSheet visible title="듣기 목소리와 속도" onClose={onClose}>
    <ScrollView showsVerticalScrollIndicator={false}><ListeningOptions {...props} /></ScrollView>
  </BottomSheet>;
}

const styles = StyleSheet.create({
  options: { gap: 10, paddingBottom: 8 },
  label: { color: colors.navy, fontSize: 14, fontWeight: '700', marginTop: 6 },
  list: { gap: 8 },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: colors.fill },
  selectedRow: { borderColor: colors.navy, backgroundColor: colors.paper },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.navy },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.navy },
  rowText: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: colors.navy, fontSize: 15, fontWeight: '600' },
  badge: { color: colors.muted, fontSize: 11, fontWeight: '600', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8,
    backgroundColor: colors.fillStrong, overflow: 'hidden' },
  note: { color: colors.muted, fontSize: 13 },
  speeds: { flexDirection: 'row', gap: 6 },
  speed: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.fill },
  speedOn: { backgroundColor: colors.navy },
  speedText: { color: colors.navy, fontSize: 13, fontWeight: '600' },
  speedTextOn: { color: colors.paper },
  footnote: { color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 4 },
});
