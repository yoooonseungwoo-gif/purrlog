/**
 * 전체 화면 보기: 위 상태바(이름·포만감·츄르, 휴대폰 상태 표시줄)와 아래 메뉴(탭, 안드로이드 내비게이션 바)를
 * 밀어서 숨기고 방을 크게 본다. 숨긴 뒤에는 화면 끝에서 끌어오거나 손잡이 아이콘을 누르면 다시 나온다.
 */
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { create } from 'zustand';

// ───────────────────────────────────────────────
// 전체 화면 수치
// ───────────────────────────────────────────────
export const IMMERSIVE = {
  /** 화면 위·아래 끝에서 끌기를 받는 띠 높이(px) */
  edgePx: 28,
  /** 이만큼(px) 끌면 숨기거나 보인다 */
  swipePx: 24,
} as const;
// ───────────────────────────────────────────────

type ImmersiveState = { immersive: boolean; setImmersive: (on: boolean) => void };

/** 앱을 다시 켜면 메뉴가 보이는 상태로 시작한다 (저장하지 않는다) */
export const useImmersive = create<ImmersiveState>((set) => ({
  immersive: false,
  setImmersive: (on) => set({ immersive: on }),
}));

/** 휴대폰 상태 표시줄·내비게이션 바를 전체 화면에 맞춰 숨긴다 */
export function SystemBars() {
  const immersive = useImmersive((s) => s.immersive);
  return (
    <>
      <StatusBar hidden={immersive} />
      <NavigationBar hidden={immersive} />
    </>
  );
}

/** 위아래로 끌어서 메뉴를 숨기거나(밀기) 보이게(끌어오기) 하는 제스처. dir: 숨기는 쪽으로 미는 방향 */
export function useEdgeSwipe(hideDir: 'up' | 'down') {
  const setImmersive = useImmersive((s) => s.setImmersive);
  return usePanGesture({
    activeOffsetY: [-12, 12],
    failOffsetX: [-30, 30],
    onDeactivate: (e) => {
      'worklet';
      const toward = hideDir === 'up' ? -e.translationY : e.translationY;
      if (toward > IMMERSIVE.swipePx) scheduleOnRN(setImmersive, true);
      else if (toward < -IMMERSIVE.swipePx) scheduleOnRN(setImmersive, false);
    },
  });
}

/**
 * 화면 위·아래 끝의 끌기 띠와 손잡이.
 * 메뉴가 보일 때: 아래 띠를 아래로 밀면 숨긴다. 숨겼을 때: 위·아래 끝에서 끌어오거나 손잡이를 누르면 다시 나온다
 */
export function ImmersiveEdges() {
  const immersive = useImmersive((s) => s.immersive);
  const setImmersive = useImmersive((s) => s.setImmersive);
  const bottom = useEdgeSwipe('down');
  const top = useEdgeSwipe('up');
  return (
    <>
      {immersive && (
        <GestureDetector gesture={top}>
          <View style={[styles.edge, styles.top]} />
        </GestureDetector>
      )}
      <GestureDetector gesture={bottom}>
        <View style={[styles.edge, styles.bottom]} pointerEvents="box-none">
          <Pressable
            onPress={() => setImmersive(!immersive)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={immersive ? 'Show menus' : 'Full screen'}
            style={({ pressed }) => [styles.handle, pressed && styles.pressed]}>
            <Text style={styles.handleText}>{immersive ? '︿' : '﹀'}</Text>
          </Pressable>
        </View>
      </GestureDetector>
    </>
  );
}

const styles = StyleSheet.create({
  // 가운데 절반만: 양옆은 방 드래그와 오른쪽 아래 버튼에 양보한다
  edge: { position: 'absolute', left: '25%', right: '25%', height: IMMERSIVE.edgePx, alignItems: 'center' },
  top: { top: 0 },
  bottom: { bottom: 0, justifyContent: 'flex-end' },
  handle: {
    width: 56,
    height: 20,
    marginBottom: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleText: { fontSize: 13, lineHeight: 16, color: '#7A4A1E', fontWeight: '700' },
  pressed: { opacity: 0.6 },
});
