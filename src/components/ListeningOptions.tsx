import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText as Text } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Segmented, chosen, plate } from './Segmented';
import { Pressable } from './Touch';
import { speedLabel, speeds, voices } from '../domain/listening';
import type { Speed, VoiceId } from '../domain/listening';
import { recordedVoices } from '../state/ListeningChoice';
import { colors } from '../theme';

type Props = { voice: VoiceId; speed: Speed; onVoice: (voice: VoiceId) => void; onSpeed: (speed: Speed) => void };
const speedOptions = speeds.map(speed => ({ id: String(speed), label: speedLabel(speed), hint: `${speedLabel(speed)} 속도` }));

// 듣기 목소리와 속도를 고릅니다. 읽기 화면의 창과 설정 화면에서 함께 씁니다.
// AI가 만든 목소리라는 안내는 '출처와 라이선스'에 있습니다. 목소리를 쓰는 조건이므로 그곳의 안내는 지우지 않습니다.
export function ListeningOptions({ voice, speed, onVoice, onSpeed }: Props) {
  return <View style={styles.options}>
    {/* 녹음된 목소리를 쓸 수 없는 앱에서는 속도만 보여 줍니다. */}
    {recordedVoices && <>
      <Text style={styles.label}>목소리</Text>
      <View accessibilityRole="radiogroup" style={styles.list}>
        {voices.map(item => <Pressable key={item.id} accessibilityRole="radio" accessibilityLabel={`${item.name}. ${item.note}`}
          accessibilityState={{ checked: voice === item.id }} feel="firm" haptic="select" onPress={() => onVoice(item.id)}
          style={[styles.row, voice === item.id && chosen]}>
          <Text style={[styles.name, voice === item.id && styles.on]}>{item.name}</Text>
          <Text style={styles.note}>{item.note}</Text>
        </Pressable>)}
      </View>
    </>}
    <Text style={styles.label}>속도</Text>
    <Segmented options={speedOptions} value={String(speed)} onChange={id => { const picked = speeds.find(item => String(item) === id); if (picked) onSpeed(picked); }} />
  </View>;
}

export function ListeningSheet({ onClose, ...props }: Props & { onClose: () => void }) {
  return <BottomSheet visible title="듣기 목소리와 속도" onClose={onClose}>
    <ScrollView showsVerticalScrollIndicator={false}><ListeningOptions {...props} /></ScrollView>
  </BottomSheet>;
}

const styles = StyleSheet.create({
  options: { gap: 8, paddingBottom: 16 },
  label: { color: colors.navy, fontSize: 14, fontWeight: '700', marginTop: 16 },
  list: { ...plate, padding: 3 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingHorizontal: 16 },
  name: { color: colors.muted, fontSize: 15, fontWeight: '500' },
  on: { color: colors.navy, fontWeight: '700' },
  note: { flexShrink: 1, color: colors.muted, fontSize: 13, lineHeight: 20 },
});
