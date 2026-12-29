import { StyleSheet, View } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';

import { motto } from '../data/bible';
import { colors, serif } from '../theme';
import { AppText as Text } from './AppText';

// 앱의 상징 구절입니다(2026-12-30 예랑님 요청). "주의 말씀은 내 발에 등이요 내 길에 빛이니이다"(시편 119:105).
// 주의 말씀이 늘 곁에 두는 등불이라는 것을 떠올리게 하려고 인트로, 로그인 화면, MY의 등불 아래에 둡니다.
// 성경 본문이므로 명조로 쓰고 큰따옴표를 붙입니다.
export function Motto({ color = colors.muted, style }: { color?: string; style?: StyleProp<TextStyle> }) {
  return <View accessible accessibilityLabel={`${motto.text}. ${motto.spoken}`} style={styles.box}>
    <Text style={[styles.verse, { color }, style]}>“{motto.text}”</Text>
    <Text style={[styles.place, { color }]}>{motto.place}</Text>
  </View>;
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: 0 },
  verse: { fontFamily: serif, fontSize: 14, lineHeight: 22, textAlign: 'center' },
  place: { fontSize: 12, lineHeight: 18, textAlign: 'center', opacity: 0.8 },
});
