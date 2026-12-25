import { useEffect, useState } from 'react';
import { Animated, PanResponder, StyleSheet } from 'react-native';
import { Pressable } from './Touch';
import { AppText as Text } from './AppText';
import { fontLevels } from '../domain/reader-preferences';
import type { FontLevel } from '../domain/reader-preferences';
import { useReader } from '../state/ReaderState';
import { useAppearance } from '../state/Appearance';
import { haptic } from '../services/haptics';
import { colors } from '../theme';
import { Glass } from './Glass';
export function FontSizeControl() {
  const { fontLevel, setFontLevel, ready } = useReader();
  const { reduceMotion } = useAppearance();
  const [x] = useState(() => new Animated.Value((fontLevel - 1) * 40));
  const [zoom] = useState(() => new Animated.Value(1));
  const dragStart = (fontLevel - 1) * 40;
  useEffect(() => {
    x.stopAnimation();
    if (reduceMotion) { x.setValue((fontLevel - 1) * 40); zoom.setValue(1); }
    else {
      Animated.spring(x, { toValue: (fontLevel - 1) * 40, stiffness: 240, damping: 25, mass: 0.8, useNativeDriver: true }).start();
      Animated.sequence([
        Animated.timing(zoom, { toValue: 1.14, duration: 120, useNativeDriver: true }),
        Animated.spring(zoom, { toValue: 1, damping: 18, stiffness: 200, useNativeDriver: true }),
      ]).start();
    }
    return () => { x.stopAnimation(); zoom.stopAnimation(); };
  }, [fontLevel, reduceMotion, x, zoom]);
  const pan = PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => ready && Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: () => { x.stopAnimation(); if (!reduceMotion) Animated.spring(zoom, { toValue: 1.14, useNativeDriver: true }).start(); },
    onPanResponderMove: (_, g) => x.setValue(Math.max(0, Math.min(80, dragStart + g.dx))),
    onPanResponderRelease: (_, g) => {
      const level = (Math.max(0, Math.min(2, Math.round((dragStart + g.dx) / 40))) + 1) as FontLevel;
      if (level !== fontLevel) haptic('select');
      setFontLevel(level);
      Animated.spring(zoom, { toValue: 1, useNativeDriver: true }).start();
      if (reduceMotion) x.setValue((level - 1) * 40);
      else Animated.spring(x, { toValue: (level - 1) * 40, damping: 25, stiffness: 240, useNativeDriver: true }).start();
    },
    onPanResponderTerminate: () => { zoom.setValue(1); x.setValue((fontLevel - 1) * 40); },
  });
  const choose = (level: FontLevel) => { if (level !== fontLevel) haptic('select'); setFontLevel(level); };
  return <Glass accessibilityRole="radiogroup" accessibilityLabel="성경 본문 크기" style={styles.control} {...pan.panHandlers}>
    <Animated.View pointerEvents="none" style={[styles.selection, { transform: [{ translateX: x }, { scale: zoom }] }]} />
    {fontLevels.map(level => <Pressable key={level} feel="none" accessibilityRole="radio" accessibilityLabel={`성경 본문 크기 ${level}단계`} accessibilityState={{ checked: fontLevel === level }} disabled={!ready} onPress={() => choose(level)} style={styles.option}><Text style={{ fontSize: 11 + level * 4, lineHeight: 36, color: colors.navy, fontWeight: fontLevel === level ? '700' : '400' }}>가</Text></Pressable>)}
  </Glass>;
}
const styles = StyleSheet.create({
  control: { width: 128, height: 44, flexDirection: 'row', alignItems: 'center', padding: 4, borderRadius: 22 },
  option: { width: 40, height: 36, alignItems: 'center', justifyContent: 'center' },
  selection: { position: 'absolute', left: 4, top: 4, width: 40, height: 36, borderRadius: 18, backgroundColor: colors.fillStrong },
});
