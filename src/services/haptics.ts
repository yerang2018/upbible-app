import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// press: 통통한 버튼을 누를 때, heart: 좋아요를 켤 때 '콩닥', miss: 틀렸을 때, finish: 오늘 분량을 마쳤을 때 '두둥둥' 하고 길게
export type Haptic = 'light' | 'select' | 'success' | 'press' | 'heart' | 'miss' | 'finish';

const { Light, Medium, Heavy } = Haptics.ImpactFeedbackStyle;
const hit = (style: Haptics.ImpactFeedbackStyle) => () => Haptics.impactAsync(style);
const say = (type: Haptics.NotificationFeedbackType) => () => Haptics.notificationAsync(type);
// 이어지는 진동은 [언제(ms), 무엇]의 차례로 적습니다.
const beats: Record<Haptic, readonly (readonly [number, () => Promise<void>])[]> = {
  select: [[0, () => Haptics.selectionAsync()]],
  light: [[0, hit(Light)]],
  press: [[0, hit(Medium)]],
  success: [[0, say(Haptics.NotificationFeedbackType.Success)]],
  miss: [[0, say(Haptics.NotificationFeedbackType.Error)]],
  heart: [[0, hit(Medium)], [110, hit(Heavy)]],
  finish: [[0, hit(Heavy)], [130, hit(Heavy)], [260, hit(Heavy)], [480, say(Haptics.NotificationFeedbackType.Success)]],
};
let told = false;

// 누를 때 손끝에 전해지는 진동입니다. 폰의 '시스템 햅틱'이 꺼져 있으면 iOS가 울리지 않습니다.
export function haptic(kind: Haptic = 'light') {
  if (Platform.OS === 'web') return;
  for (const [at, run] of beats[kind]) {
    const go = () => { run().catch(fail); };
    if (at) setTimeout(go, at); else go();
  }
}

// 진동이 안 되어도 앱은 그대로 쓰게 하되, 이유를 찾을 수 있게 기록에 한 번 남깁니다.
function fail(error: unknown) {
  if (told) return;
  told = true;
  console.error('진동을 울리지 못했습니다', error);
}
