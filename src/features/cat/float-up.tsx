import { useEffect } from 'react';
import { StyleSheet, type TextStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

type Props = {
  x: number;
  y: number;
  text: string;
  /** 위로 올라가는 거리(px) */
  rise: number;
  durationMs: number;
  style?: TextStyle;
};

/** (x, y)에서 위로 떠오르며 사라지는 글자 (하트, "+2 Treats" 등) */
export function FloatUp({ x, y, text, rise, durationMs, style }: Props) {
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withTiming(1, { duration: durationMs, easing: Easing.out(Easing.quad) });
  }, [p, durationMs]);

  const animated = useAnimatedStyle(() => ({
    opacity: p.value < 0.6 ? 1 : 1 - (p.value - 0.6) / 0.4,
    transform: [
      { translateX: -50 },
      { translateY: -p.value * rise },
      { scale: 0.7 + Math.min(p.value * 3, 1) * 0.5 },
    ],
  }));

  return (
    <Animated.Text style={[styles.base, { left: x, top: y }, style, animated]}>{text}</Animated.Text>
  );
}

const styles = StyleSheet.create({
  base: { position: 'absolute', width: 100, textAlign: 'center' },
});
