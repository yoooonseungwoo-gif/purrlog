import { Image, type ImageSource } from 'expo-image';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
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
  style?: StyleProp<ViewStyle>;
};

/** 부위별 레이어를 같은 크기 캔버스에 겹쳐서 고양이를 그린다 */
export function CatView({ furColor, pattern, mood = 'neutral', size = 240, style }: Props) {
  const fur = FUR_COLORS[isFurColorId(furColor) ? furColor : DEFAULT_FUR_COLOR];
  const patternId = isPatternId(pattern) ? pattern : DEFAULT_PATTERN;
  const sleepy = mood === 'sleepy';

  const breath = useBreathing();
  const tail = useTailSwing();
  const blink = useBlink(!sleepy);

  const breathStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: breath.value }] }));
  const tailStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${tail.value}deg` }] }));
  const eyesOpenStyle = useAnimatedStyle(() => ({ opacity: 1 - blink.value }));
  const eyesClosedStyle = useAnimatedStyle(() => ({ opacity: blink.value }));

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
          case 'eyesOpen':
            if (sleepy) return null;
            return (
              <Animated.View key={layer.id} style={[styles.fill, eyesOpenStyle]}>
                {content}
              </Animated.View>
            );
          case 'eyesClosed':
            return (
              <Animated.View key={layer.id} style={[styles.fill, !sleepy && eyesClosedStyle]}>
                {content}
              </Animated.View>
            );
          default:
            return (
              <View key={layer.id} style={styles.fill}>
                {content}
              </View>
            );
        }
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

function useTailSwing() {
  const v = useSharedValue(0);
  useEffect(() => {
    const { angleDeg, periodMs } = CAT_MOTION.tail;
    const half = periodMs / 2;
    v.value = withSequence(
      // 가운데에서 한쪽 끝으로 먼저 이동한 뒤 좌우 반복
      withTiming(-angleDeg, { duration: half / 2, easing: smooth }),
      withRepeat(withTiming(angleDeg, { duration: half, easing: smooth }), -1, true),
    );
    return () => cancelAnimation(v);
  }, [v]);
  return v;
}

/** 0 = 뜬 눈, 1 = 감은 눈 */
function useBlink(enabled: boolean) {
  const v = useSharedValue(0);
  useEffect(() => {
    if (!enabled) {
      cancelAnimation(v);
      v.value = 0;
      return;
    }
    const { minIntervalMs, maxIntervalMs, closedMs } = CAT_MOTION.blink;
    // 그림을 바로 바꾸는 것이라 애니메이션 없이 켰다 끈다
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const wait = minIntervalMs + Math.random() * (maxIntervalMs - minIntervalMs);
      timer = setTimeout(() => {
        v.value = 1;
        timer = setTimeout(() => {
          v.value = 0;
          schedule();
        }, closedMs);
      }, wait);
    };
    schedule();
    return () => {
      clearTimeout(timer);
      v.value = 0;
    };
  }, [enabled, v]);
  return v;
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
