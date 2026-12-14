import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import type { FoodKind } from './fullness';
import { FEED_TIMING, type FeedPhase } from './use-feeding';

const FOOD_COLOR: Record<FoodKind, string> = { meal: '#8B5A2B', snack: '#E86A8A' };
/** 떨어지는 알갱이 수와 출발 높이 (그릇 너비 대비) */
const PIECES = 6;
const DROP_FROM = 2.2;

type Props = {
  /** 그릇 너비(px). 높이는 너비의 0.45 */
  width: number;
  kind: FoodKind | null;
  phase: FeedPhase | null;
};

/** 밥그릇 (임시 그림). 사료가 떨어지고, 먹는 동안 줄어든다 */
export function FoodBowl({ width, kind, phase }: Props) {
  const h = width * 0.45;
  const hasFood = kind !== null && phase !== 'back';
  return (
    <View style={{ width, height: h }}>
      {hasFood && phase !== 'drop' && <FoodMound width={width} kind={kind} eating={phase === 'eat'} />}
      {kind && phase === 'drop' && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {Array.from({ length: PIECES }, (_, i) => (
            <Piece key={i} index={i} width={width} color={FOOD_COLOR[kind]} />
          ))}
        </View>
      )}
      <View style={[styles.bowl, { height: h * 0.7, borderBottomLeftRadius: h, borderBottomRightRadius: h }]} />
      <View style={[styles.rim, { height: h * 0.14 }]} />
    </View>
  );
}

function FoodMound({ width, kind, eating }: { width: number; kind: FoodKind; eating: boolean }) {
  const left = useSharedValue(1);
  useEffect(() => {
    if (eating) left.value = withTiming(0.25, { duration: FEED_TIMING.eat, easing: Easing.linear });
  }, [eating, left]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: left.value }] }));
  return (
    <Animated.View
      style={[
        styles.mound,
        { width: width * 0.7, height: width * 0.22, backgroundColor: FOOD_COLOR[kind], transformOrigin: 'bottom' },
        style,
      ]}
    />
  );
}

function Piece({ index, width, color }: { index: number; width: number; color: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    const each = FEED_TIMING.drop * 0.55;
    p.value = withDelay(
      ((FEED_TIMING.drop - each) * index) / PIECES,
      withTiming(1, { duration: each, easing: Easing.in(Easing.quad) }),
    );
  }, [p, index]);
  const size = width * 0.11;
  const x = width * (0.25 + ((index * 37) % 50) / 100);
  const style = useAnimatedStyle(() => ({
    opacity: p.value < 1 ? 1 : 0,
    transform: [{ translateY: (1 - p.value) * -DROP_FROM * width }],
  }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: x - size / 2, top: width * 0.08, width: size, height: size, borderRadius: size / 2, backgroundColor: color },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  bowl: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#5B8DB8', borderWidth: 2, borderColor: '#3B2A22' },
  rim: { position: 'absolute', left: -2, right: -2, top: '30%', borderRadius: 99, backgroundColor: '#7FB0D9', borderWidth: 2, borderColor: '#3B2A22' },
  mound: { position: 'absolute', alignSelf: 'center', top: '8%', borderTopLeftRadius: 99, borderTopRightRadius: 99 },
});
