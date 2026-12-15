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
  type BodyTypeId,
  DEFAULT_BODY_TYPE,
  DEFAULT_FUR_COLOR,
  DEFAULT_PATTERN,
  DEFAULT_PATTERN_COLOR,
  FUR_COLORS,
  isBodyTypeId,
  isFurColorId,
  isPatternColorId,
  isPatternId,
  PATTERN_COLORS,
  type PatternId,
} from './appearance';
import {
  BODY_IMAGES,
  BODY_TAIL_OFFSET,
  CAT_IMAGES,
  CAT_LAYERS,
  PATTERN_IMAGES,
  TAIL_PIVOT,
  type CatLayer,
  type Img,
  type FaceState,
  type Mood,
} from './cat-layers';
import { usePerfOn } from '@/features/room/perf-flags';
import { TrimmedImage } from '@/features/trimmed-art';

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
  /** 밥 먹을 때 고개 끄덕임: 머리(귀·얼굴 포함)가 아래로 숙였다 올라오기를 반복 */
  nod: {
    /** 숙이는 깊이 (캔버스 크기의 %) */
    dropPercent: 5,
    /** 숙일 때 살짝 앞으로 기우는 각도(도) */
    tiltDeg: 4,
    /** 한 번 숙였다 드는 시간(ms) */
    periodMs: 520,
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


type Props = {
  furColor: string;
  pattern: string;
  /** 무늬 색 id (없거나 모르는 값이면 기본 색) */
  patternColor?: string;
  /** 몸집 (없거나 모르는 값이면 기본 몸집) */
  bodyType?: string;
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
  /** 밥 먹는 중: 고개를 숙였다 든다 */
  nodding?: boolean;
  /** true면 숨쉬기·꼬리·깜빡임 없이 멈춘 그림 (작은 아이콘용: 매 프레임 다시 그리지 않는다) */
  still?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** 부위별 레이어를 같은 크기 캔버스에 겹쳐서 고양이를 그린다 */
export function CatView({
  furColor,
  pattern,
  patternColor,
  bodyType,
  mood = 'neutral',
  size = 240,
  tailFast = false,
  earTwitchKey = 0,
  breathDrive,
  nodding = false,
  still = false,
  style,
}: Props) {
  const fur = FUR_COLORS[isFurColorId(furColor) ? furColor : DEFAULT_FUR_COLOR].color;
  const stripe = PATTERN_COLORS[isPatternColorId(patternColor) ? patternColor : DEFAULT_PATTERN_COLOR].color;
  const patternId = isPatternId(pattern) ? pattern : DEFAULT_PATTERN;
  const body = isBodyTypeId(bodyType) ? bodyType : DEFAULT_BODY_TYPE;
  // 깜빡임은 기본 얼굴일 때만 (웃는·슬픈·자는 얼굴은 그대로)
  const canBlink = mood === 'neutral' && !still;

  // 개발용: Dev 패널에서 끄면 숨쉬기·꼬리를 멈춘다 (프레임 비교용)
  const animOn = usePerfOn('catAnim') && !still;
  const breath = useBreathing(animOn);
  const tail = useTailSwing(tailFast, animOn);
  const earLift = useEarTwitch(earTwitchKey);
  const nod = useNod(nodding);
  const blinking = useBlink(canBlink);
  const face: FaceState = canBlink && blinking ? 'blink' : mood;

  const breathStyle = useAnimatedStyle(() => {
    if (!breathDrive) return { transform: [{ scaleY: breath.value }] };
    const { deepScaleX, deepScaleY } = CAT_MOTION.breath;
    const d = breathDrive.value;
    return { transform: [{ scaleX: 1 + (deepScaleX - 1) * d }, { scaleY: 1 + (deepScaleY - 1) * d }] };
  });
  const tailStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${tail.value}deg` }] }));
  const headStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: (nod.value * CAT_MOTION.nod.dropPercent * size) / 100 },
      { rotate: `${nod.value * CAT_MOTION.nod.tiltDeg}deg` },
    ],
  }));
  const earsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (-earLift.value * CAT_MOTION.earTwitch.liftPercent * size) / 100 }],
  }));

  return (
    <Animated.View
      style={[{ width: size, height: size }, styles.breathOrigin, breathStyle, style]}
      pointerEvents="none">
      {CAT_LAYERS.map((layer) => {
        const drawn = renderLayer(layer, { furColor: fur, patternColor: stripe, patternId, face, body });
        if (!drawn) return null;
        // 머리에 붙은 레이어는 고개 끄덕임을 같이 받는다
        const content = layer.onHead ? (
          <Animated.View style={[styles.fill, styles.headOrigin, headStyle]}>{drawn}</Animated.View>
        ) : (
          drawn
        );

        switch (layer.motion) {
          case 'tail':
            // 몸집에 맞는 자리로 옮긴 뒤 (뿌리 축도 같이 옮겨진다) 흔든다
            return (
              <View
                key={layer.id}
                style={[
                  styles.fill,
                  {
                    transform: [
                      { translateX: (BODY_TAIL_OFFSET[body].x * size) / 100 },
                      { translateY: (BODY_TAIL_OFFSET[body].y * size) / 100 },
                    ],
                  },
                ]}>
                <Animated.View style={[styles.fill, styles.tailOrigin, tailStyle]}>{content}</Animated.View>
              </View>
            );
          case 'ears':
            return (
              <Animated.View key={layer.id} style={[styles.fill, earsStyle]}>
                {content}
              </Animated.View>
            );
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

function useBreathing(on: boolean) {
  const v = useSharedValue(1);
  useEffect(() => {
    if (!on) return;
    const { maxScaleY, periodMs } = CAT_MOTION.breath;
    v.value = withRepeat(withTiming(maxScaleY, { duration: periodMs / 2, easing: smooth }), -1, true);
    return () => cancelAnimation(v);
  }, [on, v]);
  return v;
}

function useTailSwing(fast: boolean, on: boolean) {
  const v = useSharedValue(0);
  useEffect(() => {
    if (!on) return;
    const t = CAT_MOTION.tail;
    const angle = fast ? t.fastAngleDeg : t.angleDeg;
    const half = (fast ? t.fastPeriodMs : t.periodMs) / 2;
    v.value = withSequence(
      // 지금 위치에서 한쪽 끝으로 먼저 이동한 뒤 좌우 반복
      withTiming(-angle, { duration: half / 2, easing: smooth }),
      withRepeat(withTiming(angle, { duration: half, easing: smooth }), -1, true),
    );
    return () => cancelAnimation(v);
  }, [fast, on, v]);
  return v;
}

/** 0 = 고개 든 상태, 1 = 가장 숙인 상태 */
function useNod(active: boolean) {
  const v = useSharedValue(0);
  useEffect(() => {
    if (!active) {
      v.value = withTiming(0, { duration: 150 });
      return;
    }
    const half = CAT_MOTION.nod.periodMs / 2;
    v.value = withRepeat(
      withSequence(withTiming(1, { duration: half, easing: smooth }), withTiming(0, { duration: half, easing: smooth })),
      -1,
    );
    return () => cancelAnimation(v);
  }, [active, v]);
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
  furColor: string;
  patternColor: string;
  patternId: PatternId;
  face: FaceState;
  body: BodyTypeId;
};

function renderLayer(layer: CatLayer, { furColor, patternColor, patternId, face, body }: RenderCtx): ReactNode {
  const tint = layer.paint === 'fur' ? furColor : layer.paint === 'pattern' ? patternColor : undefined;

  // 무늬 레이어: 몸집·무늬에 맞는 그림의 그 부위. 몸·몸 선: 몸집에 맞는 그림. 얼굴별 레이어: 그 표정 그림
  let image: Img | undefined;
  if (layer.patternPart) image = PATTERN_IMAGES[body][patternId]?.[layer.patternPart];
  else if (layer.id === 'body' || layer.id === 'bodyLine') image = BODY_IMAGES[body][layer.id];
  else {
    const entry = CAT_IMAGES[layer.id as keyof typeof CAT_IMAGES];
    image = (layer.variantBy === 'face' ? (entry as Record<string, Img>)[face] : entry) as Img | undefined;
  }
  if (image == null) return null;
  // 빈 곳을 잘라 낸 그림을 원래 캔버스 자리에 놓는다 (투명한 부분까지 그리지 않아 가볍다)
  return <TrimmedImage art={image} tintColor={tint ?? null} />;
}

const styles = StyleSheet.create({
  fill: StyleSheet.absoluteFill,
  breathOrigin: { transformOrigin: '50% 100%' },
  /** 목(머리 아래 가운데)을 축으로 숙인다 */
  headOrigin: { transformOrigin: '51% 36%' },
  tailOrigin: { transformOrigin: `${TAIL_PIVOT.x}% ${TAIL_PIVOT.y}%` },
});
