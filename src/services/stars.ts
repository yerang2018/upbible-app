import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as StoreReview from 'expo-store-review';

// 스스로 정한 목표를 이룬 날에만, 애플이 만든 별점 창을 한 번 띄웁니다(2027-01-02).
// 가장 기쁜 순간이고 읽기를 방해하지 않는 때입니다. 같은 버전에서는 다시 묻지 않고, 애플도 한 해에 세 번까지만 보여 줍니다.
// 별점을 주었는지는 앱이 알 수 없습니다. 별점을 주면 무엇을 준다는 말은 애플 규정에 어긋나므로 쓰지 않습니다.
const key = '@malsseum-feed/stars/v1';
export async function askForStars() {
  try {
    const version = Constants.expoConfig?.version ?? '';
    if (await AsyncStorage.getItem(key) === version || !await StoreReview.isAvailableAsync()) return;
    await AsyncStorage.setItem(key, version);
    await StoreReview.requestReview();
  } catch { /* 창을 못 띄워도 앱은 그대로 씁니다. */ }
}
