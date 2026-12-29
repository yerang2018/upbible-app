import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { beats } from '../domain/haptic-beats';
import type { Haptic, Thump } from '../domain/haptic-beats';

export type { Haptic };

const { Medium, Heavy, Rigid, Soft } = Haptics.ImpactFeedbackStyle;
const styles: Record<Thump, Haptics.ImpactFeedbackStyle> = { rigid: Rigid, medium: Medium, heavy: Heavy, soft: Soft };
let told = false;

// 누를 때 손끝에 전해지는 진동입니다. 모양은 domain/haptic-beats.ts에 있고, 무엇이든 두 번까지만 울립니다.
// 폰의 '시스템 햅틱'이 꺼져 있거나 저전력 모드이면 iOS가 울리지 않습니다.
export function haptic(kind: Haptic = 'light') {
  if (Platform.OS === 'web') return;
  for (const [at, thump] of beats[kind]) {
    const go = () => { Haptics.impactAsync(styles[thump]).catch(fail); };
    if (at) setTimeout(go, at); else go();
  }
}

// 진동이 안 되어도 앱은 그대로 쓰게 하되, 이유를 찾을 수 있게 기록에 한 번 남깁니다.
function fail(error: unknown) {
  if (told) return;
  told = true;
  console.error('진동을 울리지 못했습니다', error);
}
