import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

// 쪽지가 눈에 띄도록 가끔 살랑이는 정도
const NOTE_WIGGLE = { deg: 6, stepMs: 120, everyMs: 3500 };

type Props = { width: number; onOpen: () => void };

/** Room 바닥에 놓인 오늘의 쪽지 (접힌 종이) */
export function DailyNote({ width, onOpen }: Props) {
  const tilt = useSharedValue(0);
  useEffect(() => {
    const { deg, stepMs, everyMs } = NOTE_WIGGLE;
    tilt.set(
      withRepeat(
        withDelay(
          everyMs,
          withSequence(
            withTiming(deg, { duration: stepMs }),
            withTiming(-deg, { duration: stepMs * 2 }),
            withTiming(0, { duration: stepMs }),
          ),
        ),
        -1,
      ),
    );
  }, [tilt]);
  const wiggle = useAnimatedStyle(() => ({ transform: [{ rotate: `${-8 + tilt.value}deg` }] }));

  const h = width * 0.75;
  return (
    <Animated.View entering={ZoomIn.duration(250)} exiting={FadeOut.duration(200)}>
      <Pressable
        onPress={onOpen}
        hitSlop={14}
        accessibilityRole="button"
        accessibilityLabel="Today's note"
        accessibilityHint="Opens a cat fact for today">
        <Animated.View style={[styles.paper, { width, height: h }, wiggle]}>
          <View style={[styles.fold, { width: width * 0.28, height: width * 0.28 }]} />
          <View style={[styles.line, { width: width * 0.6, top: h * 0.3 }]} />
          <View style={[styles.line, { width: width * 0.5, top: h * 0.5 }]} />
          <View style={[styles.line, { width: width * 0.35, top: h * 0.7 }]} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: '#FFFDF6',
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: '#C9A27A',
    overflow: 'hidden',
  },
  fold: {
    position: 'absolute',
    right: -1,
    top: -1,
    backgroundColor: '#F1DFC6',
    borderBottomLeftRadius: 3,
    borderLeftWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: '#C9A27A',
  },
  line: { position: 'absolute', left: '15%', height: 2, borderRadius: 1, backgroundColor: '#E0C7A6' },
});
