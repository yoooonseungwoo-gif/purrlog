import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeOut,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ECONOMY } from '@/config/economy';
import type { Mood } from '@/features/cat/cat-layers';
import { FloatUp } from '@/features/cat/float-up';
import { PettableCat } from '@/features/cat/pettable-cat';
import { FoodBowl } from '@/features/food/food-bowl';
import { FEED_TIMING, type Feeding } from '@/features/food/use-feeding';
import { furnitureById, type Furniture, type FurnitureId } from '@/features/furniture/catalog';
import { FurniturePreview } from '@/features/furniture/furniture-preview';
import type { Bubble } from '@/features/talk/use-cat-talk';

import {
  BOWL_SPOT,
  CAT_PERCH_SIZE,
  CAT_SPOT,
  EAT_SPOT,
  fitsSlot,
  itemBox,
  perchPoint,
  ROOM_ASPECT,
  ROOM_IMAGES,
  ROOM_SLOTS,
  SLOT_DRAW_ORDER,
  type Box,
  type SlotId,
} from './room-layout';
import { CAT_PERCH } from './use-cat-perch';

/** 고양이 그림 안에서 발이 닿는 높이 (그림 위쪽 0 ~ 아래쪽 1) */
const CAT_FEET_Y = 0.92;
/** 타워로 옮겨 앉을 때 뛰어오르는 높이 (방 너비 대비). 걸어갈 때는 이것의 BOB_WALK배 */
const HOP = 0.06;
const BOB_WALK = 0.25;
/** 먹을 때 고개를 숙이는 듯 아래로 움직이는 거리(px)와 한 번 걸리는 시간(ms) */
const EAT_BOB_PX = 4;
const EAT_BOB_MS = 220;
/** 말풍선 아래쪽이 고양이 그림 아래에서 이만큼(그림 크기 대비) 위에 온다 (귀 바로 위) */
const BUBBLE_ABOVE = 0.9;

type Placed = Partial<Record<SlotId, FurnitureId>>;

type Props = {
  width: number;
  placed: Placed;
  cat: { furColor: string; pattern: string };
  mood: Mood;
  /** 고양이가 앉아 있는 타워 슬롯 (바닥이면 null) */
  perch: SlotId | null;
  /** 밥 주기 연출 중이면 그 단계 */
  feeding: Feeding | null;
  /** 고양이 말풍선 */
  bubble: Bubble | null;
  onCatTap: () => void;
  decorating: boolean;
  /** 가게에서 고른 가구: 맞는 슬롯을 강조하고, 누르면 바로 놓는다 */
  pending: Furniture | null;
  selectedSlot: SlotId | null;
  onSlotPress: (slot: SlotId) => void;
  onRemove: (slot: SlotId) => void;
};

const boxStyle = (b: Box, W: number, H: number) => ({
  position: 'absolute' as const,
  left: b.x * W,
  top: b.y * H,
  width: b.w * W,
  height: b.h * H,
});

/** 방: 배경 → 벽·창가 가구 → 러그 → 바닥 가구 → 밥그릇 → 고양이 (→ 꾸미기 표시) */
export function RoomView({
  width: W,
  placed,
  cat,
  mood,
  perch,
  feeding,
  bubble,
  onCatTap,
  decorating,
  pending,
  selectedSlot,
  onSlotPress,
  onRemove,
}: Props) {
  const H = W * ROOM_ASPECT;

  const items = SLOT_DRAW_ORDER.flatMap((slotId) => {
    const item = furnitureById(placed[slotId] ?? '');
    return item ? [{ slotId, item }] : [];
  });

  const bowlW = BOWL_SPOT.w * W;
  const bowlH = bowlW * 0.45;
  const effect = feeding ? ECONOMY.food[feeding.kind] : null;
  const floatText = effect
    ? effect.affection > 0
      ? `+${effect.affection} ♥`
      : `+${effect.fullness} Fullness`
    : '';

  return (
    <View style={{ width: W, height: H }}>
      <RoomBackground W={W} H={H} />

      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {items.map(({ slotId, item }) => (
          <FurniturePreview
            key={slotId}
            item={item}
            style={[boxStyle(itemBox(ROOM_SLOTS[slotId], item), W, H), item.flat && styles.flat]}
          />
        ))}
        <View
          style={{
            position: 'absolute',
            left: BOWL_SPOT.x * W - bowlW / 2,
            top: BOWL_SPOT.y * H - bowlH,
          }}>
          <FoodBowl width={bowlW} kind={feeding?.kind ?? null} phase={feeding?.phase ?? null} />
        </View>
      </View>

      <RoomCat
        W={W}
        H={H}
        cat={cat}
        mood={mood}
        perch={feeding ? null : perch}
        placed={placed}
        target={feeding && (feeding.phase === 'walk' || feeding.phase === 'eat') ? EAT_SPOT : null}
        eating={feeding?.phase === 'eat'}
        bubble={bubble}
        onTap={onCatTap}
      />

      {feeding?.phase === 'eat' && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <FloatUp
            key={feeding.id}
            x={EAT_SPOT.x * W}
            y={EAT_SPOT.y * H - CAT_SPOT.size * W}
            text={floatText}
            rise={50}
            durationMs={FEED_TIMING.eat}
            style={styles.floatText}
          />
        </View>
      )}

      {decorating && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {SLOT_DRAW_ORDER.map((slotId) => {
            const slot = ROOM_SLOTS[slotId];
            const occupied = !!placed[slotId];
            const fitsPending = pending ? fitsSlot(pending, slot) : false;
            if (pending && !fitsPending) return null;
            const selected = selectedSlot === slotId;
            return (
              <View key={slotId} style={boxStyle(slot, W, H)} pointerEvents="box-none">
                <Pressable
                  onPress={() => onSlotPress(slotId)}
                  accessibilityRole="button"
                  accessibilityLabel={occupied ? `${slot.label}: ${placed[slotId]}` : `Add to ${slot.label}`}
                  style={[
                    StyleSheet.absoluteFill,
                    styles.slot,
                    occupied ? styles.slotOccupied : styles.slotEmpty,
                    (fitsPending || selected) && styles.slotActive,
                  ]}>
                  {(!occupied || fitsPending) && (
                    <View style={styles.plus}>
                      <Text style={styles.plusText}>+</Text>
                    </View>
                  )}
                </Pressable>
                {selected && occupied && !pending && (
                  <Pressable
                    onPress={() => onRemove(slotId)}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
                    <Text style={styles.removeText}>Remove</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

function RoomBackground({ W, H }: { W: number; H: number }) {
  if (ROOM_IMAGES.background != null) {
    return <Image source={ROOM_IMAGES.background} style={StyleSheet.absoluteFill} contentFit="fill" />;
  }
  // 임시 배경: 벽, 바닥, 창문
  return (
    <View style={[StyleSheet.absoluteFill, styles.room]}>
      <View style={[styles.wall, { height: H * 0.62 }]} />
      <View style={[styles.floor, { top: H * 0.62 }]} />
      <View style={[styles.window, { left: W * 0.6, top: H * 0.06, width: W * 0.3, height: H * 0.3 }]}>
        <View style={styles.windowBarV} />
        <View style={styles.windowBarH} />
      </View>
      <View style={[styles.sill, { left: W * 0.57, top: H * 0.36, width: W * 0.36, height: H * 0.025 }]} />
    </View>
  );
}

type RoomCatProps = {
  W: number;
  H: number;
  cat: { furColor: string; pattern: string };
  mood: Mood;
  perch: SlotId | null;
  placed: Placed;
  /** 정해진 자리로 보낼 때 (밥 먹으러 갈 때). 없으면 타워 또는 평소 자리 */
  target: { x: number; y: number } | null;
  eating: boolean;
  bubble: Bubble | null;
  onTap: () => void;
};

function RoomCat({ W, H, cat, mood, perch, placed, target, eating, bubble, onTap }: RoomCatProps) {
  const tower = perch ? furnitureById(placed[perch] ?? '') : undefined;
  const towerSpot = perch && tower ? perchPoint(ROOM_SLOTS[perch], tower) : null;
  const spot = target ?? towerSpot ?? CAT_SPOT;
  const scale = !target && towerSpot ? CAT_PERCH_SIZE / CAT_SPOT.size : 1;

  const fx = useSharedValue(spot.x);
  const fy = useSharedValue(spot.y);
  const s = useSharedValue(scale);
  const hop = useSharedValue(0);
  const bob = useSharedValue(0);

  useEffect(() => {
    const d = CAT_PERCH.moveMs;
    const ease = Easing.inOut(Easing.cubic);
    const height = s.value !== scale ? 1 : BOB_WALK;
    fx.value = withTiming(spot.x, { duration: d, easing: ease });
    fy.value = withTiming(spot.y, { duration: d, easing: ease });
    s.value = withTiming(scale, { duration: d, easing: ease });
    hop.value = withSequence(
      withTiming(height, { duration: d / 2, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: d / 2, easing: Easing.in(Easing.quad) }),
    );
  }, [spot.x, spot.y, scale, fx, fy, s, hop]);

  useEffect(() => {
    if (!eating) return;
    bob.value = withRepeat(
      withSequence(withTiming(1, { duration: EAT_BOB_MS }), withTiming(0, { duration: EAT_BOB_MS })),
      -1,
    );
    return () => {
      cancelAnimation(bob);
      bob.value = withTiming(0, { duration: 120 });
    };
  }, [eating, bob]);

  const size = CAT_SPOT.size * W;
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: fx.value * W - size / 2 },
      { translateY: fy.value * H - size * CAT_FEET_Y - hop.value * HOP * W + bob.value * EAT_BOB_PX },
      { scale: s.value },
    ],
  }));

  return (
    <Animated.View
      style={[styles.cat, { width: size, height: size, transformOrigin: `50% ${CAT_FEET_Y * 100}%` }, style]}>
      <PettableCat furColor={cat.furColor} pattern={cat.pattern} mood={mood} size={size} onTap={onTap} />
      {bubble && (
        <View style={[styles.bubbleSpot, { bottom: size * BUBBLE_ABOVE }]} pointerEvents="none">
          <Animated.View
            key={bubble.id}
            entering={ZoomIn.duration(180)}
            exiting={FadeOut.duration(200)}
            style={styles.bubble}
            accessibilityLiveRegion="polite">
            <Text style={styles.bubbleText}>{bubble.text}</Text>
            <View style={styles.bubbleTail} />
          </Animated.View>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  room: { borderRadius: 16, overflow: 'hidden', backgroundColor: '#F6E9D7' },
  wall: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: '#F6E9D7' },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#D9B48A' },
  window: {
    position: 'absolute',
    backgroundColor: '#CFE8F5',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  windowBarV: { position: 'absolute', width: 4, top: 0, bottom: 0, backgroundColor: '#FFFFFF' },
  windowBarH: { position: 'absolute', height: 4, left: 0, right: 0, backgroundColor: '#FFFFFF' },
  sill: { position: 'absolute', backgroundColor: '#FFFFFF', borderRadius: 3 },
  flat: { borderRadius: 999 },
  cat: { position: 'absolute', left: 0, top: 0 },
  bubbleSpot: { position: 'absolute', left: -80, right: -80, alignItems: 'center' },
  bubble: {
    maxWidth: 200,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#3B2A22',
  },
  bubbleText: { fontSize: 14, fontWeight: '600', color: '#3B2A22', textAlign: 'center' },
  bubbleTail: {
    position: 'absolute',
    bottom: -6,
    alignSelf: 'center',
    width: 10,
    height: 10,
    backgroundColor: '#fff',
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: '#3B2A22',
    transform: [{ rotate: '45deg' }],
  },
  floatText: { fontSize: 16, fontWeight: '800', color: '#C0392B' },
  slot: { borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  slotEmpty: {
    borderStyle: 'dashed',
    borderColor: 'rgba(60,40,30,0.45)',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  slotOccupied: { borderColor: 'rgba(60,40,30,0.25)' },
  slotActive: { borderColor: '#E8964A', borderStyle: 'solid', backgroundColor: 'rgba(232,150,74,0.18)' },
  plus: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E8964A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusText: { color: '#fff', fontSize: 22, fontWeight: '800', lineHeight: 24 },
  remove: {
    position: 'absolute',
    top: -14,
    alignSelf: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#C0392B',
  },
  removeText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
