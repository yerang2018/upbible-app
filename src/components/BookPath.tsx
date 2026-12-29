import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { bible } from '../data/bible';
import { useAppearance } from '../state/Appearance';
import { Tinted, useTint } from '../state/Tint';
import type { DailyPath } from '../state/useDailyPath';
import { colors, light, motion } from '../theme';
import { AppText as Text } from './AppText';
import { Lamp } from './Lamp';
import { Laurel, leafSteps } from './Laurel';
import { Raised } from './Raised';

const native = Platform.OS !== 'web';
const width = 320, node = 62, small = 48, depth = 6, ring = 88, wreath = 100, line = 5;
const lampSize = 42, lampSmall = 32;
const lightAt = 820; // 방금 채운 칸이 튀어나온 뒤 불이 켜지는 때
export const pathRow = 104;
export const pathGap = 56; // 목표를 이룬 칸과 새 색으로 시작하는 칸 사이
const bend = 80; // 길이 가운데에서 좌우로 휘는 폭
const middle = pathRow / 2;
const xOf = (index: number) => width / 2 + Math.sin(index * Math.PI / 4) * bend;
const curve = (from: number, y: number) => {
  const a = xOf(from), b = xOf(from + 1);
  return `M ${a} ${y} C ${a} ${y + middle}, ${b} ${y + middle}, ${b} ${y + pathRow}`;
};
const around = Math.PI * (ring - line);

// 하루에 한 칸씩 채워 가는 길의 한 줄입니다. 지나온 길과 칸은 채웠던 때의 색으로 남고, 남은 길은 아주 옅은 회색빛입니다.
// 월계관은 스스로 정한 목표를 이루는 칸에만 두릅니다. 그다음 칸은 띄우고 새 색으로 시작합니다. fresh는 방금 채운 칸입니다.
// 칸마다 등불이 하나씩 들어 있습니다(2026-12-30 예랑님 요청: "길 아이콘 자체를 등불로", "길을 지날 때마다 등불이 켜지는 거지").
// 읽은 날의 칸은 불이 켜져 있고, 아직 안 읽은 칸은 불꽃 자리만 비워 둔 꺼진 등잔입니다. 칸에 숫자는 적지 않습니다(며칠째인지는 칸을 누르면 나옵니다).
// 어느 책을 읽었든 읽은 날마다 한 칸이고, 마지막 칸에서 지금 고른 책을 다 읽습니다.
// 칸 옆에 몇 장인지는 적지 않습니다(2026-12-30 예랑님 요청).
// 오늘 칸에만 어디서부터 읽는지 적습니다.
// 복습 퀴즈까지 푼 칸은 테두리가 하나 더 둘러집니다(2026-12-29 예랑님 확인).
type StepProps = { index: number; path: DailyPath; fresh: boolean; onPick: (index: number) => void };
export function PathStep(props: StepProps) {
  const { round, starts } = props.path.tiles[props.index];
  return <Tinted round={round}><View style={starts && { paddingTop: pathGap }}><Step {...props} /></View></Tinted>;
}
function Step({ index, path, fresh, onPick }: StepProps) {
  const tint = useTint();
  const { background } = useAppearance();
  const { tiles, now, target, done, part, note, goal, book } = path;
  const tile = tiles[index], after = tiles[index + 1];
  const isNow = index === now, passed = index < now;
  const filled = (at: number) => at < now || (at === now && !done), open = filled(index); // 오늘 칸을 채웠으면 다음 칸은 내일까지 회색입니다.
  const verse = bible.verses[tile.from], end = bible.verses[tile.to];
  const crowned = tile.goal, ahead = crowned && index > now;
  const solved = tile.step?.quiz === true, asks = path.quizLeft && index === now - 1; // 오늘 칸에 퀴즈가 남았는지
  const tone = !open ? 'stone' : crowned ? 'mark' : 'main';
  const x = xOf(index), size = crowned ? small : node, lamp = crowned ? lampSmall : lampSize;
  const finish = index === tiles.length - 1; // 책을 다 읽는 칸
  // 글자는 길이 휜 반대쪽 빈자리에 둡니다.
  const right = x > width / 2 + 1;
  const side = right ? { right: width - x + ring / 2 + 8, alignItems: 'flex-end' as const } : { left: x + ring / 2 + 8 };
  const pop = usePop(fresh);
  return <View style={styles.row}>
    <Svg width={width} height={pathRow} style={StyleSheet.absoluteFill}>
      {index > 0 && !tile.starts && <Path d={curve(index - 1, middle - pathRow)} fill="none" stroke={open ? tint.mainEdge : tint.stoneEdge} strokeWidth={line} />}
      {after && !after.starts && <Path d={curve(index, middle)} fill="none" stroke={filled(index + 1) ? tint.mainEdge : tint.stoneEdge} strokeWidth={line} />}
      {(crowned || solved || (isNow && !done)) && <Circle cx={x} cy={middle} r={(crowned ? wreath : ring) / 2} fill={background} />}
      {solved && <Circle cx={x} cy={middle} r={crowned ? small / 2 + 6 : (ring - line) / 2} fill="none" stroke={tint.mainStrong} strokeWidth={crowned ? 3 : line} />}
      {isNow && !done && !crowned && <>
        <Circle cx={x} cy={middle} r={(ring - line) / 2} fill="none" stroke={tint.stoneEdge} strokeWidth={line} />
        {part > 0 && <Circle cx={x} cy={middle} r={(ring - line) / 2} fill="none" stroke={tint.mainStrong} strokeWidth={line} strokeLinecap="round"
          strokeDasharray={[around * part, around]} transform={`rotate(-90 ${x} ${middle})`} />}
      </>}
    </Svg>
    {crowned && <Animated.View pointerEvents="none" style={[styles.wreath, { left: x - wreath / 2 }, pop.node]}>
      <Laurel size={wreath} color={passed ? tint.mainStrong : tint.stoneEdge} />
      {/* 오늘 칸이 목표 날이면 읽은 시간만큼 잎이 진해집니다. */}
      {isNow && part > 0 && <View style={StyleSheet.absoluteFill}><Laurel size={wreath} color={tint.mainStrong} grown={Math.floor(part * leafSteps)} /></View>}
    </Animated.View>}
    {fresh && <Animated.View pointerEvents="none" style={[styles.ripple, { left: x - ring / 2, borderColor: light.halo }, pop.ripple]} />}
    <Animated.View style={[styles.node, { left: x - size / 2, top: middle - (size + depth) / 2, width: size }, pop.node]}>
      <Raised tone={tone} radius={size / 2} depth={depth} disabled={!open} onPress={() => onPick(index)}
        accessibilityLabel={`${index + 1}번째 날, ${isNow ? note : passed ? `${crowned ? '목표를 이룬 칸' : '채움'}${solved ? ', 퀴즈까지 풂' : asks ? ', 퀴즈를 풀 수 있음' : ''}` : crowned ? `${target}일 목표` : '아직 채우지 않음'}, ${verse.bookName} ${verse.chapter}장 ${verse.verse}절부터${finish ? ', 마지막 칸' : ''}`}
        faceStyle={{ width: size, height: size }}>
        {/* 아직 안 읽은 칸의 등잔은 옅게 물러나 있고, 오늘 칸의 등잔은 또렷하게 불을 기다립니다. */}
        <View style={[styles.lamp, !open && styles.waiting]}><Lamp key={fresh ? 'fresh' : 'still'} size={lamp} lit={passed} fresh={fresh} delay={lightAt} unlit={tint.mainMid} /></View>
      </Raised>
    </Animated.View>
    <View pointerEvents="none" style={[styles.side, side]}>
      {isNow && (done ? <Text style={styles.note}>{note}</Text> : <Bubble text={note} right={right} />)}
      {isNow && <Text style={styles.place}>{verse.chapter}장 {verse.verse}절부터{goal.by === 'verses' ? `\n${end.chapter}장 ${end.verse}절까지` : ''}</Text>}
      {asks && <Bubble text="퀴즈" right={right} />}
      {ahead && <Text style={styles.note}>{target}일 목표</Text>}
      {ahead && <Text style={styles.place}>{index + 1 - now}칸 남음</Text>}
      {finish && <Text style={styles.note}>{book.name} 완독</Text>}
    </View>
  </View>;
}

// 방금 채운 칸이 작아졌다가 튀어나오고, 등불이 켜지는 순간 둘레로 빛의 고리가 한 번 퍼집니다. 진동은 등불이 켜질 때 한 번 울립니다(Lamp).
function usePop(fresh: boolean) {
  const { reduceMotion } = useAppearance();
  const [scale] = useState(() => new Animated.Value(1));
  const [wave] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!fresh || reduceMotion) return;
    scale.setValue(0.3); wave.setValue(0);
    const animation = Animated.parallel([
      Animated.sequence([Animated.delay(450), Animated.spring(scale, { toValue: 1, stiffness: 300, damping: 10, mass: 0.9, useNativeDriver: native })]),
      Animated.sequence([Animated.delay(lightAt), Animated.timing(wave, { toValue: 1, duration: motion.sweep, easing: Easing.out(Easing.cubic), useNativeDriver: native })]),
    ]);
    animation.start();
    return () => { animation.stop(); scale.setValue(1); wave.setValue(1); };
  }, [fresh, reduceMotion, scale, wave]);
  return { node: { transform: [{ scale }] }, ripple: { opacity: wave.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 0.6, 0] }),
    transform: [{ scale: wave.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.9] }) }] } };
}

// 오늘 칸 옆에서 살짝 움직이며 여기서 시작하라고 알려 줍니다.
function Bubble({ text, right }: { text: string; right: boolean }) {
  const tint = useTint();
  const { reduceMotion } = useAppearance();
  const [sway] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduceMotion) return;
    const beat = { duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: native };
    const loop = Animated.loop(Animated.sequence([Animated.timing(sway, { toValue: 1, ...beat }), Animated.timing(sway, { toValue: 0, ...beat })]));
    loop.start();
    return () => loop.stop();
  }, [sway, reduceMotion]);
  return <Animated.View style={[styles.bubble, right && styles.bubbleRight, { backgroundColor: tint.main }, { transform: [{ translateX: sway.interpolate({ inputRange: [0, 1], outputRange: [0, right ? -6 : 6] }) }] }]}>
    <View style={[styles.tail, { backgroundColor: tint.main }, right ? { right: -4 } : { left: -4 }]} />
    <Text style={[styles.bubbleText, { color: tint.mainDeep }]}>{text}</Text>
  </Animated.View>;
}

const styles = StyleSheet.create({
  row: { width, height: pathRow, alignSelf: 'center' },
  node: { position: 'absolute' },
  wreath: { position: 'absolute', top: middle - wreath / 2, width: wreath, height: wreath },
  ripple: { position: 'absolute', top: middle - ring / 2, width: ring, height: ring, borderRadius: ring / 2, borderWidth: 4 },
  lamp: { left: -2, top: -2 }, // 등잔 손잡이와 불꽃의 무게가 달라서 눈으로 본 가운데에 맞춥니다.
  waiting: { opacity: 0.3 },
  side: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  note: { color: colors.navy, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  place: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  bubble: { alignSelf: 'flex-start', height: 36, paddingHorizontal: 16, marginBottom: 8, borderRadius: 12, borderCurve: 'continuous', justifyContent: 'center' },
  tail: { position: 'absolute', top: 12, width: 12, height: 12, borderRadius: 2, transform: [{ rotate: '45deg' }] },
  bubbleRight: { alignSelf: 'flex-end' },
  bubbleText: { fontSize: 15, fontWeight: '700' },
});
