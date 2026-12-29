import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet } from 'react-native';

import { useAppearance } from '../state/Appearance';
import { useTint } from '../state/Tint';
import { motion } from '../theme';
import { AppText as Text } from './AppText';

const native = Platform.OS !== 'web';

// 읽는 동안 위쪽에 잠깐 떠오르는 짧은 말입니다. stay를 주지 않으면 화면이 바뀔 때까지 남습니다.
export function Pill({ text, top, stay }: { text: string; top: number; stay?: number }) {
  const { reduceMotion } = useAppearance();
  const tint = useTint();
  const [show] = useState(() => new Animated.Value(0));
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(text);
    const animation = Animated.sequence([
      Animated.spring(show, { toValue: 1, stiffness: 300, damping: 18, mass: 0.8, useNativeDriver: native }),
      ...(stay === undefined ? [] : [Animated.delay(stay), Animated.timing(show, { toValue: 0, duration: motion.base, useNativeDriver: native })]),
    ]);
    animation.start();
    return () => animation.stop();
  }, [show, stay, text]);
  return <Animated.View pointerEvents="none" style={[styles.pill, { backgroundColor: tint.main, top, opacity: show.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }),
    transform: [{ scale: reduceMotion ? 1 : show.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }]}>
    <Text style={[styles.text, { color: tint.mainDeep }]}>{text}</Text>
  </Animated.View>;
}

const styles = StyleSheet.create({
  pill: { position: 'absolute', alignSelf: 'center', zIndex: 6, height: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center' },
  text: { fontSize: 15, fontWeight: '600' },
});
