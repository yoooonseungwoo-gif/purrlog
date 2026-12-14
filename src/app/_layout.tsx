import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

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
  const catCreated = useGameStore((s) => s.catCreated);
  const onboardingSeen = useGameStore((s) => s.onboardingSeen);

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync();
  }, [hydrated]);

  // 저장된 데이터를 불러오기 전에는 스플래시 화면을 유지한다
  if (!hydrated) return null;

  // 처음: 안내 3장 → 고양이 만들기. 고양이가 있으면 탭만 열린다
  return (
    <GestureHandlerRootView style={styles.root}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={catCreated}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="my-cat" />
          <Stack.Screen name="activity-log" />
          <Stack.Screen name="options" />
        </Stack.Protected>
        <Stack.Protected guard={!catCreated && !onboardingSeen}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={!catCreated && onboardingSeen}>
          <Stack.Screen name="create-cat" />
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
