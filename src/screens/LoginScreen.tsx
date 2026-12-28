import { useEffect, useState } from 'react';
import { Link, Redirect, router } from 'expo-router';
import { ActivityIndicator, Animated, Easing, Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText as Text } from '../components/AppText';
import { AppleLoginButton } from '../components/AppleLoginButton';
import { GrowingPath, grownAfter } from '../components/GrowingPath';
import { signInWithApple } from '../services/apple-login';
import { Pressable } from '../components/Touch';
import { loginUnavailableReason, signInWithProvider } from '../services/account';
import { useAppearance } from '../state/Appearance';
import { useReader } from '../state/ReaderState';
import { colors, motion } from '../theme';

type Provider = 'custom:naver' | 'kakao';

export default function LoginScreen() {
  const reader = useReader();
  const { ready: looked, reduceMotion } = useAppearance();
  // 길이 거의 다 자랄 때 글이, 이어서 버튼이 떠오릅니다.
  const [words] = useState(() => new Animated.Value(0));
  const [below] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!looked) return;
    if (reduceMotion) { words.setValue(1); below.setValue(1); return; }
    const rise = (value: Animated.Value, delay: number) => Animated.timing(value, { toValue: 1, duration: motion.enter, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    const animation = Animated.parallel([rise(words, grownAfter - 400), rise(below, grownAfter - 200)]);
    animation.start();
    return () => animation.stop();
  }, [looked, reduceMotion, words, below]);
  const rising = (value: Animated.Value) => ({ opacity: value, transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] });
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState<Provider | 'apple' | null>(null);
  const [message, setMessage] = useState('');
  const unavailable = loginUnavailableReason();
  const disabled = busy || !reader.ready || reader.storageError || Boolean(unavailable);

  if (reader.ready && reader.userId) return <Redirect href="/" />;

  async function login(provider: Provider) {
    setBusy(true); setActive(provider);
    setMessage('');
    try {
      const result = await signInWithProvider(provider);
      if (result === 'redirecting') return;
      if (result === 'cancelled') setMessage('로그인을 취소했습니다.');
      else router.replace('/');
    } catch {
      setMessage('로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false); setActive(null);
    }
  }

  async function appleLogin() {
    setBusy(true); setActive('apple');
    setMessage('');
    try {
      const result = await signInWithApple();
      if (result === 'cancelled') setMessage('로그인을 취소했습니다.');
      else router.replace('/');
    } catch {
      setMessage('Apple 로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false); setActive(null);
    }
  }

  const button = (label: string, provider: Provider, backgroundColor: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => { void login(provider); }}
      style={[styles.providerButton, { backgroundColor }, (disabled && !busy || active === provider) && styles.disabled]}
    >
      <Text style={styles.providerButtonText}>{label}</Text>
    </Pressable>
  );

  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content} bounces={false}>
      <View style={styles.brand}>
        <Image
          accessibilityLabel="업바이블 로고"
          source={require('../../assets/branding/upbible-icon.png')}
          style={styles.logo}
        />
        <Text style={styles.name}>업바이블</Text>
      </View>
      {looked ? <GrowingPath still={reduceMotion} /> : <View style={styles.wait} />}
      <Animated.View style={rising(words)}>
        <Text accessibilityRole="header" style={styles.title}>하루 5분,{'\n'}말씀이 쌓입니다</Text>
      </Animated.View>

      <Animated.View style={[styles.actions, rising(below)]}>
        {button('네이버로 로그인', 'custom:naver', '#03C75A')}
        {button('카카오로 로그인', 'kakao', '#FEE500')}
        <AppleLoginButton disabled={disabled} dimmed={disabled && !busy || active === 'apple'} onPress={appleLogin} />
        {!reader.ready && <ActivityIndicator accessibilityLabel="로그인 상태 확인 중" color={colors.navy} />}
        {reader.storageError && <Text accessibilityLiveRegion="polite" style={styles.notice}>기기 기록을 확인하지 못했습니다. 기존 기록을 보존하기 위해 앱을 다시 열어 주세요.</Text>}
        {message ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{message}</Text> : null}
        <Link href="/privacy" asChild>
          <Pressable accessibilityRole="link" style={styles.privacy}>
            <Text style={styles.privacyText}>개인정보 처리 안내</Text>
          </Pressable>
        </Link>
      </Animated.View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { flexGrow: 1, justifyContent: 'space-between', padding: 24 },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logo: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#FFFFFF' },
  name: { color: colors.navy, fontSize: 17, fontWeight: '800' },
  wait: { flex: 1, minHeight: 250 },
  title: { color: colors.navy, fontSize: 30, lineHeight: 42, fontWeight: '800', textAlign: 'center' },
  actions: { gap: 8, paddingTop: 24 },
  providerButton: { minHeight: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  providerButtonText: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.55 },
  notice: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: 'center' },
  privacy: { alignItems: 'center', justifyContent: 'center', minHeight: 40 },
  privacyText: { color: colors.muted, fontSize: 12, textAlign: 'center' },
});
