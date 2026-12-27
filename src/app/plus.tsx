import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';

import { AppText as Text } from '../components/AppText';
import { BigButton } from '../components/Raised';
import { frame, ScreenFrame } from '../components/ScreenFrame';
import { Pressable } from '../components/Touch';
import { features } from '../config/features';
import { openMinutes, versesToOpen } from '../domain/app-lock';
import { manageSubscription } from '../services/store';
import type { PlanId } from '../services/store';
import { usePremium } from '../state/Premium';
import { colors } from '../theme';

const benefits = [
  ...(features.appLock ? [{ title: '쇼츠 잠금', text: `고른 앱을 잠그고, 말씀 ${versesToOpen}절을 읽으면 ${openMinutes}분 동안 엽니다.` }] : []),
  { title: '말씀 듣기', text: '읽던 곳부터 이어서 소리로 들려 드립니다.' },
  { title: '꾸민 위젯', text: '밤하늘, 모래, 숲, 새벽 색으로 첫 화면을 꾸밉니다.' },
];
const planNames: Record<PlanId, { name: string; unit: string }> = { yearly: { name: '1년', unit: '년' }, monthly: { name: '한 달', unit: '월' } };

export default function Plus() {
  const premium = usePremium();
  const [picked, setPicked] = useState<PlanId>('yearly');
  if (!features.premium) return <Redirect href="/my" />;
  const plan = premium.plans.find(item => item.id === picked) ?? premium.plans[0];

  return <ScreenFrame title="업바이블 플러스">
    <Text style={frame.body}>성경 읽기와 1년 통독은 언제나 무료입니다. 플러스는 말씀과 더 가까이 지내도록 돕는 기능입니다.</Text>
    <View style={[frame.card, styles.benefits]}>{benefits.map(item => <View key={item.title}>
      <Text style={styles.benefitTitle}>{item.title}</Text><Text style={frame.body}>{item.text}</Text>
    </View>)}</View>

    {premium.active ? <>
      <Text style={frame.notice}>플러스를 이용하고 있습니다. 고맙습니다.</Text>
      <BigButton quiet label="구독 관리하기" onPress={() => { manageSubscription().catch(() => {}); }} />
    </> : premium.loading ? <ActivityIndicator color={colors.navy} accessibilityLabel="상품 불러오는 중" />
      : !plan ? <Text style={frame.notice}>지금은 구독 상품을 불러올 수 없습니다. 인터넷 연결을 확인하고 다시 열어 주세요.</Text> : <>
        {premium.plans.map(item => <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ checked: item.id === plan.id }}
          onPress={() => setPicked(item.id)} style={[frame.card, styles.plan, item.id === plan.id && styles.picked]}>
          <Text style={styles.planName}>{planNames[item.id].name}</Text>
          <Text style={styles.price}>{item.price} / {planNames[item.id].unit}</Text>
        </Pressable>)}
        <BigButton disabled={premium.busy} label={premium.busy ? '확인 중…' : plan.trial ? '7일 무료로 시작하기' : '구독 시작하기'} onPress={() => premium.buy(plan.id)} />
        <Text style={frame.small}>{plan.trial ? `처음 구독하는 분은 7일 동안 무료이고, 그 뒤 ${planNames[plan.id].unit} ${plan.price}이 결제됩니다. ` : `${planNames[plan.id].unit} ${plan.price}이 결제됩니다. `}
          끝나기 24시간 전까지 해지하지 않으면 자동으로 이어집니다. 해지는 아이폰 설정의 Apple 계정에서 언제든 할 수 있습니다.</Text>
      </>}
    {premium.message ? <Text role="alert" style={frame.notice}>{premium.message}</Text> : null}
    {!premium.active && <BigButton quiet disabled={premium.busy} label="구매 복원" onPress={premium.restore} />}
    <View style={styles.links}>
      <Pressable accessibilityRole="link" style={styles.link} onPress={() => { void Linking.openURL('https://www.apple.com/legal/internet-services/itunes/dev/stdeula/'); }}><Text style={frame.small}>이용 약관</Text></Pressable>
      <Pressable accessibilityRole="link" style={styles.link} onPress={() => { void Linking.openURL('https://yerang2018.github.io/upbible-site/privacy/'); }}><Text style={frame.small}>개인정보 처리방침</Text></Pressable>
    </View>
  </ScreenFrame>;
}
const styles = StyleSheet.create({
  benefits: { gap: 16, marginTop: 8, marginBottom: 16 }, benefitTitle: { fontSize: 15, fontWeight: '700', color: colors.navy },
  plan: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 2 },
  picked: { borderColor: colors.navy }, planName: { fontSize: 16, fontWeight: '700', color: colors.navy }, price: { fontSize: 15, color: colors.navy },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 8 }, link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
});
