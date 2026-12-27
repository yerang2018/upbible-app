import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { leaves } from './laurel-shape';

export const leafSteps = leaves.length / 4; // 양쪽이 두 잎씩 함께 자랍니다.

// 중간 목표를 두르는 월계관입니다. grown만큼 아래에서 위로 잎이 자랍니다.
export function Laurel({ size, color, grown = leafSteps, children }: { size: number; color: string; grown?: number; children?: ReactNode }) {
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={size} height={size} viewBox="-1.08 -1.08 2.16 2.16" style={StyleSheet.absoluteFill}>
      <Path d={leaves.slice(0, grown * 4).map(leaf => leaf.path).join('')} fill={color} />
    </Svg>
    {children}
  </View>;
}
