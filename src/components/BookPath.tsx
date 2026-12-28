import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { bible } from '../data/bible';
import { isMark, nextMark } from '../domain/daily-reading';
import { haptic } from '../services/haptics';
import { useAppearance } from '../state/Appearance';
import { Tinted, useTint } from '../state/Tint';
import type { DailyPath } from '../state/useDailyPath';
import { colors, motion, serif, tints } from '../theme';
import { AppText as Text } from './AppText';
import { Laurel, leafSteps } from './Laurel';
import { Raised } from './Raised';

const native = Platform.OS !== 'web';
const width = 320, node = 62, small = 48, depth = 6, ring = 88, wreath = 100, line = 5;
export const pathRow = 104;
const bend = 80; // 길이 가운데에서 좌우로 휘는 폭
const middle = pathRow / 2;
const xOf = (index: number) => width / 2 + Math.sin(index * Math.PI / 4) * bend;
const curve = (from: number, y: number) => {
  const a = xOf(from), b = xOf(from + 1);
  return `M ${a} ${y} C ${a} ${y + middle}, ${b} ${y + middle}, ${b} ${y + pathRow}`;
};
const around = Math.PI * (ring - line);

// 하루에 한 칸씩 채워 가는 길의 한 줄입니다. 지나온 길과 칸은 채웠던 때의 색으로 남고, 남은 길은 아주 옅은 회색빛입니다.
// 3, 7, 14번째처럼 중간 목표인 칸에는 월계관을 두릅니다. fresh는 방금 채운 칸입니다.
type StepProps = { index: number; path: DailyPath; fresh: boolean };
export function PathStep(props: StepProps) {
  return <Tinted round={props.path.roundAt(props.index)}><Step {...props} /></Tinted>;
}
function Step({ index, path, fresh }: StepProps) {
  const tint = useTint();
  const { background } = useAppearance();
  const { trail, now, total, end, done, due, part, note, next, goal, onStep } = path;
  const isNow = index === now, passed = index < now;
  const filled = (at: number) => at < now || (at === now && !done), open = filled(index); // 오늘 칸을 채웠으면 다음 칸은 내일까지 회색입니다.
  const verse = isNow ? next : passed ? bible.verses[trail[index].from] : null;
  const before = index > 0 && passed ? bible.verses[trail[index - 1].from] : null;
  const isGoal = index === end - 1, crowned = isMark(index + 1) || isGoal;
  const upcoming = !isNow && index === (end > now + 1 ? Math.min(end, nextMark(now)) : nextMark(now)) - 1; // 바로 다음 중간 목표
  const tone = !open ? 'stone' : crowned ? 'mark' : 'main';
  const x = xOf(index), size = crowned ? small : node;
  const mark = passed && verse ? verse.bookId !== before?.bookId ? verse.bookName : verse.chapter !== before.chapter ? `${verse.chapter}장` : null : null;
  // 글자는 길이 휜 반대쪽 빈자리에 둡니다.
  const right = x > width / 2 + 1;
  const side = right ? { right: width - x + ring / 2 + 8, alignItems: 'flex-end' as const } : { left: x + ring / 2 + 8 };
  const pop = usePop(fresh);
  const after = tints[path.roundAt(index + 1) % tints.length]; // 다음 칸으로 이어지는 길은 다음 칸의 색입니다.
  return <View style={styles.row}>
    <Svg width={width} height={pathRow} style={StyleSheet.absoluteFill}>
      {index > 0 && <Path d={curve(index - 1, middle - pathRow)} fill="none" stroke={open ? tint.mainEdge : tint.stoneEdge} strokeWidth={line} />}
      {index < total - 1 && <Path d={curve(index, middle)} fill="none" stroke={filled(index + 1) ? after.mainEdge : after.stoneEdge} strokeWidth={line} />}
      {(crowned || (isNow && !done)) && <Circle cx={x} cy={middle} r={(crowned ? wreath : ring) / 2} fill={background} />}
      {isNow && !done && !crowned && <>
        <Circle cx={x} cy={middle} r={(ring - line) / 2} fill="none" stroke={tint.stoneEdge} strokeWidth={line} />
        {part > 0 && <Circle cx={x} cy={middle} r={(ring - line) / 2} fill="none" stroke={tint.mainStrong} strokeWidth={line} strokeLinecap="round"
          strokeDasharray={[around * part, around]} transform={`rotate(-90 ${x} ${middle})`} />}
      </>}
    </Svg>
    {crowned && <Animated.View pointerEvents="none" style={[styles.wreath, { left: x - wreath / 2 }, pop.node]}>
      <Laurel size={wreath} color={passed ? tint.mainStrong : tint.stoneEdge} />
      {/* 오늘 칸이 중간 목표면 읽은 시간만큼 잎이 진해집니다. */}
      {isNow && part > 0 && <View style={StyleSheet.absoluteFill}><Laurel size={wreath} color={tint.mainStrong} grown={Math.floor(part * leafSteps)} /></View>}
    </Animated.View>}
    {fresh && <Animated.View pointerEvents="none" style={[styles.ripple, { left: x - ring / 2, borderColor: tint.mainStrong }, pop.ripple]} />}
    <Animated.View style={[styles.node, { left: x - size / 2, top: middle - (size + depth) / 2, width: size }, pop.node]}>
      <Raised tone={tone} radius={size / 2} depth={depth} disabled={!open} onPress={() => onStep(index)}
        accessibilityLabel={`${index + 1}번째 칸, ${isNow ? due ? '복습 퀴즈가 남음' : note : passed ? '채움' : isGoal ? `${goal.days}일 목표` : crowned ? '중간 목표' : '아직 채우지 않음'}${verse && !(isNow && due) ? `, ${verse.bookName} ${verse.chapter}장 ${verse.verse}절부터` : ''}`}
        faceStyle={{ width: size, height: size }}>
        <Text style={[styles.number, { color: open ? tint.mainDeep : colors.muted }]}>{index + 1}</Text>
      </Raised>
    </Animated.View>
    <View pointerEvents="none" style={[styles.side, side]}>
      {isNow && (done ? <Text style={styles.note}>{note}</Text> : <Bubble text={note} right={right} />)}
      {isNow && <Text style={styles.place}>{due ? '약 1분' : `${next.chapter}장 ${next.verse}절부터`}</Text>}
      {mark !== null && <Text style={styles.place}>{mark}</Text>}
      {isGoal && !isNow && <Text style={styles.note}>{goal.days}일 목표</Text>}
      {upcoming && <Text style={styles.place}>{index + 1 - now}칸 남음</Text>}
    </View>
  </View>;
}

// 방금 채운 칸이 작아졌다가 튀어나오고, 둘레로 고리가 한 번 퍼집니다.
function usePop(fresh: boolean) {
  const { reduceMotion } = useAppearance();
  const [scale] = useState(() => new Animated.Value(1));
  const [wave] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!fresh || reduceMotion) return;
    scale.setValue(0.3); wave.setValue(0);
    const animation = Animated.sequence([Animated.delay(450), Animated.parallel([
      Animated.spring(scale, { toValue: 1, stiffness: 300, damping: 10, mass: 0.9, useNativeDriver: native }),
      Animated.timing(wave, { toValue: 1, duration: motion.sweep, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
    ])]);
    const touch = setTimeout(() => haptic('press'), 500);
    animation.start();
    return () => { clearTimeout(touch); animation.stop(); scale.setValue(1); wave.setValue(1); };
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
  number: { fontFamily: serif, fontSize: 21, lineHeight: 28 },
  side: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  note: { color: colors.navy, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  place: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  bubble: { alignSelf: 'flex-start', height: 36, paddingHorizontal: 16, marginBottom: 8, borderRadius: 12, borderCurve: 'continuous', justifyContent: 'center' },
  tail: { position: 'absolute', top: 12, width: 12, height: 12, borderRadius: 2, transform: [{ rotate: '45deg' }] },
  bubbleRight: { alignSelf: 'flex-end' },
  bubbleText: { fontSize: 15, fontWeight: '700' },
});
