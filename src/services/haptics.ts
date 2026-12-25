import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export type Haptic = 'light' | 'select' | 'success';

// 누를 때 손끝에 전해지는 아주 약한 진동입니다. 진동을 낼 수 없는 기기에서는 아무 일도 하지 않습니다.
export function haptic(kind: Haptic = 'light') {
  if (Platform.OS === 'web') return;
  const run = kind === 'select' ? Haptics.selectionAsync()
    : kind === 'success' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  run.catch(() => {});
}
