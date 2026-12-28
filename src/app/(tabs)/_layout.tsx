import { Redirect, Tabs } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { ActivityIndicator, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LineIcon } from '../../components/LineIcon';
import { Pressable } from '../../components/Touch';
import { haptic } from '../../services/haptics';
import { useAppearance } from '../../state/Appearance';
import { useDailyReading } from '../../state/DailyReading';
import { useReader } from '../../state/ReaderState';
import { colors } from '../../theme';

// 앱을 켜면 맨 왼쪽의 길이 먼저 열립니다.
const tabs = [
  { name: 'index', title: '길', label: '길 탭', icon: 'path', sf: { default: 'point.topleft.down.to.point.bottomright.curvepath', selected: 'point.topleft.down.to.point.bottomright.curvepath.fill' } },
  { name: 'home', title: '홈', label: '홈 탭', icon: 'home', sf: { default: 'house', selected: 'house.fill' } },
  { name: 'read', title: '읽기', label: '읽기 탭', icon: 'book', sf: { default: 'book', selected: 'book.fill' } },
  { name: 'my', title: 'MY', label: 'MY 탭', icon: 'person', sf: { default: 'person', selected: 'person.fill' } },
] as const;

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { background } = useAppearance();
  const reader = useReader();
  const daily = useDailyReading();
  if (Platform.OS !== 'web' && (!reader.ready || (reader.userId && !daily.ready))) return <View style={{ flex: 1, backgroundColor: background, justifyContent: 'center', alignItems: 'center' }}>
    <ActivityIndicator accessibilityLabel="로그인 상태 확인 중" color={colors.navy} />
  </View>;
  if (Platform.OS !== 'web' && !reader.userId) return <Redirect href="/login" />;
  // 처음 가입했거나 아직 목표가 없으면 하루에 읽을 시간과 연속 일수부터 정합니다.
  if (Platform.OS !== 'web' && !daily.goal) return <Redirect href="/goal" />;

  // 아이폰에서는 시스템 탭을 그대로 씁니다. iOS 26 이상에서는 화면 위에 뜬 유리 탭이 되고,
  // 탭을 바꿀 때의 움직임도 시스템이 맡습니다. 홈과 읽기는 화면이 탭 아래까지 이어지므로 여백을 직접 잡습니다.
  if (Platform.OS === 'ios') return <NativeTabs tintColor={colors.main} screenListeners={{ tabPress: () => haptic('select') }}
    labelStyle={{ default: { fontSize: 10, fontWeight: '500' }, selected: { fontSize: 10, fontWeight: '700' } }}>
    {tabs.map(tab => <NativeTabs.Trigger key={tab.name} name={tab.name} accessibilityLabel={tab.label}
      disableAutomaticContentInsets={tab.name !== 'my'} contentStyle={{ backgroundColor: background }}>
      <NativeTabs.Trigger.Icon sf={tab.sf} />
      <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
    </NativeTabs.Trigger>)}
  </NativeTabs>;

  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: colors.main,
    tabBarInactiveTintColor: colors.faint,
    tabBarLabelPosition: 'below-icon',
    tabBarAllowFontScaling: false,
    tabBarButton: ({ href, pressOpacity, hoverEffect, ref, ...props }) => <Pressable {...props} haptic="select" />,
    tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 4 },
    tabBarStyle: {
      backgroundColor: background, borderTopColor: colors.line, elevation: 0,
      height: 70 + Math.max(insets.bottom, 12),
      paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12),
    },
  }}>
    {tabs.map(tab => <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title, tabBarAccessibilityLabel: tab.label,
      tabBarIcon: ({ focused }) => <LineIcon name={tab.icon} size={25} color={focused ? colors.main : colors.faint} filled={focused} />,
    }} />)}
  </Tabs>;
}
