import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Platform, StyleSheet, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { colors } from '../theme';

// 최신 아이폰(iOS 26 이상)에서는 뒤가 비치는 유리로, 그 밖에서는 반투명한 흰 바탕으로 보입니다.
export const hasGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();

// 말씀 위에 떠 있는 조작부(위쪽 버튼)에만 씁니다. 내용이 담긴 카드에는 쓰지 않습니다.
export function Glass({ style, interactive = false, ...props }: ViewProps & { interactive?: boolean }) {
  if (hasGlass) return <GlassView glassEffectStyle="regular" isInteractive={interactive} style={style} {...props} />;
  return <View style={[styles.plain, style]} {...props} />;
}

const styles = StyleSheet.create({
  plain: { backgroundColor: 'rgba(255, 255, 255, 0.9)', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});
