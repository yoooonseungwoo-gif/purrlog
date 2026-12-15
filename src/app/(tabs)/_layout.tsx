import { Tabs } from 'expo-router/js-tabs';
import { NativeTabs } from 'expo-router/native-tabs';
import { Platform, Text } from 'react-native';

import { useImmersive } from '@/features/room/immersive';
import { openRoomSheet } from '@/features/room/room-sheet';

import { useFocusWatcher } from '@/features/focus/use-focus-watcher';

export default function TabLayout() {
  useFocusWatcher();
  // 전체 화면 보기에서는 아래 탭을 숨긴다
  const immersive = useImmersive((s) => s.immersive);

  // 웹에서는 NativeTabs가 화면 위쪽에 검은 막대로 나오므로, 앱처럼 아래쪽 탭을 쓴다
  if (Platform.OS === 'web') return <WebTabs hidden={immersive} />;

  return (
    // Study·Meditation 탭은 화면을 바꾸지 않고(disabled) 방에서 시작 시트를 연다
    <NativeTabs
      hidden={immersive}
      screenListeners={({ route }) => ({
        tabPress: () => {
          if (route.name === 'study') openRoomSheet('focus');
          else if (route.name === 'meditation') openRoomSheet('meditate');
        },
      })}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Room</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="study" disabled>
        <NativeTabs.Trigger.Label>Study</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'timer', selected: 'timer' }} md="timer" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="meditation" disabled>
        <NativeTabs.Trigger.Label>Meditation</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'leaf', selected: 'leaf.fill' }} md="self_improvement" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="shop">
        <NativeTabs.Trigger.Label>Shop</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'bag', selected: 'bag.fill' }} md="shopping_bag" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

const WEB_TAB_ICON: Record<string, string> = { index: '🏠', study: '⏱️', meditation: '🧘', shop: '🛍️' };

function WebTabs({ hidden }: { hidden: boolean }) {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: hidden ? { display: 'none' } : undefined,
        tabBarActiveTintColor: '#7A4A1E',
        tabBarIcon: ({ focused }) => (
          <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.6 }}>{WEB_TAB_ICON[route.name]}</Text>
        ),
      })}
      screenListeners={({ route }) => ({
        tabPress: (e) => {
          // Study·Meditation은 화면을 바꾸지 않고 방에서 시작 시트를 연다
          if (route.name === 'study' || route.name === 'meditation') {
            e.preventDefault();
            openRoomSheet(route.name === 'study' ? 'focus' : 'meditate');
          }
        },
      })}>
      <Tabs.Screen name="index" options={{ title: 'Room' }} />
      <Tabs.Screen name="study" options={{ title: 'Study' }} />
      <Tabs.Screen name="meditation" options={{ title: 'Meditation' }} />
      <Tabs.Screen name="shop" options={{ title: 'Shop' }} />
    </Tabs>
  );
}
