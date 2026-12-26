import { Pressable } from './Touch';
import { AppText as Text } from './AppText';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { Animated, Easing, Keyboard, KeyboardAvoidingView, Modal, PanResponder, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LineIcon } from './LineIcon';
import { useAppearance } from '../state/Appearance';
import { colors, motion } from '../theme';

const native = Platform.OS !== 'web';
// 올라올 때는 빠르게 출발해 부드럽게 멈추고, 내려갈 때는 더 짧게 사라집니다.
const arrive = Easing.bezier(0.16, 1, 0.3, 1);

export function BottomSheet({ visible, title, onClose, children }: PropsWithChildren<{
  visible: boolean; title: string; onClose: () => void;
}>) {
  const insets = useSafeAreaInsets();
  // 탭 안에서는 아래 여백에 유리 탭 높이까지 들어 있습니다. 창은 탭을 덮으므로 홈 막대 높이(최대 34)만 비웁니다.
  const bottom = Math.max(Platform.OS === 'ios' ? Math.min(insets.bottom, 34) : insets.bottom, 20);
  const { height } = useWindowDimensions();
  const { reduceMotion } = useAppearance();
  const [offset] = useState(() => new Animated.Value(height));
  const [shade] = useState(() => new Animated.Value(0));
  // 뒤 화면은 제자리에서 어두워지고, 창만 아래에서 올라옵니다.
  useEffect(() => {
    if (!visible) return;
    offset.setValue(reduceMotion ? 0 : height); shade.setValue(0);
    Animated.parallel([
      Animated.timing(shade, { toValue: 1, duration: motion.base, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.timing(offset, { toValue: 0, duration: 340, easing: arrive, useNativeDriver: native }),
    ]).start();
  }, [visible, height, reduceMotion, offset, shade]);
  const dismiss = useCallback(() => {
    Keyboard.dismiss();
    Animated.parallel([
      Animated.timing(shade, { toValue: 0, duration: 200, easing: Easing.in(Easing.quad), useNativeDriver: native }),
      Animated.timing(offset, { toValue: reduceMotion ? 0 : height, duration: 200, easing: Easing.in(Easing.quad), useNativeDriver: native }),
    ]).start(({ finished }) => { if (finished) onClose(); });
  }, [height, offset, shade, reduceMotion, onClose]);
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, gesture) => gesture.dy > 5 && gesture.dy > Math.abs(gesture.dx),
    onPanResponderGrant: () => offset.stopAnimation(),
    onPanResponderMove: (_, gesture) => offset.setValue(Math.max(0, gesture.dy)),
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dy > 64 || (gesture.dy > 16 && gesture.vy > 0.6)) dismiss();
      else Animated.spring(offset, { toValue: 0, ...motion.spring, useNativeDriver: native }).start();
    },
    onPanResponderTerminate: () => Animated.spring(offset, { toValue: 0, ...motion.spring, useNativeDriver: native }).start(),
  }), [dismiss, offset]);
  return <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={dismiss}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.shade, { opacity: shade }]} />
      <Pressable feel="none" accessibilityRole="button" accessibilityLabel="창 닫기"
        style={StyleSheet.absoluteFill} onPress={dismiss} />
      <Animated.View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: bottom,
        transform: [{ translateY: offset }] }]}>
        <View {...pan.panHandlers} style={styles.handleTouch} accessible accessibilityRole="button"
          accessibilityLabel="아래로 끌어 닫기" accessibilityActions={[{ name: 'activate', label: '닫기' }]}
          onAccessibilityTap={dismiss} onAccessibilityAction={dismiss}>
          <View style={styles.handle} />
        </View>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={dismiss} style={styles.close}>
            <View style={styles.closeCircle}><LineIcon name="close" size={13} color={colors.muted} /></View>
          </Pressable>
        </View>
        {children}
      </Animated.View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  shade: { backgroundColor: colors.dim },
  sheet: { backgroundColor: colors.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderCurve: 'continuous', maxHeight: '85%', paddingHorizontal: 24 },
  handleTouch: { height: 30, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 36, height: 5, borderRadius: 3, backgroundColor: colors.fillStrong, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, paddingBottom: 14 },
  title: { flex: 1, flexShrink: 1, fontSize: 20, fontWeight: '700', color: colors.navy },
  close: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  closeCircle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.fill },
});
