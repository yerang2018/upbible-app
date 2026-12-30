import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  // .env.local은 업로드에서 제외하므로 원격 빌드의 공개 연결 설정을 별도로 확인합니다.
  if (process.env.EAS_BUILD === 'true') {
    const required = ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'];
    const missing = required.filter(name => !process.env[name]);
    if (missing.length) throw new Error(`로그인 연결 설정이 없는 빌드입니다. Expo 환경에 등록해 주세요: ${missing.join(', ')}`);
  }
  // 바깥 준비가 끝난 기능만 켭니다. 하나도 지정하지 않으면 결제와 쇼츠 잠금은 화면에 나오지 않습니다.
  // UPBIBLE_PREMIUM: App Store 구독 상품 등록 뒤, UPBIBLE_APP_LOCK: 애플의 Family Controls 허락 뒤,
  // 함께 통독은 서버 준비가 끝나 기본으로 켜 둡니다(2026-12-27). 급히 빼야 하면 UPBIBLE_GROUPS=0으로 만듭니다.
  const on = (name: string) => process.env[name] === '1';
  const premium = on('UPBIBLE_PREMIUM');
  const appLock = premium && on('UPBIBLE_APP_LOCK');
  // 쇼츠 잠금에 쓰는 애플의 Screen Time 부품은 허락을 받기 전까지 앱에서 빼 둡니다(package.json의 expo.autolinking.exclude).
  // 넣은 채로 내면 자동 심사에서 반려됩니다(2026-12-30). 되돌리지 않고 켜면 잠금이 조용히 빠지므로 여기서 멈춥니다.
  if (appLock && require('./package.json').expo?.autolinking?.exclude?.includes('react-native-device-activity'))
    throw new Error('쇼츠 잠금을 켜려면 docs/release/플러스_준비.md 2번대로 부품을 먼저 되돌려 주세요.');
  config = { ...config,
    extra: { ...config.extra, features: { premium, appLock, groups: process.env.UPBIBLE_GROUPS !== '0' },
      // 녹음해 둔 듣기 목소리(AI)의 소리 파일이 있는 곳. 공개 저장소 yerang2018/upbible-audio의 릴리스입니다.
      audioUrl: process.env.UPBIBLE_AUDIO_URL ?? 'https://github.com/yerang2018/upbible-audio/releases/download' },
    plugins: [...(config.plugins ?? []), ...(premium ? ['expo-iap'] : []),
      ...(appLock ? [['react-native-device-activity', { appGroup: 'group.com.kangducheol.malsseumfeed' }] as [string, object]] : [])],
  };
  if (process.env.UPBIBLE_IOS_PERSONAL_TEAM === '1') {
    // 무료 Personal Team은 Apple 로그인 capability를 서명할 수 없습니다.
    // 직접 설치하는 테스트 앱에만 적용하고 기본 출시 설정은 유지합니다.
    return {
      ...config,
      ios: { ...config.ios, usesAppleSignIn: false },
      plugins: [
        ...(config.plugins?.filter(plugin =>
          (typeof plugin === 'string' ? plugin : plugin[0]) !== 'expo-apple-authentication') ?? []),
        './plugins/with-personal-team-ios.cjs',
      ],
      extra: { ...config.extra, appleSignInDisabled: true },
    } as ExpoConfig;
  }
  return config as ExpoConfig;
};
