import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewProps, ViewStyle } from 'react-native';

import type { Turn } from '../domain/page-turn';
import { wordCurve } from '../domain/page-turn';
import { useTint } from '../state/Tint';
import { colors } from '../theme';
import type { Tint } from '../theme';

// 말씀이 화면 어디쯤 왔는지입니다. -1은 아래에서 기다리는 다음 말씀, 0은 지금 말씀, 1은 위로 지나간 말씀입니다.
// 손가락을 따라 움직이는 값이라, 넘기다 멈춰도 자연스럽습니다.
export type Travel = Animated.AnimatedInterpolation<number>;
export const travelOf = (scroll: Animated.Value, index: number, height: number): Travel => scroll.interpolate({
  inputRange: [(index - 1) * height, index * height, (index + 1) * height], outputRange: [-1, 0, 1], extrapolate: 'clamp' });

const hold = { extrapolate: 'clamp' as const };
const lift = 46; // 어절이 떠오르는 높이

type Look = { card: Animated.WithAnimatedValue<ViewStyle>; shade?: Travel };
// 목록이 말씀을 통째로 밀어 올리므로, 제자리에 머물러야 하는 효과는 그만큼 되돌립니다(stay).
function lookOf(turn: Turn, travel: Travel, width: number, height: number): Look {
  const by = (inputRange: number[], outputRange: number[]) => travel.interpolate({ inputRange, outputRange, ...hold });
  const turned = (inputRange: number[], outputRange: string[]) => travel.interpolate({ inputRange, outputRange, ...hold });
  const stay = by([-1, 0, 1], [-height, 0, height]), far = height * 1.94; // far는 보는 눈과 화면 사이의 거리
  switch (turn) {
    // 커다란 원통의 겉면에 말씀이 한 절씩 붙어 있고, 그 원통을 굴립니다. 원통의 축은 화면 뒤쪽 radius만큼 들어간 곳에 있습니다.
    case 'dial': {
      const radius = height * 0.62;
      // 뒤로 돌아간 면은 숨깁니다. 숨기지 않으면 막 넘기기 시작할 때 앞뒤 말씀의 뒷면이 위아래로 비칩니다.
      return { shade: by([-1, 0, 1], [0.3, 0, 0.3]), card: { borderRadius: by([-0.2, 0, 0.2], [22, 0, 22]), transformOrigin: ['50%', '50%', -radius], backfaceVisibility: 'hidden',
        transform: [{ translateY: stay }, { scale: far / (far + radius) }, { perspective: far + radius }, { rotateX: turned([-1, 1], ['-84deg', '84deg']) }] } };
    }
    // 처음과 끝에서는 버티다가 가운데에서 확 끌려갑니다.
    case 'snap': {
      const at = [0, 0.06, 0.16, 0.5, 0.84, 0.94, 1], pulled = [0, 0, 0.05, 0.5, 0.95, 1, 1];
      const ahead = at.map((part, index) => (part - pulled[index]) * height);
      return { card: { borderRadius: by([-0.25, 0, 0.25], [40, 0, 40]),
        transform: [{ translateY: by([...at.slice(0, -1).map(part => part - 1), ...at], [...ahead.slice(0, -1), ...ahead]) },
          { scale: by([-0.5, -0.12, 0, 0.12, 0.5], [0.84, 0.93, 1, 0.93, 0.84]) }] } };
    }
    // 읽은 말씀은 옆으로 기울며 날아가고, 밑에 있던 다음 말씀이 커지며 올라옵니다.
    case 'fly': return { shade: by([-1, 0], [0.12, 0]), card: { borderRadius: by([-0.17, 0, 0.17], [40, 0, 40]),
      opacity: by([-1, -0.97], [0, 1]), // 그다음 말씀까지 아래로 비치지 않게, 차례가 된 한 장만 보입니다.
      transform: [{ translateX: by([0, 1], [0, width * 0.26]) }, { translateY: by([-1, 0, 1], [-height * 0.97, 0, -height * 0.28]) },
        { rotate: turned([0, 1], ['0deg', '17deg']) }, { scale: by([-1, 0], [0.87, 1]) }] } };
    // 말씀은 제자리에 있고 어절만 움직입니다. 어절의 움직임은 wordLook에 있습니다.
    case 'words': return { card: { transform: [{ translateY: stay }] } };
    // 위쪽을 축으로 종이가 들려 넘어가고, 밑에 있던 다음 장이 드러납니다.
    case 'calendar': return { shade: by([-1, 0, 1], [0.13, 0, 0.26]), card: { borderBottomLeftRadius: by([0, 0.05], [0, 26]), borderBottomRightRadius: by([0, 0.05], [0, 26]),
      transformOrigin: '50% 0%', backfaceVisibility: 'hidden', // 보는 눈은 화면 한가운데에 두고, 종이만 위쪽을 축으로 돕니다.
      transform: [{ translateY: stay }, { translateY: height / 2 }, { perspective: far }, { translateY: -height / 2 }, { rotateX: turned([0, 1], ['0deg', '96deg']) }] } };
    // 말씀이 둥근 카드로 작아지고, 다음 카드가 화면을 가득 채우며 펼쳐집니다(애플 도서 앱의 책 카드 참고).
    case 'shrink': return { card: { borderRadius: by([-0.4, 0, 0.4], [36, 0, 36]), transform: [{ scale: by([-1, -0.4, 0, 0.4, 1], [0.88, 0.9, 1, 0.9, 0.88]) }] } };
  }
}

// 말씀 한 장입니다. travel이 null이면('동작 줄이기') 아무 효과 없이 그대로 넘어갑니다.
export function TurningPage({ turn, travel, width, height, background, children }: {
  turn: Turn; travel: Travel | null; width: number; height: number; background: string; children: ReactNode;
}) {
  const tint = useTint();
  const look = travel ? lookOf(turn, travel, width, height) : null;
  return <View style={{ width, height }}>
    <Animated.View style={[styles.card, turn !== 'words' && { backgroundColor: background }, look?.card]}>
      {children}
      {look?.shade && <Animated.View pointerEvents="none" style={[styles.shade, { backgroundColor: tint.mainDeep, opacity: look.shade }]} />}
    </Animated.View>
  </View>;
}

// 말씀 둘레의 버튼과 주소가 옅어지는 정도입니다. 카드에 붙어 함께 움직이는 효과에서는 옅어지지 않습니다.
export function besideLook(turn: Turn, travel: Travel | null) {
  if (!travel || (turn !== 'words' && turn !== 'shrink')) return null;
  return { opacity: turn === 'words' ? travel.interpolate({ inputRange: [-0.42, 0, 0.42], outputRange: [0, 1, 0], ...hold })
    : travel.interpolate({ inputRange: [-1, -0.8, 0, 0.8, 1], outputRange: [0, 0.1, 1, 0.1, 0] }) };
}

export type WordLook = (order: number) => Animated.WithAnimatedValue<TextStyle>;
export function wordLook(turn: Turn, travel: Travel | null): WordLook | undefined {
  if (!travel || turn !== 'words') return undefined;
  return order => {
    const { at, shown, shift } = wordCurve(order, lift);
    return { opacity: travel.interpolate({ inputRange: at, outputRange: shown, ...hold }), transform: [{ translateY: travel.interpolate({ inputRange: at, outputRange: shift, ...hold }) }] };
  };
}

// 넘기는 동안 카드 뒤로 보이는 바탕입니다.
export const stageOf = (turn: Turn, tint: Tint, background: string) => turn === 'words' ? background : turn === 'dial' ? tint.stone : colors.fillStrong;
// 다음 말씀이 지금 말씀 밑에 깔려 있는 효과에서는, 앞 절이 위에 오도록 겹치는 차례를 뒤집습니다.
export const covers = (turn: Turn) => turn === 'fly' || turn === 'calendar';
// 앞뒤 말씀이 지금 말씀과 같은 자리에 겹쳐 있어, 눌리거나 읽히지 않게 해야 하는 효과입니다.
export const overlaps = (turn: Turn) => turn !== 'snap' && turn !== 'shrink';
export function StackedCell({ index, style, item: _, cellKey: __, ...props }: ViewProps & { index: number; item?: unknown; cellKey?: string }) {
  return <View {...props} style={[style, { zIndex: 100_000 - index }]} />;
}

const styles = StyleSheet.create({
  card: { ...StyleSheet.absoluteFill, borderCurve: 'continuous', overflow: 'hidden' },
  shade: StyleSheet.absoluteFill, // 그늘은 검정 대신 지금 색의 가장 짙은 색으로 드리웁니다.
});
