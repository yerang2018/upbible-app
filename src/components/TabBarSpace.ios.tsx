import { useEffect, useRef, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';

// 아이폰의 아래 탭은 화면 위에 떠 있습니다. 탭이 가리는 높이는 기기와 iOS 버전마다 달라서 직접 잽니다.
// 앱은 세로 화면만 쓰므로 탭 높이는 모든 탭에서 같습니다. 한 화면이 잰 값을 다른 화면도 함께 씁니다.
let known: number | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const useTabSpace = () => useSyncExternalStore(subscribe, () => known);

// 아이폰의 탭 막대는 가장 낮아도 49입니다. 아직 열리지 않은 탭은 탭 막대를 뺀 0이나 34를 먼저 알려 오므로,
// 그런 값은 더 큰 값이 끝내 오지 않을 때만 씁니다.
const lowestTabBar = 49;

export function TabBarSpace() {
  const outer = useRef(0), inner = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const report = () => {
    if (!outer.current || !inner.current) return;
    const height = Math.max(0, Math.round(outer.current - inner.current));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (known !== null && height <= known) return;
      known = height;
      listeners.forEach(listener => listener());
    }, height >= lowestTabBar ? 80 : 800);
  };
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}
    onLayout={event => { outer.current = event.nativeEvent.layout.height; report(); }}>
    <SafeAreaView edges={{ bottom: true }} style={styles.fill}>
      <View style={styles.fill} onLayout={event => { inner.current = event.nativeEvent.layout.height; report(); }} />
    </SafeAreaView>
  </View>;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
