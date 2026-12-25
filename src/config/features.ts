import Constants from 'expo-constants';

// 바깥 준비(App Store 상품 등록, 애플 허락, 서버 적용)가 끝난 기능만 켭니다.
// 준비되지 않은 기능은 화면에 아예 나오지 않습니다. 켜는 방법은 app.config.ts에 있습니다.
const extra = (Constants.expoConfig?.extra ?? {}) as { features?: { premium?: boolean; appLock?: boolean; groups?: boolean } };
export const features = {
  premium: extra.features?.premium === true,
  appLock: extra.features?.appLock === true && extra.features?.premium === true,
  groups: extra.features?.groups === true,
};
