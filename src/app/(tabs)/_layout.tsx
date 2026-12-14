import { NativeTabs } from 'expo-router/native-tabs';

import { openRoomSheet } from '@/features/room/room-sheet';

import { useFocusWatcher } from '@/features/focus/use-focus-watcher';

export default function TabLayout() {
  useFocusWatcher();

  return (
    // Study·Meditation 탭은 화면을 바꾸지 않고(disabled) 방에서 시작 시트를 연다
    <NativeTabs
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
