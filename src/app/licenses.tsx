import { AppText as Text } from '../components/AppText';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackBar } from '../components/ScreenFrame';
import { licenseNotices } from '../content/licenses';
import { attributionFull } from '../data/bible';
import { recordedVoices } from '../state/ListeningChoice';
import { colors } from '../theme';

export default function Licenses() {
  return <SafeAreaView style={styles.screen}>
    <BackBar fallback="/" />
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>출처와 라이선스</Text>
      <Text style={styles.label}>성경 본문</Text>
      <Text selectable style={styles.paragraph}>{attributionFull}</Text>
      <Text style={styles.paragraph}>본문을 임의로 바꾸거나 다른 번역본을 섞지 않았습니다. 현재 읽기 범위는 구약·신약 66권·1,189장 (원본 절 번호 기준 31,103개 항목)입니다.</Text>
      <Text style={styles.label}>전자 데이터</Text>
      <Text style={styles.paragraph}>thiagobodruk/bible의 개역한글 데이터를 사용합니다.</Text>
      <Text selectable style={styles.license}>{licenseNotices.bible}</Text>
      <Text style={styles.label}>한글 명조 글꼴</Text>
      <Text style={styles.paragraph}>나눔명조, SIL Open Font License 1.1</Text>
      <Text selectable style={styles.license}>{licenseNotices.font}</Text>
      {recordedVoices && <>
        <Text style={styles.label}>듣기 목소리</Text>
        <Text style={styles.paragraph}>여성 1·2, 남성 1·2 목소리는 사람이 녹음한 것이 아니라 AI가 만든 목소리입니다. 수퍼톤이 공개한 Supertonic 3 모델(BigScience OpenRAIL-M 조건)로 개역한글 본문을 읽어 만들었습니다. 녹음을 불러오지 못할 때는 휴대폰에 들어 있는 목소리가 대신 읽습니다.</Text>
      </>}
      <Text style={styles.label}>아이콘</Text>
      <Text style={styles.paragraph}>아이폰에서는 애플이 제공하는 시스템 아이콘(SF Symbols)을, 그 밖에서는 이 앱을 위해 직접 작성한 도형을 씁니다.</Text>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  title: { fontSize: 28, fontWeight: '700', color: colors.navy, marginTop: 8 },
  content: { paddingHorizontal: 24, paddingBottom: 24 },
  label: { fontSize: 14, fontWeight: '600', color: colors.navy, marginTop: 24, marginBottom: 8 },
  paragraph: { fontSize: 13, lineHeight: 24, color: colors.muted, marginBottom: 8 },
  license: { fontSize: 11, lineHeight: 20, color: colors.muted },
});
