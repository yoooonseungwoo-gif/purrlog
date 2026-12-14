import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useSound } from '@/features/feedback/feedback';

// ───────────────────────────────────────────────
// 보상 숫자 연출 수치
// ───────────────────────────────────────────────
export const REWARD_COUNT = {
  /** 0에서 받은 숫자까지 세는 시간(ms) */
  countMs: 900,
  /** 아래에서 떠오르는 거리(px) */
  risePx: 28,
  /** 다 센 뒤 한 번 커졌다 돌아오는 배율 */
  popScale: 1.2,
} as const;
// ───────────────────────────────────────────────

const easeOut = (p: number) => 1 - (1 - p) ** 3;

type Props = { amount: number };

/** "+10 Treats": 아래에서 떠오르며 0부터 받은 숫자까지 올라간다 */
export function RewardCount({ amount }: Props) {
  const [shown, setShown] = useState(0);
  const rise = useSharedValue(0);
  const pop = useSharedValue(1);
  const playTreats = useSound('treats');

  useEffect(() => {
    playTreats();
  }, [playTreats]);

  useEffect(() => {
    const { countMs, popScale } = REWARD_COUNT;
    rise.value = withTiming(1, { duration: countMs * 0.6, easing: Easing.out(Easing.cubic) });
    pop.value = withSequence(
      withTiming(1, { duration: countMs }),
      withTiming(popScale, { duration: 120 }),
      withTiming(1, { duration: 180 }),
    );

    let frame = 0;
    const startedAt = Date.now();
    const step = () => {
      const p = Math.min(1, (Date.now() - startedAt) / countMs);
      setShown(Math.round(amount * easeOut(p)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [amount, rise, pop]);

  const style = useAnimatedStyle(() => ({
    opacity: rise.value,
    transform: [{ translateY: (1 - rise.value) * REWARD_COUNT.risePx }, { scale: pop.value }],
  }));

  return (
    <Animated.View style={style}>
      <Text style={styles.text} accessibilityLabel={`plus ${amount} Treats`}>
        +{shown} Treats
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 36, fontWeight: '800', color: '#E8964A', fontVariant: ['tabular-nums'] },
});
