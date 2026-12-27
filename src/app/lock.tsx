import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText as Text } from '../components/AppText';
import { BigButton } from '../components/Raised';
import { frame, ScreenFrame } from '../components/ScreenFrame';
import { canUseEmergency, openMinutes, versesLeft, versesToOpen } from '../domain/app-lock';
import { AppPicker } from '../services/app-lock';
import { useAppLock } from '../state/AppLock';
import { usePremium } from '../state/Premium';
import { useToday } from '../state/useToday';

const clock = (time: number) => { const date = new Date(time); return `${date.getHours()}시 ${String(date.getMinutes()).padStart(2, '0')}분`; };

export default function Lock() {
  const lock = useAppLock();
  const premium = usePremium();
  const today = useToday();
  const [picking, setPicking] = useState(false);
  if (!lock.available) return <Redirect href="/my" />;
  const { enabled } = lock.state;
  const pick = async () => { if (await lock.allow()) setPicking(true); };

  return <ScreenFrame title="쇼츠 잠금">
    <Text style={frame.body}>유튜브나 인스타그램처럼 고른 앱을 잠가 둡니다. 업바이블에서 말씀 {versesToOpen}절을 읽으면 {openMinutes}분 동안 열리고, 시간이 지나면 다시 잠깁니다.</Text>
    <View style={[frame.card, { marginTop: 8, marginBottom: 16 }]}>
      <Text style={frame.cardHeading}>{!enabled ? '잠금이 꺼져 있습니다' : lock.open ? `${clock(lock.state.openUntil)}까지 열려 있습니다` : `말씀 ${versesLeft(lock.state)}절을 더 읽으면 열립니다`}</Text>
      <Text style={frame.body}>{lock.appCount ? `고른 앱과 분류 ${lock.appCount}개` : '아직 고른 앱이 없습니다.'}</Text>
    </View>
    {/* 잠긴 동안 목록에서 앱을 빼면 잠금이 무의미해지므로, 바꾸려면 먼저 잠금을 끕니다. */}
    {!enabled && <>
      {!premium.active ? <BigButton label="플러스로 시작하기" onPress={() => router.push('/plus')} /> : <>
        <BigButton quiet={lock.appCount > 0} label={lock.appCount ? '잠글 앱 바꾸기' : '잠글 앱 고르기'} onPress={() => { void pick(); }} />
        {lock.appCount > 0 && <BigButton label="잠금 켜기" onPress={lock.turnOn} />}
      </>}
    </>}
    {enabled && <>
      {!lock.open && <BigButton label="말씀 읽으러 가기" onPress={() => router.navigate('/read')} />}
      {!lock.open && canUseEmergency(lock.state, today) && <BigButton quiet label={`급할 때 바로 열기 (하루 한 번)`} onPress={lock.emergency} />}
      <BigButton quiet label="잠금 끄기" onPress={lock.turnOff} />
    </>}
    {lock.message ? <Text role="alert" style={frame.notice}>{lock.message}</Text> : null}
    <Text style={frame.small}>어떤 앱을 골랐는지, 얼마나 썼는지는 업바이블이 볼 수 없습니다. 고른 앱은 이 아이폰 안에만 저장됩니다. 업바이블을 지우면 잠금도 풀립니다.</Text>
    {picking && <AppPicker onClose={() => { setPicking(false); lock.refreshApps(); }} />}
  </ScreenFrame>;
}
