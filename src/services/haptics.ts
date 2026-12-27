import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// press: 통통한 버튼을 누를 때, finish: 오늘 분량을 마쳤을 때 '두둥' 하고 두 번
export type Haptic = 'light' | 'select' | 'success' | 'press' | 'finish';

// 누를 때 손끝에 전해지는 진동입니다. 진동을 낼 수 없는 기기에서는 아무 일도 하지 않습니다.
export function haptic(kind: Haptic = 'light') {
  if (Platform.OS === 'web') return;
  const run = kind === 'select' ? Haptics.selectionAsync()
    : kind === 'success' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : kind === 'press' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    : kind === 'finish' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
    : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  run.catch(() => {});
  if (kind === 'finish') setTimeout(() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}); }, 140);
}
