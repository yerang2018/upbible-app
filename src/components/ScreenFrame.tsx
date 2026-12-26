import { router } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppearance } from '../state/Appearance';
import { colors } from '../theme';
import { AppText as Text } from './AppText';
import { Glass } from './Glass';
import { LineIcon } from './LineIcon';
import { Pressable } from './Touch';

// MY에서 여는 화면들의 공통 틀입니다.
export function ScreenFrame({ title, children }: PropsWithChildren<{ title: string }>) {
  const { background } = useAppearance();
  return <SafeAreaView style={{ flex: 1, backgroundColor: background }}>
    <BackBar />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={frame.content}>
      <Text accessibilityRole="header" style={frame.title}>{title}</Text>
      {children}
    </ScrollView>
  </SafeAreaView>;
}
// 아이폰에서 익숙한 자리인 왼쪽 위에 뒤로 가기를 둡니다.
export function BackBar({ onPress, fallback = '/my' }: { onPress?: () => void; fallback?: '/' | '/my' }) {
  return <View style={frame.header}>
    <Pressable feel="glass" accessibilityRole="button" accessibilityLabel="뒤로"
      onPress={onPress ?? (() => router.canGoBack() ? router.back() : router.replace(fallback))}>
      <Glass interactive style={frame.back}><LineIcon name="back" size={18} /></Glass>
    </Pressable>
  </View>;
}
export function MainButton({ label, onPress, disabled = false, quiet = false }: { label: string; onPress: () => void; disabled?: boolean; quiet?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} feel="firm" haptic="light" onPress={onPress}
    style={[frame.button, quiet && frame.quiet, disabled && { opacity: 0.4 }]}>
    <Text style={[frame.buttonText, quiet && { color: colors.navy }]}>{label}</Text>
  </Pressable>;
}
export const frame = StyleSheet.create({
  header: { flexDirection: 'row', paddingHorizontal: 24, paddingVertical: 8 },
  title: { fontSize: 28, fontWeight: '700', color: colors.navy, marginTop: 8 },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingBottom: 24, gap: 8, maxWidth: 680, width: '100%', alignSelf: 'center' },
  heading: { fontSize: 17, fontWeight: '700', color: colors.navy, marginTop: 16 },
  cardHeading: { fontSize: 17, fontWeight: '700', color: colors.navy }, // 카드 맨 위 제목. 카드 안쪽 여백이 사방 같도록 위 여백이 없습니다.
  body: { fontSize: 14, lineHeight: 22, color: colors.muted },
  small: { fontSize: 12, lineHeight: 19, color: colors.muted },
  notice: { fontSize: 14, lineHeight: 21, color: colors.navy },
  card: { backgroundColor: colors.fill, borderRadius: 18, borderCurve: 'continuous', padding: 16, gap: 8 },
  button: { minHeight: 52, borderRadius: 16, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy, paddingHorizontal: 16 },
  quiet: { backgroundColor: colors.fillStrong },
  buttonText: { color: colors.paper, fontSize: 15, fontWeight: '700' },
  input: { minHeight: 50, borderRadius: 14, borderCurve: 'continuous', backgroundColor: colors.fill, paddingHorizontal: 16, fontSize: 16, color: colors.navy },
});
