import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppearanceProvider } from '../state/Appearance';
import { AppLockProvider } from '../state/AppLock';
import { DailyReadingProvider } from '../state/DailyReading';
import { ListeningChoiceProvider } from '../state/ListeningChoice';
import { PremiumProvider } from '../state/Premium';
import { ReaderProvider } from '../state/ReaderState';
import { TintProvider } from '../state/Tint';
import { ProgressSharing } from '../state/useShareProgress';
import { WidgetProvider } from '../state/WidgetTheme';
import { colors } from '../theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    NanumMyeongjo: require('../../assets/fonts/NanumMyeongjo-Regular.ttf'),
  });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.paper, justifyContent: 'center', alignItems: 'center' }}>
    {error ? <Text>글꼴을 불러오지 못했습니다. 앱을 다시 열어 주세요.</Text>
      : <ActivityIndicator accessibilityLabel="화면 준비 중" color={colors.navy} />}
  </View>;

  return <SafeAreaProvider>
    <StatusBar style="dark" />
    <AppearanceProvider><ReaderProvider><DailyReadingProvider><TintProvider><PremiumProvider><AppLockProvider><WidgetProvider><ListeningChoiceProvider>
      <ProgressSharing />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" />
        <Stack.Screen name="licenses" />
        <Stack.Screen name="privacy" />
        <Stack.Screen name="account" />
        <Stack.Screen name="account-test" />
        <Stack.Screen name="goal" />
        <Stack.Screen name="quiz" options={{ gestureEnabled: false }} />
        <Stack.Screen name="done" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="plus" />
        <Stack.Screen name="lock" />
        <Stack.Screen name="groups" />
        <Stack.Screen name="support" />
        <Stack.Screen name="delete-account" />
      </Stack>
    </ListeningChoiceProvider></WidgetProvider></AppLockProvider></PremiumProvider></TintProvider></DailyReadingProvider></ReaderProvider></AppearanceProvider>
  </SafeAreaProvider>;
}
