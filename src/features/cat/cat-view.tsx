import { Image, type ImageSource } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  type SharedValue,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import {
  DEFAULT_FUR_COLOR,
  DEFAULT_PATTERN,
  FUR_COLORS,
  isFurColorId,
  isPatternId,
  type PatternId,
} from './appearance';
import { CAT_IMAGES, CAT_LAYERS, TAIL_PIVOT, type CatLayer, type Mood } from './cat-layers';
import type { PlaceholderLayer } from './placeholders';

// ───────────────────────────────────────────────
// 움직임 수치 — 여기 값만 바꾸면 된다
// ───────────────────────────────────────────────
export const CAT_MOTION = {
  /** 숨쉬기: 아래쪽을 기준으로 세로로 커졌다 작아짐 */
  breath: {
    /** 가장 컸을 때 세로 배율 (1.015 = 1.5% 커짐) */
    maxScaleY: 1.015,
    /** 한 번 들이쉬고 내쉬는 데 걸리는 시간(ms) */
    periodMs: 3000,
    /** 명상처럼 밖에서 숨쉬기를 움직일 때 깊게 들이쉰 배율 (배가 부푸는 느낌) */
    deepScaleX: 1.04,
    deepScaleY: 1.06,
  },
  /** 눈 깜빡임: 무작위 간격으로 감은 눈 그림으로 잠깐 교체 */
  blink: {
    minIntervalMs: 3000,
    maxIntervalMs: 6000,
    /** 눈을 감고 있는 시간(ms) */
    closedMs: 150,
  },
  /** 꼬리: 뿌리를 축으로 좌우 회전 */
  tail: {
    /** 한쪽으로 기우는 최대 각도(도). ±이 값만큼 흔들림 */
    angleDeg: 8,
    /** 왼쪽 끝 → 오른쪽 끝 → 왼쪽 끝 한 바퀴 시간(ms) */
    periodMs: 4000,
    /** 빠르게 흔들 때 (등을 쓰다듬을 때) */
    fastAngleDeg: 12,
    fastPeriodMs: 600,
  },
  /** 귀 움찔: 위로 살짝 올라갔다 내려오기를 반복 */
  earTwitch: {
    /** 올라가는 높이 (캔버스 크기의 %) */
    liftPercent: 2,
    /** 한 번 올라가거나 내려오는 시간(ms) */
    stepMs: 70,
    /** 움찔 횟수 */
    times: 2,
  },
} as const;
// ───────────────────────────────────────────────

const smooth = Easing.inOut(Easing.sin);

type LayerImage = ImageSource | number | null;

type Props = {
  furColor: string;
  pattern: string;
  /** 표정. 'sleepy'면 눈을 감고 깜빡이지 않는다 */
  mood?: Mood;
  /** 캔버스 한 변(px). 기본 240 */
  size?: number;
  /** true면 꼬리를 빠르게 흔든다 */
  tailFast?: boolean;
  /** 값이 바뀔 때마다 귀를 움찔한다 (0이면 안 함) */
  earTwitchKey?: number;
  /** 밖에서 숨쉬기를 움직일 때 (0 = 날숨 끝, 1 = 들숨 끝). 없으면 평소처럼 천천히 숨쉰다 */
  breathDrive?: SharedValue<number>;
  style?: StyleProp<ViewStyle>;
};

/** 부위별 레이어를 같은 크기 캔버스에 겹쳐서 고양이를 그린다 */
export function CatView({
  furColor,
  pattern,
  mood = 'neutral',
  size = 240,
  tailFast = false,
  earTwitchKey = 0,
  breathDrive,
  style,
}: Props) {
  const fur = FUR_COLORS[isFurColorId(furColor) ? furColor : DEFAULT_FUR_COLOR];
  const patternId = isPatternId(pattern) ? pattern : DEFAULT_PATTERN;
  const sleepy = mood === 'sleepy';

  const breath = useBreathing();
  const tail = useTailSwing(tailFast);
  const earLift = useEarTwitch(earTwitchKey);
  const blinking = useBlink(!sleepy);
  // 눈 그림은 한 번에 하나만 그린다 (졸림이거나 깜빡이는 중이면 감은 눈)
  const eyesClosed = sleepy || blinking;

  const breathStyle = useAnimatedStyle(() => {
    if (!breathDrive) return { transform: [{ scaleY: breath.value }] };
    const { deepScaleX, deepScaleY } = CAT_MOTION.breath;
    const d = breathDrive.value;
    return { transform: [{ scaleX: 1 + (deepScaleX - 1) * d }, { scaleY: 1 + (deepScaleY - 1) * d }] };
  });
  const tailStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${tail.value}deg` }] }));
  const earsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (-earLift.value * CAT_MOTION.earTwitch.liftPercent * size) / 100 }],
  }));

  return (
    <Animated.View
      style={[{ width: size, height: size }, styles.breathOrigin, breathStyle, style]}
      pointerEvents="none">
      {CAT_LAYERS.map((layer) => {
        const content = renderLayer(layer, { size, fur, patternId, mood });
        if (!content) return null;

        switch (layer.motion) {
          case 'tail':
            return (
              <Animated.View key={layer.id} style={[styles.fill, styles.tailOrigin, tailStyle]}>
                {content}
              </Animated.View>
            );
          case 'ears':
            return (
              <Animated.View key={layer.id} style={[styles.fill, earsStyle]}>
                {content}
              </Animated.View>
            );
          case 'eyesOpen':
            if (eyesClosed) return null;
            break;
          case 'eyesClosed':
            if (!eyesClosed) return null;
            break;
        }
        return (
          <View key={layer.id} style={styles.fill}>
            {content}
          </View>
        );
      })}
    </Animated.View>
  );
}

// ── 애니메이션 훅 ──

function useBreathing() {
  const v = useSharedValue(1);
  useEffect(() => {
    const { maxScaleY, periodMs } = CAT_MOTION.breath;
    v.value = withRepeat(withTiming(maxScaleY, { duration: periodMs / 2, easing: smooth }), -1, true);
    return () => cancelAnimation(v);
  }, [v]);
  return v;
}

function useTailSwing(fast: boolean) {
  const v = useSharedValue(0);
  useEffect(() => {
    const t = CAT_MOTION.tail;
    const angle = fast ? t.fastAngleDeg : t.angleDeg;
    const half = (fast ? t.fastPeriodMs : t.periodMs) / 2;
    v.value = withSequence(
      // 지금 위치에서 한쪽 끝으로 먼저 이동한 뒤 좌우 반복
      withTiming(-angle, { duration: half / 2, easing: smooth }),
      withRepeat(withTiming(angle, { duration: half, easing: smooth }), -1, true),
    );
    return () => cancelAnimation(v);
  }, [fast, v]);
  return v;
}

/** 0 = 제자리, 1 = 가장 높이 올라감 */
function useEarTwitch(key: number) {
  const v = useSharedValue(0);
  useEffect(() => {
    if (!key) return;
    const { stepMs, times } = CAT_MOTION.earTwitch;
    v.value = withRepeat(
      withSequence(withTiming(1, { duration: stepMs }), withTiming(0, { duration: stepMs })),
      times,
    );
  }, [key, v]);
  return v;
}

/** 무작위 간격으로 잠깐 true(눈 감음)가 된다. 그림을 바로 바꾸는 것이라 애니메이션은 쓰지 않는다 */
function useBlink(enabled: boolean) {
  const [blinking, setBlinking] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const { minIntervalMs, maxIntervalMs, closedMs } = CAT_MOTION.blink;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const wait = minIntervalMs + Math.random() * (maxIntervalMs - minIntervalMs);
      timer = setTimeout(() => {
        setBlinking(true);
        timer = setTimeout(() => {
          setBlinking(false);
          schedule();
        }, closedMs);
      }, wait);
    };
    schedule();
    return () => {
      clearTimeout(timer);
      setBlinking(false);
    };
  }, [enabled]);
  return enabled && blinking;
}

// ── 레이어 그리기 ──

type RenderCtx = {
  size: number;
  fur: (typeof FUR_COLORS)[keyof typeof FUR_COLORS];
  patternId: PatternId;
  mood: Mood;
};

function renderLayer(layer: CatLayer, { size, fur, patternId, mood }: RenderCtx): ReactNode {
  const tint =
    layer.paint === 'fur' ? fur.color : layer.paint === 'pattern' ? fur.patternColor : undefined;
  const variant =
    layer.variantBy === 'pattern' ? patternId : layer.variantBy === 'mood' ? mood : undefined;

  // 무늬별/표정별 레이어는 그 값에 맞는 그림을 고른다
  const entry = CAT_IMAGES[layer.id];
  const image = (
    variant ? (entry as Record<string, LayerImage>)[variant] : entry
  ) as LayerImage | undefined;

  if (image != null) {
    return (
      <Image source={image} style={styles.fill} contentFit="contain" tintColor={tint ?? null} />
    );
  }

  const p = layer.placeholder;
  const Placeholder: PlaceholderLayer | undefined =
    typeof p === 'function' ? p : variant ? p[variant] : undefined;
  return Placeholder ? <Placeholder size={size} color={tint} /> : null;
}

const styles = StyleSheet.create({
  fill: StyleSheet.absoluteFill,
  breathOrigin: { transformOrigin: '50% 100%' },
  tailOrigin: { transformOrigin: `${TAIL_PIVOT.x}% ${TAIL_PIVOT.y}%` },
});
