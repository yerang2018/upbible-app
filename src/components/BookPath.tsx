import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { bible } from '../data/bible';
import { useAppearance } from '../state/Appearance';
import type { DailyPath } from '../state/useDailyPath';
import { colors, serif } from '../theme';
import { AppText as Text } from './AppText';
import { Raised, toneText } from './Raised';

const width = 280, node = 56, depth = 6, ring = 78, line = 4;
export const pathRow = 88;
const bend = 76; // 길이 가운데에서 좌우로 휘는 폭
const middle = pathRow / 2;
const xOf = (index: number) => width / 2 + Math.sin(index * Math.PI / 4) * bend;
const curve = (from: number, y: number) => {
  const a = xOf(from), b = xOf(from + 1);
  return `M ${a} ${y} C ${a} ${y + middle}, ${b} ${y + middle}, ${b} ${y + pathRow}`;
};
const around = Math.PI * (ring - line);

// 하루에 한 칸씩 채워 가는 길의 한 줄입니다. 지나온 길과 칸은 먹색, 남은 길은 옅은 회색입니다.
export function PathStep({ index, path }: { index: number; path: DailyPath }) {
  const { background } = useAppearance();
  const { trail, now, total, done, part, note, next, left, goal, onStep } = path;
  const isNow = index === now, passed = index < now;
  const filled = (at: number) => at < now || (at === now && !done), open = filled(index); // 오늘 칸을 채웠으면 다음 칸은 내일까지 회색입니다.
  const verse = isNow ? next : passed ? bible.verses[trail[index].from] : null;
  const before = index > 0 && passed ? bible.verses[trail[index - 1].from] : null;
  const isGoal = left > 0 && index === total - 1;
  const x = xOf(index);
  const mark = passed && verse ? verse.bookId !== before?.bookId ? verse.bookName : verse.chapter !== before.chapter ? `${verse.chapter}장` : null : null;
  // 글자는 길이 휜 반대쪽 빈자리에 둡니다.
  const side = x > width / 2 + 1 ? { right: width - x + ring / 2 + 8, alignItems: 'flex-end' as const } : { left: x + ring / 2 + 8 };
  return <View style={styles.row}>
    <Svg width={width} height={pathRow} style={StyleSheet.absoluteFill}>
      {index > 0 && <Path d={curve(index - 1, middle - pathRow)} fill="none" stroke={open ? colors.navy : colors.stoneEdge} strokeWidth={line} />}
      {index < total - 1 && <Path d={curve(index, middle)} fill="none" stroke={filled(index + 1) ? colors.navy : colors.stoneEdge} strokeWidth={line} />}
      {isNow && !done && <>
        <Circle cx={x} cy={middle} r={ring / 2} fill={background} />
        <Circle cx={x} cy={middle} r={(ring - line) / 2} fill="none" stroke={colors.stoneEdge} strokeWidth={line} />
        {part > 0 && <Circle cx={x} cy={middle} r={(ring - line) / 2} fill="none" stroke={colors.navy} strokeWidth={line} strokeLinecap="round"
          strokeDasharray={[around * part, around]} transform={`rotate(-90 ${x} ${middle})`} />}
      </>}
    </Svg>
    <Raised tone={open ? 'ink' : 'stone'} radius={node / 2} depth={depth} disabled={!open} onPress={() => onStep(index)}
      accessibilityLabel={`${index + 1}번째 칸, ${isNow ? note : passed ? '채움' : isGoal ? `${goal.days}일 목표` : '아직 채우지 않음'}${verse ? `, ${verse.bookName} ${verse.chapter}장 ${verse.verse}절부터` : ''}`}
      style={[styles.node, { left: x - node / 2 }]} faceStyle={styles.face}>
      <Text style={[styles.number, { color: open ? toneText('ink') : colors.faint }]}>{index + 1}</Text>
    </Raised>
    <View pointerEvents="none" style={[styles.side, side]}>
      {isNow && <Text style={styles.note}>{note}</Text>}
      {isNow && <Text style={styles.place}>{next.chapter}장 {next.verse}절부터</Text>}
      {mark !== null && <Text style={styles.place}>{mark}</Text>}
      {isGoal && <Text style={styles.note}>{goal.days}일 목표</Text>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  row: { width, height: pathRow, alignSelf: 'center' },
  node: { position: 'absolute', top: middle - (node + depth) / 2, width: node },
  face: { width: node, height: node },
  number: { fontFamily: serif, fontSize: 20, lineHeight: 26 },
  side: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  note: { color: colors.navy, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  place: { color: colors.muted, fontSize: 13, lineHeight: 19 },
});
