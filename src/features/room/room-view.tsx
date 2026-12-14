import { Image } from 'expo-image';
import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  FadeOut,
  type SharedValue,
  ZoomIn,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ECONOMY } from '@/config/economy';
import type { Mood } from '@/features/cat/cat-layers';
import { DailyNote } from '@/features/facts/daily-note';
import type { Behavior } from '@/features/facts/fact-config';
import { FloatUp } from '@/features/cat/float-up';
import { PettableCat } from '@/features/cat/pettable-cat';
import { FoodBowl } from '@/features/food/food-bowl';
import { FEED_TIMING, type Feeding } from '@/features/food/use-feeding';
import { furnitureById, type Furniture, type FurnitureId } from '@/features/furniture/catalog';
import { FurniturePreview } from '@/features/furniture/furniture-preview';
import type { Bubble } from '@/features/talk/use-cat-talk';

import { CAT_WANDER, depthAt, type Gait, pickNext, type Point, restMs } from './cat-wander';
import {
  ROOM_CAMERA,
  type RoomCamera,
  useInnerParallaxStyle,
  useLayerStyle,
  useRoomCamera,
} from './room-camera';
import {
  BOWL_SPOT,
  CAT_HOME,
  CAT_PERCH_SIZE,
  CAT_SPOT,
  EAT_SPOT,
  FLOOR_TOP,
  FOREGROUND_PROPS,
  fitsSlot,
  HOME_ROOM,
  isWallSlot,
  itemBox,
  NOTE_SPOT,
  perchPoint,
  ROOM_ASPECT,
  ROOM_COUNT,
  ROOM_SLOTS,
  roomIndex,
  ROOMS,
  SKY_IMAGE,
  SLOT_DRAW_ORDER,
  slotBox,
  type Box,
  type SlotId,
} from './room-layout';
import { CAT_PERCH } from './use-cat-perch';

/** 고양이 그림 안에서 발이 닿는 높이 (그림 위쪽 0 ~ 아래쪽 1) */
const CAT_FEET_Y = 0.92;
/** 타워로 옮겨 앉을 때 뛰어오르는 높이 (방 너비 대비). 걸어갈 때는 이것의 BOB_WALK배 */
const HOP = 0.06;
const BOB_WALK = 0.25;
/** 말풍선 아래쪽이 고양이 그림 아래에서 이만큼(그림 크기 대비) 위에 온다 (귀 바로 위) */
const BUBBLE_ABOVE = 0.9;
/** 고양이가 아주 가까이 와서 머리가 화면 위쪽에 닿아도 말풍선은 화면 안에 보이게 하는 최소 높이(px) */
const BUBBLE_MIN_TOP = 56;
/** 고양이가 화면 밖으로 이만큼(px) 넘어가면 '고양이 찾기' 버튼을 보여 준다 */
const OFFSCREEN_MARGIN = 10;

type Placed = Partial<Record<SlotId, FurnitureId>>;

type Props = {
  /** 방이 보이는 창 크기(px). 방은 이 창의 높이를 채우고, 옆은 잘려서 드래그로 본다 */
  viewWidth: number;
  viewHeight: number;
  /** 위쪽에 겹쳐 띄운 버튼들의 높이(px). 방 이름 버튼과 말풍선이 그 아래에 온다 */
  insetTop?: number;
  placed: Placed;
  cat: { name?: string; furColor: string; pattern: string };
  mood: Mood;
  /** 고양이가 앉아 있는 타워 슬롯 (바닥이면 null) */
  perch: SlotId | null;
  /** 밥 주기 연출 중이면 그 단계 */
  feeding: Feeding | null;
  /** 고양이 말풍선 */
  bubble: Bubble | null;
  onCatTap: () => void;
  /** 고양이가 뛰거나 골골거리는 등 행동을 할 때 */
  onCatBehavior?: (b: Behavior) => void;
  /** 오늘의 쪽지 (이미 열었으면 null) */
  onNoteOpen: (() => void) | null;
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

type Side = 'left' | 'right' | null;

/**
 * 옆으로 이어진 긴 방. 화면에는 방 한 칸만큼 보이고, 드래그로 옆방을 보고 두 손가락으로 확대한다.
 * 층(뒤 → 앞): 하늘(창문 너머) → 벽·벽 가구 → 바닥·바닥 가구·밥그릇·고양이 → 앞쪽 소품.
 * 층마다 움직이는 빠르기가 달라 깊이감이 난다 (ROOM_CAMERA.parallax)
 */
export function RoomView({
  viewWidth: VW,
  viewHeight: VH,
  insetTop = 0,
  placed,
  cat,
  mood,
  perch,
  feeding,
  bubble,
  onCatTap,
  onCatBehavior,
  onNoteOpen,
  decorating,
  pending,
  selectedSlot,
  onSlotPress,
  onRemove,
}: Props) {
  // 방 한 칸 크기: 창 높이를 꽉 채운다 (창이 넓은 화면이면 너비를 채우고 위아래가 잘린다)
  const W = Math.max(VW, VH / ROOM_ASPECT);
  const H = W * ROOM_ASPECT;
  const worldW = ROOM_COUNT * W;
  const { camera, gesture, glideTo } = useRoomCamera(W, H, VW, VH);
  const { parallax } = ROOM_CAMERA;
  const skyStyle = useLayerStyle(camera, parallax.sky);
  const wallStyle = useLayerStyle(camera, parallax.wall);
  const floorStyle = useLayerStyle(camera, 1);
  const frontStyle = useLayerStyle(camera, parallax.front);

  /** 고양이 발 위치 (긴 방 좌표). 카메라가 고양이를 찾을 때도 쓴다 */
  const catX = useSharedValue(CAT_HOME.x);
  const catY = useSharedValue(CAT_HOME.y);

  // 지금 보고 있는 방, 고양이가 화면 밖에 있으면 어느 쪽인지 (화면 위 버튼용)
  const [room, setRoom] = useState(HOME_ROOM);
  const [catSide, setCatSide] = useState<Side>(null);
  useAnimatedReaction(
    () => Math.min(ROOM_COUNT - 1, Math.max(0, Math.floor(camera.cx.get() / W))),
    (now, before) => {
      if (now !== before) scheduleOnRN(setRoom, now);
    },
  );
  useAnimatedReaction(
    () => {
      const k = camera.z.get();
      const sx = (catX.get() * W - camera.cx.get()) * k + VW / 2;
      const sy = (catY.get() * H - camera.cy.get()) * k + VH / 2;
      const out = sx < -OFFSCREEN_MARGIN || sx > VW + OFFSCREEN_MARGIN || sy < 0 || sy > VH + W * 0.4;
      return (out ? (sx < VW / 2 ? 'left' : 'right') : null) as Side;
    },
    (now, before) => {
      if (now !== before) scheduleOnRN(setCatSide, now);
    },
  );

  // 밥을 주면 밥그릇이 있는 거실로 카메라가 간다
  const feedingId = feeding?.id;
  useEffect(() => {
    if (feedingId !== undefined) glideTo((HOME_ROOM + 0.5) * W);
    // glideTo는 카메라 값만 쓴다. 밥 주기 하나에 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedingId, W]);

  // 가게에서 가구를 들고 왔는데 지금 방에 놓을 자리가 없으면, 놓을 수 있는 방으로 간다
  const pendingId = pending?.id;
  useEffect(() => {
    if (!pending) return;
    const fitting = SLOT_DRAW_ORDER.filter((id) => fitsSlot(pending, ROOM_SLOTS[id]));
    if (fitting.length === 0) return;
    if (fitting.some((id) => roomIndex(ROOM_SLOTS[id].room) === room)) return;
    const target = fitting.find((id) => !placed[id]) ?? fitting[0];
    glideTo((roomIndex(ROOM_SLOTS[target].room) + 0.5) * W);
    // 가구를 고를 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingId]);

  const items = SLOT_DRAW_ORDER.flatMap((slotId) => {
    const item = furnitureById(placed[slotId] ?? '');
    return item ? [{ slotId, item, wall: isWallSlot(ROOM_SLOTS[slotId]) }] : [];
  });

  const bowlW = BOWL_SPOT.w * W;
  const bowlH = bowlW * 0.45;
  const effect = feeding ? ECONOMY.food[feeding.kind] : null;
  const floatText = effect
    ? effect.affection > 0
      ? `+${effect.affection} ♥`
      : `+${effect.fullness} Fullness`
    : '';

  const slotOverlays = (wall: boolean) =>
    decorating && (
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {SLOT_DRAW_ORDER.filter((id) => isWallSlot(ROOM_SLOTS[id]) === wall).map((slotId) => {
          const slot = ROOM_SLOTS[slotId];
          const occupied = !!placed[slotId];
          const fitsPending = pending ? fitsSlot(pending, slot) : false;
          if (pending && !fitsPending) return null;
          const selected = selectedSlot === slotId;
          return (
            <View key={slotId} style={boxStyle(slotBox(slot), W, H)} pointerEvents="box-none">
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
    );

  const layer = { width: worldW, height: H };
  const catName = cat.name || 'Cat';

  return (
    <View style={[styles.roomClip, { width: VW, height: VH }]}>
      <GestureDetector gesture={gesture}>
        <View style={StyleSheet.absoluteFill}>
          {/* 하늘: 벽 그림이 있을 때 (창문이 투명) 벽 뒤로 보인다 */}
          {ROOMS.some((r) => r.images.wall) && (
            <Animated.View style={[styles.layer, layer, skyStyle]} pointerEvents="none">
              <Sky W={W} H={H} />
            </Animated.View>
          )}

          {/* 벽 */}
          <Animated.View style={[styles.layer, layer, wallStyle]} pointerEvents="box-none">
            <Walls W={W} H={H} camera={camera} />
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              {items
                .filter((i) => i.wall)
                .map(({ slotId, item }) => (
                  <FurniturePreview
                    key={slotId}
                    item={item}
                    style={boxStyle(itemBox(ROOM_SLOTS[slotId], item), W, H)}
                  />
                ))}
            </View>
            {slotOverlays(true)}
          </Animated.View>

          {/* 바닥: 가구, 쪽지, 밥그릇, 고양이 */}
          <Animated.View style={[styles.layer, layer, floorStyle]} pointerEvents="box-none">
            <Floors W={W} H={H} />
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              {items
                .filter((i) => !i.wall)
                .map(({ slotId, item }) => (
                  <FurniturePreview
                    key={slotId}
                    item={item}
                    style={[boxStyle(itemBox(ROOM_SLOTS[slotId], item), W, H), item.flat && styles.flat]}
                  />
                ))}
            </View>

            {onNoteOpen && !decorating && (
              <View
                style={{
                  position: 'absolute',
                  left: NOTE_SPOT.x * W - (NOTE_SPOT.w * W) / 2,
                  top: NOTE_SPOT.y * H - NOTE_SPOT.w * W * 0.75,
                }}>
                <DailyNote width={NOTE_SPOT.w * W} onOpen={onNoteOpen} />
              </View>
            )}

            <RoomCat
              W={W}
              H={H}
              camera={camera}
              insetTop={insetTop}
              fx={catX}
              fy={catY}
              cat={cat}
              mood={mood}
              perch={feeding ? null : perch}
              placed={placed}
              target={feeding && (feeding.phase === 'walk' || feeding.phase === 'eat') ? EAT_SPOT : null}
              eating={feeding?.phase === 'eat'}
              bowl={
                <View
                  style={{ position: 'absolute', left: BOWL_SPOT.x * W - bowlW / 2, top: BOWL_SPOT.y * H - bowlH }}
                  pointerEvents="none">
                  <FoodBowl width={bowlW} kind={feeding?.kind ?? null} phase={feeding?.phase ?? null} />
                </View>
              }
              free={!feeding && !perch && mood !== 'sleepy'}
              bubble={bubble}
              onTap={onCatTap}
              onBehavior={onCatBehavior}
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

            {slotOverlays(false)}
          </Animated.View>

          {/* 앞쪽 소품: 가장 빨리 움직인다 */}
          {!decorating && (
            <Animated.View style={[styles.layer, layer, frontStyle]} pointerEvents="none">
              {FOREGROUND_PROPS.map((p, i) => (
                <View
                  key={i}
                  style={{
                    position: 'absolute',
                    left: (p.x - p.w / 2) * W,
                    top: p.bottom * H - p.w * W * 1.5,
                    width: p.w * W,
                    height: p.w * W * 1.5,
                  }}>
                  {p.image ? (
                    <Image source={p.image} style={StyleSheet.absoluteFill} contentFit="contain" />
                  ) : (
                    <PlantPlaceholder />
                  )}
                </View>
              ))}
            </Animated.View>
          )}
        </View>
      </GestureDetector>

      {/* 화면 위 버튼: 방 이름 (누르면 그 방으로) */}
      <View style={[styles.roomTabs, { top: insetTop + 8 }]} pointerEvents="box-none">
        {ROOMS.map((r, i) => (
          <Pressable
            key={r.id}
            onPress={() => glideTo((i + 0.5) * W)}
            accessibilityRole="button"
            accessibilityLabel={`Go to ${r.label}`}
            accessibilityState={{ selected: room === i }}
            hitSlop={6}
            style={[styles.roomTab, room === i && styles.roomTabOn]}>
            <Text style={[styles.roomTabText, room === i && styles.roomTabTextOn]}>{r.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* 고양이가 화면 밖에 있으면: 그쪽 가장자리에 고양이 찾기 */}
      {catSide && (
        <Pressable
          onPress={() => glideTo(catX.get() * W)}
          accessibilityRole="button"
          accessibilityLabel={`Find ${catName}`}
          style={({ pressed }) => [
            styles.findCat,
            catSide === 'left' ? styles.findCatLeft : styles.findCatRight,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.findCatText}>{catSide === 'left' ? `‹ ${catName}` : `${catName} ›`}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** 벽 (방마다). 그림이 없으면 임시 벽·창문·문틀 */
function Walls({ W, H, camera }: { W: number; H: number; camera: RoomCamera }) {
  return (
    <>
      {ROOMS.map((r, i) =>
        r.images.wall ? (
          <Image
            key={r.id}
            source={r.images.wall}
            style={{ position: 'absolute', left: i * W, top: 0, width: W, height: H }}
            contentFit="fill"
          />
        ) : (
          <View
            key={r.id}
            style={[styles.wall, { left: i * W, width: W, height: H * FLOOR_TOP, backgroundColor: r.wallColor }]}>
            <View style={styles.baseboard} />
            {r.window && (
              <SkyWindow
                W={W}
                H={H}
                camera={camera}
                left={(i + r.window.x) * W}
                top={r.window.y * H}
                width={r.window.w * W}
                height={r.window.h * H}
                roomLeft={i * W}
              />
            )}
          </View>
        ),
      )}
      {/* 방 사이 문틀 */}
      {ROOMS.slice(1).map((r, i) => (
        <View
          key={r.id}
          style={[styles.doorFrame, { left: (i + 1) * W - W * 0.03, width: W * 0.06, height: H * FLOOR_TOP }]}
        />
      ))}
    </>
  );
}

/** 임시 창문: 안쪽 하늘이 벽보다 천천히 움직여 멀리 있는 것처럼 보인다 */
function SkyWindow({
  W,
  H,
  camera,
  left,
  top,
  width,
  height,
  roomLeft,
}: {
  W: number;
  H: number;
  camera: RoomCamera;
  left: number;
  top: number;
  width: number;
  height: number;
  /** 창문이 들어 있는 벽 View의 왼쪽 (긴 방 px) */
  roomLeft: number;
}) {
  const skyShift = useInnerParallaxStyle(camera, ROOM_CAMERA.parallax.wall, ROOM_CAMERA.parallax.sky);
  const x = left - roomLeft;
  return (
    <>
      <View style={[styles.window, { left: x, top, width, height }]}>
        {/* 하늘은 긴 방 좌표 그대로 그려서, 어느 창문으로 보든 같은 하늘이 이어진다 */}
        <Animated.View style={[{ position: 'absolute', left: -left, top: -top }, skyShift]}>
          <Sky W={W} H={H} />
        </Animated.View>
        <View style={styles.windowBarV} />
        <View style={styles.windowBarH} />
      </View>
      <View
        style={[
          styles.sill,
          { left: x - width * 0.1, top: top + height, width: width * 1.2, height: H * 0.02 },
        ]}
      />
    </>
  );
}

/** 하늘 (긴 방 전체 + 양옆 여유). 그림이 있으면 그 그림 */
function Sky({ W, H }: { W: number; H: number }) {
  const width = (ROOM_COUNT + 2) * W;
  if (SKY_IMAGE) {
    return <Image source={SKY_IMAGE} style={{ position: 'absolute', left: -W, width, height: H }} contentFit="fill" />;
  }
  return (
    <View style={[styles.sky, { left: -W, width, height: H }]}>
      {SKY_CLOUDS.map((c, i) => (
        <View
          key={i}
          style={[
            styles.cloud,
            { left: (c.x + 1) * W, top: c.y * H, width: c.w * W, height: c.w * W * 0.38 },
          ]}
        />
      ))}
    </View>
  );
}

/** 임시 하늘의 구름 (긴 방 좌표) */
const SKY_CLOUDS = [
  { x: 0.25, y: 0.313, w: 0.2 },
  { x: 0.75, y: 0.375, w: 0.14 },
  { x: 1.3, y: 0.289, w: 0.24 },
  { x: 1.75, y: 0.406, w: 0.16 },
  { x: 2.1, y: 0.32, w: 0.2 },
  { x: 2.6, y: 0.375, w: 0.18 },
  { x: -0.3, y: 0.359, w: 0.2 },
  { x: 3.2, y: 0.297, w: 0.22 },
];

/** 바닥 (방마다). 그림이 없으면 임시 바닥 */
function Floors({ W, H }: { W: number; H: number }) {
  return (
    <>
      {ROOMS.map((r, i) =>
        r.images.floor ? (
          <Image
            key={r.id}
            source={r.images.floor}
            style={{ position: 'absolute', left: i * W, top: 0, width: W, height: H }}
            contentFit="fill"
            pointerEvents="none"
          />
        ) : (
          <View
            key={r.id}
            pointerEvents="none"
            style={[
              styles.floor,
              { left: i * W, width: W, top: H * FLOOR_TOP, height: H * (1 - FLOOR_TOP), backgroundColor: r.floorColor },
            ]}
          />
        ),
      )}
      {/* 방 사이 문턱 */}
      {ROOMS.slice(1).map((r, i) => (
        <View
          key={r.id}
          pointerEvents="none"
          style={[styles.threshold, { left: (i + 1) * W - W * 0.04, width: W * 0.08, top: H * FLOOR_TOP }]}
        />
      ))}
    </>
  );
}

/** 임시 앞쪽 소품: 화분 (그림자처럼 조금 어둡게 → 가까이 있는 느낌) */
function PlantPlaceholder() {
  return (
    <View style={styles.plant}>
      <View style={[styles.leaf, { left: '8%', top: '18%', transform: [{ rotate: '-35deg' }] }]} />
      <View style={[styles.leaf, { right: '8%', top: '14%', transform: [{ rotate: '35deg' }] }]} />
      <View style={[styles.leaf, { left: '30%', top: '0%' }]} />
      <View style={styles.pot} />
    </View>
  );
}

type RoomCatProps = {
  W: number;
  H: number;
  camera: RoomCamera;
  /** 화면 위쪽에 겹친 버튼 높이 (말풍선이 그 아래에 오게) */
  insetTop: number;
  /** 고양이 발 위치 (긴 방 좌표). 방 화면이 카메라에 쓰려고 만들어 넘긴다 */
  fx: SharedValue<number>;
  fy: SharedValue<number>;
  cat: { furColor: string; pattern: string };
  mood: Mood;
  perch: SlotId | null;
  placed: Placed;
  /** 정해진 자리로 보낼 때 (밥 먹으러 갈 때). 없으면 타워 또는 돌아다니는 자리 */
  target: { x: number; y: number } | null;
  eating: boolean;
  /** 밥그릇. 고양이가 그릇보다 뒤(위쪽)에 있으면 고양이 앞에 그린다 */
  bowl: ReactNode;
  /** 돌아다녀도 되는지 (잘 때·밥 먹을 때·타워 위에서는 false) */
  free: boolean;
  bubble: Bubble | null;
  onTap: () => void;
  onBehavior?: (b: Behavior) => void;
};

type Move = { gait: Gait; ms: number; id: number };

function RoomCat({
  W,
  H,
  camera,
  insetTop,
  fx,
  fy,
  cat,
  mood,
  perch,
  placed,
  target,
  eating,
  bowl,
  free,
  bubble,
  onTap,
  onBehavior,
}: RoomCatProps) {
  const tower = perch ? furnitureById(placed[perch] ?? '') : undefined;
  const towerSpot = perch && tower ? perchPoint(ROOM_SLOTS[perch], tower) : null;
  /** 바닥에서 지금 가 있는(가는) 자리. 처음엔 가운데에서 주인을 바라본다 */
  const [home, setHome] = useState<Point>(CAT_HOME);
  const [move, setMove] = useState<Move | null>(null);
  /** 탭·쓰다듬기 뒤 이 시각까지는 그 자리에 머문다 */
  const [holdUntil, setHoldUntil] = useState(0);

  const overridden = target !== null || towerSpot !== null;
  const spot = target ?? towerSpot ?? home;
  const scale = !target && towerSpot ? CAT_PERCH_SIZE / CAT_SPOT.size : 1;

  const s = useSharedValue(scale);
  /** 원근 크기: 가까울수록 크다 (타워 위에서는 1, 크기는 s가 맡는다) */
  const depth = towerSpot && !target ? 1 : depthAt(spot.y);
  const dz = useSharedValue(depth);
  const hop = useSharedValue(0);
  /** 걸을 때 위아래 흔들림 (0~1) */
  const step = useSharedValue(0);
  /** 가는 쪽으로 기울기(도) */
  const lean = useSharedValue(0);

  // 자리가 바뀌면 그리로 간다
  useEffect(() => {
    // 돌아다니기: 걸음걸이에 맞춰 이동
    if (move && !overridden) {
      const g = CAT_WANDER.gaits[move.gait];
      const d = move.ms;
      const dir = Math.sign(spot.x - fx.get()) || 1;
      fx.set(withTiming(spot.x, { duration: d, easing: Easing.inOut(Easing.quad) }));
      fy.set(withTiming(spot.y, { duration: d, easing: Easing.inOut(Easing.quad) }));
      dz.set(withTiming(depth, { duration: d, easing: Easing.inOut(Easing.quad) }));
      const steps = Math.max(1, Math.round(d / g.stepMs));
      if (move.gait === 'hop') {
        const up = CAT_WANDER.gaits.hop.height / HOP;
        hop.set(
          withRepeat(
            withSequence(
              withTiming(up, { duration: g.stepMs / 2, easing: Easing.out(Easing.quad) }),
              withTiming(0, { duration: g.stepMs / 2, easing: Easing.in(Easing.quad) }),
            ),
            steps,
          ),
        );
      } else {
        step.set(
          withRepeat(
            withSequence(withTiming(1, { duration: g.stepMs / 2 }), withTiming(0, { duration: g.stepMs / 2 })),
            steps,
          ),
        );
      }
      lean.set(
        withSequence(
          withTiming(g.leanDeg * dir, { duration: 150 }),
          withTiming(g.leanDeg * dir, { duration: Math.max(0, d - 300) }),
          withTiming(0, { duration: 150 }),
        ),
      );
      const t = setTimeout(() => setMove(null), d);
      return () => clearTimeout(t);
    }

    // 그 밖(타워·밥그릇·제자리): 한 번에 옮겨 간다
    const d = CAT_PERCH.moveMs;
    const ease = Easing.inOut(Easing.cubic);
    const far =
      Math.hypot(spot.x - fx.get(), spot.y - fy.get()) > 0.005 || s.get() !== scale || Math.abs(dz.get() - depth) > 0.01;
    if (!far) return;
    const height = s.get() !== scale ? 1 : BOB_WALK;
    fx.set(withTiming(spot.x, { duration: d, easing: ease }));
    fy.set(withTiming(spot.y, { duration: d, easing: ease }));
    s.set(withTiming(scale, { duration: d, easing: ease }));
    dz.set(withTiming(depth, { duration: d, easing: ease }));
    hop.set(
      withSequence(
        withTiming(height, { duration: d / 2, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: d / 2, easing: Easing.in(Easing.quad) }),
      ),
    );
  }, [spot.x, spot.y, scale, depth, move, overridden, fx, fy, s, dz, hop, step, lean]);

  // 쉬었다가 다음 목적지로
  useEffect(() => {
    if (!free || move || overridden) return;
    const wait = restMs() + Math.max(0, holdUntil - Date.now());
    const t = setTimeout(() => {
      const next = pickNext(home);
      const g = CAT_WANDER.gaits[next.gait];
      const distPx = Math.hypot((next.to.x - home.x) * W, (next.to.y - home.y) * H);
      // 가까울수록 화면에서 크게 움직이므로, 두 자리의 평균 크기만큼 빠르게 보인다
      const avgDepth = (depthAt(next.to.y) + depthAt(home.y)) / 2;
      const ms = Math.max(400, (distPx / (g.speed * W * avgDepth)) * 1000);
      setMove({ gait: next.gait, ms, id: Date.now() });
      if (next.gait === 'run' || next.gait === 'hop') onBehavior?.(next.gait);
      setHome(next.to);
    }, wait);
    return () => clearTimeout(t);
  }, [free, move, overridden, home, holdUntil, W, H, onBehavior]);

  /** 탭하거나 쓰다듬으면 그 자리에 멈춘다 */
  const stopHere = () => {
    setHoldUntil(Date.now() + CAT_WANDER.holdAfterTouchMs);
    if (overridden) return;
    cancelAnimation(fx);
    cancelAnimation(fy);
    cancelAnimation(dz);
    cancelAnimation(step);
    cancelAnimation(lean);
    cancelAnimation(hop);
    hop.set(withTiming(0, { duration: 120 }));
    step.set(withTiming(0, { duration: 120 }));
    lean.set(withTiming(0, { duration: 150 }));
    setMove(null);
    setHome({ x: fx.get(), y: fy.get() });
  };

  const size = CAT_SPOT.size * W;
  const stepPx = move ? CAT_WANDER.gaits[move.gait].stepPx : 0;
  const style = useAnimatedStyle(() => {
    const z = dz.value;
    return {
      transform: [
        { translateX: fx.value * W - size / 2 },
        {
          translateY:
            fy.value * H -
            size * CAT_FEET_Y -
            (hop.value * HOP * W + step.value * stepPx) * z,
        },
        { scale: s.value * z },
        { rotate: `${lean.value}deg` },
      ],
    };
  });
  // 말풍선은 고양이와 같이 커지지 않게 따로 그리고, 귀 위를 따라간다.
  // 카메라로 확대해도 같은 크기로 보이게 1/확대만큼 줄이고, 화면 위쪽 밖으로 나가지 않게 한다
  const { z: camZ, cy: camY, VH: viewH } = camera;
  const bubbleStyle = useAnimatedStyle(() => {
    const k = camZ.get();
    const catTop = fy.value * H - size * s.value * dz.value * BUBBLE_ABOVE - hop.value * HOP * W * dz.value;
    const viewTop = camY.get() - viewH / (2 * k);
    return {
      transform: [
        { translateX: fx.value * W },
        { translateY: Math.max(viewTop + (insetTop + BUBBLE_MIN_TOP) / k, catTop) },
        { scale: 1 / k },
      ],
    };
  });

  // 고양이 발이 그릇보다 뒤(위쪽)면 그릇을 고양이 앞에 그린다
  const bowlInFront = spot.y < BOWL_SPOT.y;

  return (
    <>
      {!bowlInFront && bowl}
      <Animated.View
        style={[styles.cat, { width: size, height: size, transformOrigin: `50% ${CAT_FEET_Y * 100}%` }, style]}>
        <PettableCat
          furColor={cat.furColor}
          pattern={cat.pattern}
          mood={mood}
          size={size}
          onTap={() => {
            stopHere();
            onTap();
          }}
          onPetStart={() => {
            stopHere();
            onBehavior?.('purr');
          }}
          touchScale={() => s.get() * dz.get() * camZ.get()}
          nodding={eating}
        />
      </Animated.View>
      {bowlInFront && bowl}
      {bubble && (
        <Animated.View style={[styles.bubbleAnchor, bubbleStyle]} pointerEvents="none">
          <View style={styles.bubbleSpot}>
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
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  roomClip: { overflow: 'hidden', backgroundColor: '#F6E9D7' },
  layer: { position: 'absolute', left: 0, top: 0, transformOrigin: '0 0' },
  wall: { position: 'absolute', top: 0 },
  baseboard: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  doorFrame: { position: 'absolute', top: 0, backgroundColor: '#C9A27C', borderRadius: 3 },
  floor: { position: 'absolute' },
  threshold: { position: 'absolute', height: 6, backgroundColor: 'rgba(120,80,50,0.25)' },
  sky: { position: 'absolute', top: 0, backgroundColor: '#CFE8F5' },
  cloud: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.9)' },
  plant: { flex: 1 },
  leaf: {
    position: 'absolute',
    width: '40%',
    height: '55%',
    borderRadius: 999,
    backgroundColor: '#4E7A4C',
  },
  pot: {
    position: 'absolute',
    left: '22%',
    right: '22%',
    bottom: 0,
    height: '42%',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    backgroundColor: '#A8603A',
  },
  roomTabs: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  roomTab: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  roomTabOn: { backgroundColor: 'rgba(59,42,34,0.85)' },
  roomTabText: { fontSize: 12, fontWeight: '700', color: '#6B5646' },
  roomTabTextOn: { color: '#fff' },
  findCat: {
    position: 'absolute',
    top: '45%',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(59,42,34,0.85)',
  },
  findCatLeft: { left: 10 },
  findCatRight: { right: 10 },
  findCatText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  window: {
    position: 'absolute',
    overflow: 'hidden',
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
  bubbleAnchor: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
  bubbleSpot: { position: 'absolute', left: -100, width: 200, bottom: 0, alignItems: 'center' },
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
