import { NativeTabs } from 'expo-router/native-tabs';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useSyncExternalStore } from 'react';

import { useGameStore } from '@/store/game-store';

SplashScreen.preventAutoHideAsync();

const subscribeHydration = (onChange: () => void) =>
  useGameStore.persist.onFinishHydration(onChange);
const getHydrated = () => useGameStore.persist.hasHydrated();

function useStoreHydrated() {
  // 서버 렌더링(web)에는 저장소가 없으므로 항상 false로 시작한다
  return useSyncExternalStore(subscribeHydration, getHydrated, () => false);
}

export default function RootLayout() {
  const hydrated = useStoreHydrated();

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync();
  }, [hydrated]);

  // 저장된 데이터를 불러오기 전에는 스플래시 화면을 유지한다
  if (!hydrated) return null;

  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Room</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="study">
        <NativeTabs.Trigger.Label>Study</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'timer', selected: 'timer' }} md="timer" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="shop">
        <NativeTabs.Trigger.Label>Shop</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'bag', selected: 'bag.fill' }} md="shopping_bag" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="my-cat">
        <NativeTabs.Trigger.Label>My Cat</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'pawprint', selected: 'pawprint.fill' }} md="pets" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
