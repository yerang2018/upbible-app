import Constants from 'expo-constants';

// 바깥 준비(App Store 상품 등록, 애플 허락, 서버 적용)가 끝난 기능만 켭니다.
// 준비되지 않은 기능은 화면에 아예 나오지 않습니다. 켜는 방법은 app.config.ts에 있습니다.
const extra = (Constants.expoConfig?.extra ?? {}) as { features?: { premium?: boolean; appLock?: boolean; groups?: boolean }; audioUrl?: string };
// premium이 꺼져 있으면(지금) 듣기와 꾸민 위젯은 모두에게 무료이고 결제 화면은 나오지 않습니다. 켜면 구독한 사람만 씁니다.
export const features = {
  premium: extra.features?.premium === true,
  appLock: extra.features?.appLock === true && extra.features?.premium === true,
  groups: extra.features?.groups === true,
};
// 녹음해 둔 듣기 목소리(AI)의 소리 파일이 있는 곳입니다. 비어 있으면 휴대폰의 기본 목소리만 씁니다.
export const audioUrl = typeof extra.audioUrl === 'string' ? extra.audioUrl.replace(/\/+$/, '') : '';
