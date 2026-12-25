import { router } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppearance } from '../state/Appearance';
import { colors } from '../theme';
import { AppText as Text } from './AppText';
import { LineIcon } from './LineIcon';
import { Pressable } from './Touch';

// MY에서 여는 화면들의 공통 틀입니다.
export function ScreenFrame({ title, children }: PropsWithChildren<{ title: string }>) {
  const { background } = useAppearance();
  return <SafeAreaView style={{ flex: 1, backgroundColor: background }}>
    <View style={frame.header}>
      <Text accessibilityRole="header" style={frame.title}>{title}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="닫기" style={frame.close}
        onPress={() => router.canGoBack() ? router.back() : router.replace('/my')}><LineIcon name="close" /></Pressable>
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={frame.content}>{children}</ScrollView>
  </SafeAreaView>;
}
export function MainButton({ label, onPress, disabled = false, quiet = false }: { label: string; onPress: () => void; disabled?: boolean; quiet?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={[frame.button, quiet && frame.quiet, disabled && { opacity: 0.4 }]}>
    <Text style={[frame.buttonText, quiet && { color: colors.navy }]}>{label}</Text>
  </Pressable>;
}
export const frame = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 10 },
  title: { fontSize: 24, fontWeight: '700', color: colors.navy },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingBottom: 40, gap: 14, maxWidth: 680, width: '100%', alignSelf: 'center' },
  heading: { fontSize: 17, fontWeight: '700', color: colors.navy, marginTop: 12 },
  body: { fontSize: 14, lineHeight: 22, color: colors.muted },
  small: { fontSize: 12, lineHeight: 19, color: colors.muted },
  notice: { fontSize: 14, lineHeight: 21, color: colors.navy },
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 18, gap: 8 },
  button: { minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy, paddingHorizontal: 16 },
  quiet: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  buttonText: { color: colors.paper, fontSize: 15, fontWeight: '700' },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: colors.card, paddingHorizontal: 14, fontSize: 15, color: colors.navy },
});
