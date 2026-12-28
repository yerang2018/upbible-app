import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { haptic } from '../services/haptics';
import { useTint } from '../state/Tint';
import { colors } from '../theme';
import { AppText as Text } from './AppText';

// 손으로 밀어서 숫자를 고르는 자입니다. 가운데 선에 걸린 눈금이 고른 값이고, 눈금을 하나 지날 때마다 톡 울립니다.
export function Ruler({ values, value, onChange, gap, labelOf, label }: {
  values: readonly number[]; value: number; onChange: (value: number) => void; gap: number;
  labelOf: (value: number) => string | null; label: string;
}) {
  const tint = useTint();
  const [width, setWidth] = useState(0);
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  // 처음 자리만 정해 줍니다. 미는 동안 자리를 다시 정하면 눈금에 딱 멈추지 않습니다.
  const [start] = useState(() => Math.max(0, values.indexOf(value)));
  const at = useRef(start);
  const move = (next: number) => {
    if (!values[next] || next === at.current) return;
    at.current = next;
    haptic('select');
    onChange(values[next]);
  };
  useEffect(() => { if (width) list.current?.scrollTo({ x: at.current * gap, animated: false }); }, [width, gap]);
  const step = (by: number) => { move(at.current + by); list.current?.scrollTo({ x: at.current * gap, animated: false }); };
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={styles.box}
    accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: String(value) }}
    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
    onAccessibilityAction={event => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}>
    {width > 0 && <ScrollView ref={list} horizontal showsHorizontalScrollIndicator={false} snapToInterval={gap} decelerationRate="fast"
      scrollEventThrottle={16} contentOffset={{ x: start * gap, y: 0 }} contentContainerStyle={{ paddingHorizontal: (width - gap) / 2 }}
      onScroll={event => move(Math.max(0, Math.min(values.length - 1, Math.round(event.nativeEvent.contentOffset.x / gap))))}>
      {values.map(item => {
        const text = labelOf(item);
        return <View key={item} style={[styles.tick, { width: gap }]}>
          <View style={[styles.line, { backgroundColor: tint.stoneEdge }, text !== null && styles.tall]} />
          {text !== null && <View style={styles.labelBox}><Text style={styles.label}>{text}</Text></View>}
        </View>;
      })}
    </ScrollView>}
    <View pointerEvents="none" style={[styles.needle, { backgroundColor: tint.mainStrong }]} />
  </View>;
}

const styles = StyleSheet.create({
  box: { height: 88, alignSelf: 'stretch', alignItems: 'center' },
  tick: { height: 88, alignItems: 'center' },
  line: { width: 2, height: 20, marginTop: 16, borderRadius: 1 },
  tall: { height: 32, backgroundColor: colors.faint },
  // 눈금 간격보다 글자가 넓어도 잘리지 않게 양옆으로 넘칩니다.
  labelBox: { position: 'absolute', top: 60, width: 60, alignItems: 'center' },
  label: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  needle: { position: 'absolute', top: 0, width: 5, height: 52, borderRadius: 2.5 },
});
