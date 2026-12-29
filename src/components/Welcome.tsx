import { Image, StyleSheet, View } from 'react-native';

import { colors } from '../theme';
import { AppText as Text } from './AppText';

// 로그인 화면과 인트로에 똑같이 쓰는 로고와 소개입니다.
export function Brand() {
  return <View style={styles.brand}>
    <Image accessibilityLabel="업바이블 로고" source={require('../../assets/branding/upbible-icon.png')} style={styles.logo} />
    <Text style={styles.name}>업바이블</Text>
  </View>;
}

export const Slogan = () => <Text accessibilityRole="header" style={styles.title}>하루 5분,{'\n'}말씀이 쌓입니다</Text>;

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logo: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#FFFFFF' },
  name: { color: colors.navy, fontSize: 17, fontWeight: '800' },
  title: { color: colors.navy, fontSize: 30, lineHeight: 42, fontWeight: '800', textAlign: 'center' },
});
