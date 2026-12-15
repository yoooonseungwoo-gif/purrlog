import { Image } from 'expo-image';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, type PinchGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  withDelay,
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
import Svg, { Circle, G, Line, Polygon, Rect } from 'react-native-svg';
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
import { StudyScene } from '@/features/focus/study-scene';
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
  CAT_HOME,
  CAT_PERCH_SIZE,
  CAT_SPOT,
  foodBowlSpot,
  FLOOR_TOP,
  FOREGROUND_PROPS,
  fitsSlot,
  HOME_ROOM,
  drawsOnFloorLayer,
  isRotatable,
  isWallSlot,
  NO_ROTATIONS,
  occupancy,
  perchPoint,
  placedBox,
  type Rotations,
  MEDITATE_SPOT,
  NOTE_SPOT,
  ROOM_ASPECT,
  BASE_ASPECT,
  bh,
  by,
  ROOM_COUNT,
  ROOM_SLOTS,
  roomIndex,
  ROOMS,
  SKY_IMAGE,
  SLOT_DRAW_ORDER,
  slotBox,
  studyDesk,
  type StudyDesk,
  type Box,
  type SlotId,
} from './room-layout';
import { unreachableSlots } from './perch-graph';
import { CAT_PERCH } from './use-cat-perch';
import { usePerfOn } from './perf-flags';
import { TrimmedImage } from '@/features/trimmed-art';

/** 고양이 그림 안에서 발이 닿는 높이 (그림 위쪽 0 ~ 아래쪽 1) */
const CAT_FEET_Y = 0.92;
/** 타워로 옮겨 앉을 때 뛰어오르는 높이 (방 너비 대비). 걸어갈 때는 이것의 BOB_WALK배 */
const HOP = 0.06;
const BOB_WALK = 0.25;
/** 말풍선 아래쪽이 고양이 그림 아래에서 이만큼(그림 크기 대비) 위에 온다 (귀 바로 위) */
const BUBBLE_ABOVE = 0.9;
/** 고양이가 아주 가까이 와서 머리가 화면 위쪽에 닿아도 말풍선은 화면 안에 보이게 하는 최소 높이(px) */
const BUBBLE_MIN_TOP = 56;
/** 이보다 먼 자리(방 너비 대비)로 갈 때는 뛰어오르지 않고 걸어간다. 방 한 칸 걷는 데 걸리는 시간(ms) */
const LONG_WALK = 0.35;
const LONG_WALK_MS_PER_ROOM = 2200;
/** 고양이가 화면 밖으로 이만큼(px) 넘어가면 '고양이 찾기' 버튼을 보여 준다 */
const OFFSCREEN_MARGIN = 10;

type Placed = Partial<Record<SlotId, FurnitureId>>;

/** 바닥 타일 안 + 버튼 크기: 타일 높이에 맞춰 16~28px */
const plusSize = (tileH: number) => {
  const d = Math.round(Math.min(28, Math.max(16, tileH * 0.85)));
  return { width: d, height: d, borderRadius: d / 2 };
};

export type DecorLayer = 'floor' | 'wall';
/** 원근 순서 상자 안에서 불 끄기 층의 zIndex (가구·고양이 순서보다 위) */
const Z_TOP = 10_000;
export type SelectedAction = 'rotate' | 'move' | 'remove';
/** 고른 가구 메뉴 크기 (px) */
const MENU = { width: 120, row: 34, gap: 6 } as const;

type Props = {
  /** 방이 보이는 창 크기(px). 방은 이 창의 높이를 채우고, 옆은 잘려서 드래그로 본다 */
  viewWidth: number;
  viewHeight: number;
  /** 위쪽에 겹쳐 띄운 버튼들의 높이(px). 방 이름 버튼과 말풍선이 그 아래에 온다 */
  insetTop?: number;
  placed: Placed;
  cat: { name?: string; furColor: string; pattern: string; patternColor?: string; bodyType?: string };
  mood: Mood;
  /** 고양이가 앉아 있는 타워 슬롯 (바닥이면 null) */
  /** 캣타워·선반으로 올라가는 길 (밟고 가는 발판, 긴 방 좌표). 바닥이면 null */
  perch: Point[] | null;
  /** 밥 주기 연출 중이면 그 단계 */
  feeding: Feeding | null;
  /** 고양이 말풍선 */
  bubble: Bubble | null;
  onCatTap: () => void;
  /** 고양이가 뛰거나 골골거리는 등 행동을 할 때 */
  onCatBehavior?: (b: Behavior) => void;
  /** 오늘의 쪽지 (이미 열었으면 null) */
  onNoteOpen: (() => void) | null;
  /** 밥그릇을 누르면 (밥 주기 메뉴 열기) */
  onBowlPress?: () => void;
  /** 밥그릇 위에 띄우는 밥 주기 메뉴 (닫혀 있으면 null) */
  bowlMenu?: ReactNode;
  /** 값이 바뀔 때마다 카메라가 밥그릇으로 간다 (포만감을 눌렀을 때) */
  bowlFocus?: number;
  decorating: boolean;
  /** 가게에서 고른 가구: 맞는 슬롯을 강조하고, 누르면 바로 놓는다 */
  pending: Furniture | null;
  selectedSlot: SlotId | null;
  onSlotPress: (slot: SlotId) => void;
  onRemove: (slot: SlotId) => void;
  /** 놓인 가구의 방향 (기준 자리별) */
  rotations?: Rotations;
  /** 꾸미기에서 보이는 칸: 바닥 칸 또는 벽 칸 */
  decorLayer?: DecorLayer;
  /** 고른 가구 메뉴: 돌리기 · 옮기기 · 빼기 */
  onSelectedAction?: (slot: SlotId, action: SelectedAction) => void;
  /** 공부 중: 고양이가 책상에 앉아 있을 때의 표정. 공부가 아니면 null */
  atDesk?: Mood | null;
  /** 명상 중: 불이 꺼지고 고양이가 거실 가운데서 함께 숨 쉰다 */
  meditating?: boolean;
  /** 명상 숨쉬기 (0 = 날숨 끝, 1 = 들숨 끝) */
  breathLevel?: SharedValue<number>;
  /** 포모도로 쉬는 시간: 고양이가 책상 옆에서 기지개를 켠다 ('still'이면 쉬는 시간이 끝나 가만히) */
  breakTime?: 'stretch' | 'still' | null;
};

// ───────────────────────────────────────────────
// 방 안 공부·명상 연출 수치
// ───────────────────────────────────────────────
export const ROOM_ACTIVITY = {
  /** 방을 어둡게 하는 정도 (0~1): 공부 중, 명상 중 */
  dimFocus: 0.18,
  dimMeditate: 0.62,
  dimMs: 1200,
  /** 카메라가 다가가는 확대 배율 */
  zoomFocus: 1.15,
  zoomMeditate: 1.1,
  /** 숨쉬기 원 크기 (방 너비 대비): 다 내쉬었을 때 / 다 들이쉬었을 때 */
  circleMin: 0.42,
  circleMax: 0.62,
  /** 기지개: 가로로 늘고 세로로 줄어드는 정도, 한 번 켜는 시간과 쉬는 간격(ms) */
  stretchX: 0.1,
  stretchY: 0.08,
  stretchMs: 900,
  stretchHoldMs: 1400,
  stretchEveryMs: 2200,
} as const;
// ───────────────────────────────────────────────

const boxStyle = (b: Box, W: number, H: number) => ({
  position: 'absolute' as const,
  left: b.x * W,
  top: b.y * H,
  width: b.w * W,
  height: b.h * H,
});

type Side = 'left' | 'right' | 'up' | 'down' | null;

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
  onBowlPress,
  bowlMenu = null,
  bowlFocus = 0,
  decorating,
  pending,
  selectedSlot,
  onSlotPress,
  onRemove,
  rotations = NO_ROTATIONS,
  decorLayer = 'floor',
  onSelectedAction,
  atDesk = null,
  meditating = false,
  breathLevel,
  breakTime = null,
}: Props) {
  const busy = atDesk !== null || meditating;
  // 방 한 칸 크기: 창 높이를 꽉 채운다 (창이 넓은 화면이면 너비를 채우고 위아래가 잘린다)
  // 아래쪽 방이 창 높이를 꽉 채운다. 그 위 높은 벽은 위로 끌면 보인다
  const W = Math.max(VW, VH / BASE_ASPECT);
  const H = W * ROOM_ASPECT;
  const worldW = ROOM_COUNT * W;
  const { camera, gesture, glideTo, pinch } = useRoomCamera(W, H, VW, VH, busy);
  const { parallax } = ROOM_CAMERA;
  const wallStyle = useLayerStyle(camera, parallax.wall);
  const floorStyle = useLayerStyle(camera, 1);
  const frontStyle = useLayerStyle(camera, parallax.front);

  /** 고양이 발 위치 (긴 방 좌표). 카메라가 고양이를 찾을 때도 쓴다 */
  const catX = useSharedValue(CAT_HOME.x);
  const catY = useSharedValue(CAT_HOME.y);

  // 지금 보고 있는 방, 고양이가 화면 밖에 있으면 어느 쪽인지 (화면 위 버튼용)
  const [room, setRoom] = useState(HOME_ROOM);
  const [catSide, setCatSide] = useState<Side>(null);
  // 방 이름: 평소에는 지금 방 이름만, 누르면 세 방이 펼쳐진다
  const [tabsOpen, setTabsOpen] = useState(false);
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
      if (sx < -OFFSCREEN_MARGIN) return 'left' as Side;
      if (sx > VW + OFFSCREEN_MARGIN) return 'right' as Side;
      // 높은 선반 위에 있거나, 위를 보고 있어서 바닥의 고양이가 안 보일 때
      if (sy < insetTop + W * 0.1) return 'up' as Side;
      if (sy > VH + W * 0.4) return 'down' as Side;
      return null as Side;
    },
    (now, before) => {
      if (now !== before) scheduleOnRN(setCatSide, now);
    },
  );

  // 포만감을 누르면 밥그릇 쪽으로
  const bowlSpot = foodBowlSpot(placed);
  useEffect(() => {
    if (bowlFocus > 0 && bowlSpot) glideTo(bowlSpot.x * W + W * 0.15, { zoom: ROOM_CAMERA.homeZoom, y: H });
    // 누를 때마다 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bowlFocus]);

  // 밥을 주면 밥그릇이 있는 거실로 카메라가 간다
  const feedingId = feeding?.id;
  useEffect(() => {
    if (feedingId !== undefined) glideTo((HOME_ROOM + 0.5) * W, { y: H });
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

  // 공부·명상을 시작하면 카메라가 그쪽으로 다가가고, 끝나면 원래 배율로
  const activity = atDesk !== null ? 'desk' : meditating ? 'meditate' : breakTime ? 'break' : null;
  const [seated, setSeated] = useState(false);
  // 책상을 떠나면 다음 공부 때 다시 걸어와 앉는다 (하는 일이 바뀐 그 렌더에서 바로 맞춘다)
  const [prevActivity, setPrevActivity] = useState(activity);
  if (prevActivity !== activity) {
    setPrevActivity(activity);
    if (activity !== 'desk') setSeated(false);
  }
  const desk = studyDesk(placed, rotations);
  useEffect(() => {
    const catPx = CAT_SPOT.size * W;
    if (activity === 'desk') {
      glideTo(desk.x * W, { zoom: ROOM_ACTIVITY.zoomFocus, y: desk.y * H - desk.size * W * 0.55 });
    } else if (activity === 'meditate') {
      glideTo(MEDITATE_SPOT.x * W, { zoom: ROOM_ACTIVITY.zoomMeditate, y: MEDITATE_SPOT.y * H - catPx * 0.5 });
    } else if (activity === 'break') {
      glideTo(((desk.rest.x + desk.x) / 2) * W, { zoom: ROOM_CAMERA.homeZoom });
    } else {
      glideTo(camera.cx.get(), { zoom: ROOM_CAMERA.homeZoom });
    }
    // 하는 일이 바뀔 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity, W, H]);

  // 방을 어둡게: 공부는 살짝, 명상은 불을 끈 것처럼
  const dim = useSharedValue(0);
  useEffect(() => {
    const to = meditating ? ROOM_ACTIVITY.dimMeditate : atDesk !== null ? ROOM_ACTIVITY.dimFocus : 0;
    dim.set(withTiming(to, { duration: ROOM_ACTIVITY.dimMs }));
  }, [meditating, atDesk, dim]);
  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.get() }));

  // 공부 중에는 놓인 책상 대신 고양이가 앉은 책상 장면을 (불 끈 방 위에) 그린다
  const items = SLOT_DRAW_ORDER.flatMap((slotId) => {
    if (atDesk !== null && slotId === desk.slot) return [];
    const item = furnitureById(placed[slotId] ?? '');
    // 밥그릇은 밥 먹는 연출이 있어서 따로 그린다
    if (!item || item.id === 'food_bowl') return [];
    // 선반은 벽 칸에 있어도 고양이가 올라앉으므로 바닥 층에 그린다
    return [{ slotId, item, wall: isWallSlot(ROOM_SLOTS[slotId]) && !drawsOnFloorLayer(item) }];
  });
  /** 러그·선반: 바닥 가구보다 늘 뒤 */
  const behindAll = items.filter((i) => !i.wall && (i.item.flat || i.item.slot !== 'floor'));

  const bowlW = (bowlSpot?.w ?? 0) * W;
  const bowlH = bowlW * 0.45;

  /**
   * 원근 순서로 그리는 것들: 바닥 가구와 밥그릇. ground(바닥에 닿는 높이)가 작을수록 멀다.
   * 가까운 것이 나중에 그려져 먼 것을 가린다
   */
  const drawables: { key: string; ground: number; node: ReactNode }[] = [
    ...items
      .filter((i) => !i.wall && i.item.slot === 'floor' && !i.item.flat)
      .map(({ slotId, item }) => {
        const rot = rotations[slotId] ?? 0;
        const box = placedBox(slotId, item, rot);
        return {
          key: slotId,
          ground: box.y + box.h,
          node: <FurniturePreview key={slotId} item={item} inRoom rotation={rot} style={boxStyle(box, W, H)} />,
        };
      }),
    ...(bowlSpot
      ? [
          {
            key: 'bowl',
            ground: bowlSpot.y,
            node: (
              <View
                key="bowl"
                style={{ position: 'absolute', left: bowlSpot.x * W - bowlW / 2, top: bowlSpot.y * H - bowlH }}
                pointerEvents="none">
                <FoodBowl width={bowlW} kind={feeding?.kind ?? null} phase={feeding?.phase ?? null} />
              </View>
            ),
          },
        ]
      : []),
  ].sort((a, b) => a.ground - b.ground);
  const dimmed = meditating || atDesk !== null;

  // 고양이가 몇 번째에 그려질지: 고양이 발(타워 위면 그 타워가 바닥에 닿는 곳)보다 먼 것들 다음
  const perchEnd = feeding || busy ? null : (perch?.at(-1) ?? null);
  let perchGround: number | null = null;
  if (perchEnd) {
    for (const [anchor, id] of Object.entries(placed) as [SlotId, FurnitureId][]) {
      const item = furnitureById(id ?? '');
      const p = item ? perchPoint(anchor, item, rotations[anchor] ?? 0) : null;
      if (!item || !p || Math.abs(p.x - perchEnd.x) > 1e-3 || Math.abs(p.y - perchEnd.y) > 1e-3) continue;
      // 선반은 벽에 붙어 있어 바닥 가구보다 늘 멀다
      if (item.slot !== 'floor') perchGround = -1;
      else {
        const box = placedBox(anchor, item, rotations[anchor] ?? 0);
        perchGround = box.y + box.h + 1e-4;
      }
      break;
    }
  }
  const grounds = drawables.map((d) => d.ground);
  /**
   * 고양이의 그리는 순서(zIndex): 고양이보다 먼 가구 다음. UI 스레드에서 바로 바뀌어서
   * 고양이가 가구 앞뒤를 지나가도 방 전체를 다시 그리지 않는다.
   * 공부·명상 중에는 불 끄기·책상보다 위 (가구 i번은 zIndex 2i, 고양이는 그 사이 홀수)
   */
  const catOrderStyle = useAnimatedStyle(() => {
    if (dimmed) return { zIndex: Z_TOP + 2 };
    const g = perchGround ?? catY.get();
    let n = 0;
    for (let i = 0; i < grounds.length; i++) if (grounds[i] <= g) n++;
    return { zIndex: 2 * n + 1 };
  });
  const effect = feeding ? ECONOMY.food[feeding.kind] : null;
  const floatText = effect
    ? effect.affection > 0
      ? `+${effect.affection} ♥`
      : `+${effect.fullness} Fullness`
    : '';

  // 꾸미기: 놓았지만 고양이가 오를 수 없는 선반
  const unreachable = decorating ? unreachableSlots(placed, rotations) : [];
  const occ = decorating ? occupancy(placed, rotations) : new Map<SlotId, SlotId>();
  /**
   * 꾸미기 칸. 칸(바닥 타일·벽 칸)은 방마다 SVG 한 장에 도형으로 그리고, 누르기도 도형이 직접 받는다.
   * 칸마다 뷰를 여러 개 만들면 수백 개가 되어 꾸미기가 느려진다. 보이는 방(지금 방과 양옆)만 그린다.
   * 러그 버튼·"닿을 수 없어요" 표시·고른 가구 메뉴는 몇 개 안 되므로 뷰로 둔다
   */
  const slotOverlays = (wall: boolean) => {
    if (!decorating || decorLayer !== (wall ? 'wall' : 'floor')) return null;
    const ids = SLOT_DRAW_ORDER.filter(
      (id) => isWallSlot(ROOM_SLOTS[id]) === wall && Math.abs(roomIndex(ROOM_SLOTS[id].room) - room) <= 1,
    );
    const info = (slotId: SlotId) => {
      const slot = ROOM_SLOTS[slotId];
      // 여러 칸 가구가 걸친 칸은 그 가구의 기준 자리를 가리킨다
      const owner = occ.get(slotId) ?? (placed[slotId] ? slotId : null);
      const fitsPending = pending ? fitsSlot(pending, slot) : false;
      const selected = selectedSlot !== null && selectedSlot === owner;
      return { slot, owner, occupied: owner !== null, fitsPending, selected, active: fitsPending || selected };
    };
    const press = (slotId: SlotId, owner: SlotId | null) => onSlotPress(pending ? slotId : (owner ?? slotId));
    const rooms = ROOMS.map((_, i) => i).filter((i) => Math.abs(i - room) <= 1);

    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {rooms.map((ri) => (
          <Svg
            key={`slots-${ri}`}
            width={W}
            height={H}
            style={{ position: 'absolute', left: ri * W, top: 0 }}>
            {ids
              .filter((id) => roomIndex(ROOM_SLOTS[id].room) === ri && !ROOM_SLOTS[id].handle)
              .map((slotId) => {
                const { slot, owner, occupied, fitsPending, active } = info(slotId);
                if (pending && !fitsPending) return null;
                const showPlus = !occupied || fitsPending;
                const stroke = active ? '#E8964A' : occupied ? 'rgba(60,40,30,0.3)' : 'rgba(60,40,30,0.45)';
                const fill = active ? 'rgba(232,150,74,0.3)' : occupied ? 'rgba(60,40,30,0.12)' : 'rgba(255,255,255,0.3)';
                const dash = active || occupied ? undefined : '6 4';
                // 바닥: 눕힌 타일 (사다리꼴), 벽: 둥근 네모
                let cx: number;
                let cy: number;
                let h: number;
                let shape: ReactNode;
                if (slot.tile) {
                  const pts = slot.tile.map((q) => ({ x: q.x * W, y: q.y * H }));
                  const ys = pts.map((q) => q.y);
                  cx = pts.reduce((a, q) => a + q.x, 0) / pts.length;
                  cy = (Math.min(...ys) + Math.max(...ys)) / 2;
                  h = Math.max(...ys) - Math.min(...ys);
                  shape = (
                    <Polygon
                      points={pts.map((q) => `${q.x},${q.y}`).join(' ')}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={2}
                      strokeDasharray={dash}
                      strokeLinejoin="round"
                    />
                  );
                } else {
                  const x = slot.x * W;
                  const y = slot.y * H;
                  const w = slot.w * W;
                  h = slot.h * H;
                  cx = x + w / 2;
                  cy = y + h / 2;
                  shape = (
                    <Rect x={x} y={y} width={w} height={h} rx={10} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray={dash} />
                  );
                }
                const r = plusSize(h).width / 2;
                return (
                  <G key={slotId} onPress={() => press(slotId, owner)}>
                    {shape}
                    {showPlus && (
                      <>
                        <Circle cx={cx} cy={cy} r={r} fill="#E8964A" />
                        <Line x1={cx - r * 0.5} y1={cy} x2={cx + r * 0.5} y2={cy} stroke="#fff" strokeWidth={r * 0.3} strokeLinecap="round" />
                        <Line x1={cx} y1={cy - r * 0.5} x2={cx} y2={cy + r * 0.5} stroke="#fff" strokeWidth={r * 0.3} strokeLinecap="round" />
                      </>
                    )}
                  </G>
                );
              })}
          </Svg>
        ))}

        {/* 러그 자리: 바닥 타일과 겹치므로 작은 버튼만 (러그를 놓을 때는 자리 테두리도 보인다) */}
        {ids
          .filter((id) => ROOM_SLOTS[id].handle)
          .map((slotId) => {
            const { slot, occupied, fitsPending, selected, active } = info(slotId);
            if ((pending && !fitsPending) || !slot.handle) return null;
            const off = roomIndex(slot.room);
            return (
              <View key={slotId} style={StyleSheet.absoluteFill} pointerEvents="box-none">
                {active && (
                  <View pointerEvents="none" style={[boxStyle(slotBox(slot), W, H), styles.slot, styles.slotActive]} />
                )}
                <View
                  pointerEvents="box-none"
                  style={[styles.handleSpot, { left: (off + slot.handle.x) * W, top: slot.handle.y * H }]}>
                  <Pressable
                    onPress={() => onSlotPress(slotId)}
                    accessibilityRole="button"
                    accessibilityLabel={occupied ? `Rug: ${placed[slotId]}` : 'Add a rug'}
                    hitSlop={8}
                    style={({ pressed }) => [styles.rugPill, active && styles.rugPillActive, pressed && styles.pressed]}>
                    <Text style={[styles.rugPillText, active && styles.rugPillTextActive]}>
                      {occupied && !fitsPending ? 'Rug' : '+ Rug'}
                    </Text>
                  </Pressable>
                  {selected && occupied && !pending && (
                    <Pressable
                      onPress={() => onRemove(slotId)}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.rugRemove, pressed && styles.pressed]}>
                      <Text style={styles.removeText}>Remove</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })}

        {/* 놓았지만 고양이가 오를 수 없는 선반 */}
        {!pending &&
          unreachable
            .filter((id) => ids.includes(id))
            .map((slotId) => (
              <View key={`noreach-${slotId}`} style={boxStyle(slotBox(ROOM_SLOTS[slotId]), W, H)} pointerEvents="none">
                <View style={styles.noReach}>
                  <Text style={styles.noReachText}>Can&apos;t reach · needs a step</Text>
                </View>
              </View>
            ))}

        {selectedMenu(wall)}
      </View>
    );
  };

  /**
   * 고른 가구의 메뉴: 돌리기 · 옮기기 · 빼기를 세로로. 가구 그림 가운데에 띄운다.
   * 자리 상자 안에 넣으면 작은 타일 밖으로 삐져나와 Android에서 안 눌리므로 방 전체 위에 따로 둔다
   */
  const selectedMenu = (wall: boolean) => {
    if (!selectedSlot || pending || !onSelectedAction) return null;
    const slot = ROOM_SLOTS[selectedSlot];
    const item = furnitureById(placed[selectedSlot] ?? '');
    // 러그는 자기 버튼이 따로 있다
    if (!slot || !item || isWallSlot(slot) !== wall || slot.handle) return null;
    // 선반은 바닥 층에 그리므로 메뉴 위치도 바닥 층 기준이지만, 벽 칸 메뉴와 함께 벽 층에 띄운다 (조금 어긋나도 괜찮다)
    const box = placedBox(selectedSlot, item, rotations[selectedSlot] ?? 0);
    const actions: { id: SelectedAction; label: string; style?: object }[] = [
      ...(isRotatable(item) ? [{ id: 'rotate' as const, label: '↻ Rotate', style: styles.rotate }] : []),
      { id: 'move', label: '✥ Move', style: styles.move },
      { id: 'remove', label: 'Remove' },
    ];
    const h = actions.length * MENU.row + (actions.length - 1) * MENU.gap;
    // 방 위아래 밖으로 나가지 않게
    const top = Math.min(Math.max((box.y + box.h / 2) * H - h / 2, 8), H - h - 8);
    return (
      <View
        pointerEvents="box-none"
        style={[styles.menu, { left: (box.x + box.w / 2) * W - MENU.width / 2, top, width: MENU.width, height: h }]}>
        {actions.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => onSelectedAction(selectedSlot, a.id)}
            accessibilityRole="button"
            accessibilityLabel={a.label}
            style={({ pressed }) => [styles.remove, styles.menuRow, a.style, pressed && styles.pressed]}>
            <Text style={styles.removeText}>{a.label}</Text>
          </Pressable>
        ))}
      </View>
    );
  };

  const layer = { width: worldW, height: H };
  // 개발용 끄기 스위치 (Dev 패널)
  const perfRoomArt = usePerfOn('roomArt');
  const perfFurniture = usePerfOn('furniture');
  const perfCat = usePerfOn('cat');
  const perfFront = usePerfOn('front');
  const catName = cat.name || 'Cat';

  return (
    <View style={[styles.roomClip, { width: VW, height: VH }]}>
      <GestureDetector gesture={gesture}>
        <View style={StyleSheet.absoluteFill}>
          {/* 하늘 층은 없다: 벽 그림에 창문 구멍이 없고, 창문 가구는 유리에 하늘을 그려 넣었다 */}

          {/* 벽 */}
          <Animated.View style={[styles.layer, layer, wallStyle]} pointerEvents="box-none">
            {perfRoomArt && <Walls W={W} H={H} camera={camera} />}
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              {perfFurniture && items
                .filter((i) => i.wall)
                .map(({ slotId, item }) => (
                  <FurniturePreview
                    key={slotId}
                    item={item}
                    inRoom
                    style={boxStyle(placedBox(slotId, item), W, H)}
                  />
                ))}
            </View>
          </Animated.View>

          {/* 바닥: 가구, 쪽지, 밥그릇, 고양이 */}
          <Animated.View style={[styles.layer, layer, floorStyle]} pointerEvents="box-none">
            {perfRoomArt && <Floors W={W} H={H} />}
            {/* 러그·선반: 바닥 가구와 고양이보다 늘 뒤 */}
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              {perfFurniture && behindAll.map(({ slotId, item }) => (
                <FurniturePreview
                  key={slotId}
                  item={item}
                  inRoom
                  style={[boxStyle(placedBox(slotId, item, rotations[slotId] ?? 0), W, H), item.flat && styles.flat]}
                />
              ))}
            </View>

            {/* 공부·명상 중에는 고양이만 밝아야 하므로 바닥 가구를 모두 불 끄기 아래에 */}
            {/* 원근: 바닥에 닿는 곳이 먼 것부터(zIndex 작은 것부터) 그려서 가까운 것이 먼 것을 가린다.
                고양이는 그 사이에 끼어든다 (catOrderStyle). zIndex는 이 상자 안에서만 비교된다 */}
            <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {perfFurniture && drawables.map((d, i) => (
              <View key={d.key} style={[StyleSheet.absoluteFill, { zIndex: 2 * i }]} pointerEvents="none">
                {d.node}
              </View>
            ))}

            {/* 불 끄기: 공부·명상 중에는 방이 어두워지고 고양이(와 책상)만 밝다 */}
            <Animated.View
              style={[styles.dim, { width: worldW, height: H, zIndex: Z_TOP }, dimStyle]}
              pointerEvents="none"
            />

            {atDesk !== null && (
              <View style={[StyleSheet.absoluteFill, { zIndex: Z_TOP + 1 }]} pointerEvents="box-none">
                <Desk W={W} H={H} desk={desk} cat={cat} mood={atDesk} seated={seated} />
              </View>
            )}

            {meditating && breathLevel && (
              <View style={[StyleSheet.absoluteFill, { zIndex: Z_TOP + 1 }]} pointerEvents="none">
                <BreathCircle W={W} H={H} level={breathLevel} />
              </View>
            )}

            <Animated.View
              style={[StyleSheet.absoluteFill, catOrderStyle, !perfCat && styles.perfHidden]}
              pointerEvents="box-none">
            <RoomCat
              W={W}
              H={H}
              camera={camera}
              insetTop={insetTop}
              zoomGesture={pinch}
              fx={catX}
              fy={catY}
              cat={cat}
              mood={mood}
              perch={feeding || busy ? null : perch}
              target={
                atDesk !== null
                  ? desk.seat
                  : meditating
                    ? MEDITATE_SPOT
                    : breakTime
                      ? desk.rest
                      : feeding && bowlSpot && (feeding.phase === 'walk' || feeding.phase === 'eat')
                      ? bowlSpot.eat
                      : null
              }
              onArrive={() => {
                if (atDesk !== null) setSeated(true);
              }}
              hidden={atDesk !== null && seated}
              breathDrive={meditating ? breathLevel : undefined}
              stretching={breakTime === 'stretch'}
              eating={feeding?.phase === 'eat'}
              free={!feeding && !perch && !busy && !breakTime && mood !== 'sleepy'}
              bubble={bubble}
              onTap={onCatTap}
              onBehavior={onCatBehavior}
            />

            </Animated.View>
            </View>

            {onNoteOpen && !decorating && !busy && (
              <View
                style={{
                  position: 'absolute',
                  left: NOTE_SPOT.x * W - (NOTE_SPOT.w * W) / 2,
                  top: NOTE_SPOT.y * H - NOTE_SPOT.w * W * 0.75,
                }}>
                <DailyNote width={NOTE_SPOT.w * W} onOpen={onNoteOpen} />
              </View>
            )}


            {/* 밥그릇 누르는 자리. 고양이 그림의 네모 칸(투명한 곳 포함)이 그릇을 덮어도
                눌리도록 고양이 위에 두고, 고양이를 덜 가리게 그릇 크기만큼만 잡는다 */}
            {bowlSpot && onBowlPress && !decorating && !busy && (
              <Pressable
                onPress={onBowlPress}
                accessibilityRole="button"
                accessibilityLabel="Food bowl"
                hitSlop={6}
                style={{
                  position: 'absolute',
                  left: bowlSpot.x * W - bowlW * 0.6,
                  top: bowlSpot.y * H - bowlH * 1.5,
                  width: bowlW * 1.2,
                  height: bowlH * 1.8,
                }}
              />
            )}

            {/* 밥 주기 메뉴: 밥그릇 바로 위 */}
            {bowlSpot && bowlMenu && !decorating && !busy && (
              <View
                pointerEvents="box-none"
                style={[styles.bowlMenu, { left: bowlSpot.x * W - W * 0.25, top: bowlSpot.y * H - bowlH - W * 0.3, width: W * 0.5 }]}>
                {bowlMenu}
              </View>
            )}

            {bowlSpot && feeding?.phase === 'eat' && (
              <View style={StyleSheet.absoluteFill} pointerEvents="none">
                <FloatUp
                  key={feeding.id}
                  x={bowlSpot.eat.x * W}
                  y={bowlSpot.eat.y * H - CAT_SPOT.size * W}
                  text={floatText}
                  rise={50}
                  durationMs={FEED_TIMING.eat}
                  style={styles.floatText}
                />
              </View>
            )}

            {slotOverlays(false)}
          </Animated.View>

          {/* 꾸미기: 벽·창가 자리 표시는 바닥 층(선반·고양이)보다 위에 둬야 눌린다. 벽과 같이 움직인다 */}
          {decorating && (
            <Animated.View style={[styles.layer, layer, wallStyle]} pointerEvents="box-none">
              {slotOverlays(true)}
            </Animated.View>
          )}

          {/* 앞쪽 소품: 가장 빨리 움직인다 */}
          {!decorating && !busy && perfFront && (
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
      <View style={[styles.roomTabs, { top: insetTop + 8 }, busy && styles.hidden]} pointerEvents={busy ? 'none' : 'box-none'}>
        {tabsOpen ? (
          ROOMS.map((r, i) => (
            <Pressable
              key={r.id}
              onPress={() => {
                glideTo((i + 0.5) * W);
                setTabsOpen(false);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Go to ${r.label}`}
              accessibilityState={{ selected: room === i }}
              hitSlop={6}
              style={[styles.roomTab, room === i && styles.roomTabOn]}>
              <Text style={[styles.roomTabText, room === i && styles.roomTabTextOn]}>{r.label}</Text>
            </Pressable>
          ))
        ) : (
          <Pressable
            onPress={() => setTabsOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`${ROOMS[room]?.label ?? ''}. Show rooms`}
            hitSlop={8}
            style={styles.roomTab}>
            <Text style={styles.roomTabText}>{ROOMS[room]?.label} ▾</Text>
          </Pressable>
        )}
      </View>

      {/* 고양이가 화면 밖에 있으면: 그쪽 가장자리에 고양이 찾기 */}
      {catSide && !busy && (
        <Pressable
          onPress={() => glideTo(catX.get() * W, { y: catY.get() * H - W * 0.25 })}
          accessibilityRole="button"
          accessibilityLabel={`Find ${catName}`}
          style={({ pressed }) => [
            styles.findCat,
            catSide === 'left'
              ? styles.findCatLeft
              : catSide === 'right'
                ? styles.findCatRight
                : catSide === 'up'
                  ? [styles.findCatUp, { top: insetTop + 48 }]
                  : styles.findCatDown,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.findCatText}>
            {catSide === 'left'
              ? `‹ ${catName}`
              : catSide === 'right'
                ? `${catName} ›`
                : catSide === 'up'
                  ? `↑ ${catName}`
                  : `↓ ${catName}`}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

/** 공부 책상 장면. seated면 고양이가 앉아 공부한다 */
function Desk({
  W,
  H,
  desk,
  cat,
  mood,
  seated,
}: {
  W: number;
  H: number;
  desk: StudyDesk;
  cat: { furColor: string; pattern: string; patternColor?: string; bodyType?: string };
  mood: Mood;
  seated: boolean;
}) {
  const size = desk.size * W;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: desk.x * W - size / 2, top: desk.y * H - size }}>
      <StudyScene furColor={cat.furColor} pattern={cat.pattern} patternColor={cat.patternColor} bodyType={cat.bodyType} mood={mood} size={size} showCat={seated} />
    </View>
  );
}

/** 명상 숨쉬기 원 (고양이 뒤, 쿠션 위) */
function BreathCircle({ W, H, level }: { W: number; H: number; level: SharedValue<number> }) {
  const d = ROOM_ACTIVITY.circleMax * W;
  const cy = MEDITATE_SPOT.y * H - CAT_SPOT.size * W * 0.45;
  const style = useAnimatedStyle(() => {
    const { circleMin, circleMax } = ROOM_ACTIVITY;
    return { transform: [{ scale: (circleMin + (circleMax - circleMin) * level.value) / circleMax }] };
  });
  return (
    <>
      <View
        pointerEvents="none"
        style={[
          styles.cushion,
          {
            left: MEDITATE_SPOT.x * W - W * 0.16,
            top: MEDITATE_SPOT.y * H - W * 0.045,
            width: W * 0.32,
            height: W * 0.09,
          },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.breathCircle, { left: MEDITATE_SPOT.x * W - d / 2, top: cy - d / 2, width: d, height: d }, style]}
      />
    </>
  );
}

/** 벽 (방마다). 그림이 없으면 임시 벽·창문·문틀 */
function Walls({ W, H, camera }: { W: number; H: number; camera: RoomCamera }) {
  return (
    <>
      {/* 천장: 줌 아웃하면 방 위쪽 너머가 보인다. 벽색 위에 살짝 어둡게, 아래에 몰딩 한 줄 */}
      {ROOMS.map((r, i) => (
        <View
          key={`ceiling-${r.id}`}
          pointerEvents="none"
          style={[styles.ceiling, { left: i * W, top: -H, width: W + 1, height: H, backgroundColor: r.wallColor }]}>
          <View style={styles.ceilingShade} />
          <View style={styles.crown} />
        </View>
      ))}
      {ROOMS.map((r, i) =>
        r.images.wall ? (
          // 빈 곳을 잘라 낸 그림을 방 캔버스의 원래 자리에 놓는다
          <View key={r.id} pointerEvents="none" style={{ position: 'absolute', left: i * W, top: 0, width: W, height: H }}>
            <TrimmedImage art={r.images.wall} />
          </View>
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
                top={by(r.window.y) * H}
                width={r.window.w * W}
                height={bh(r.window.h) * H}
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
          { left: x - width * 0.1, top: top + height, width: width * 1.2, height: H * bh(0.02) },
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
  { x: 0.25, y: by(0.313), w: 0.2 },
  { x: 0.75, y: by(0.375), w: 0.14 },
  { x: 1.3, y: by(0.289), w: 0.24 },
  { x: 1.75, y: by(0.406), w: 0.16 },
  { x: 2.1, y: by(0.32), w: 0.2 },
  { x: 2.6, y: by(0.375), w: 0.18 },
  { x: -0.3, y: by(0.359), w: 0.2 },
  { x: 3.2, y: by(0.297), w: 0.22 },
];

/** 바닥 (방마다). 그림이 없으면 임시 바닥 */
function Floors({ W, H }: { W: number; H: number }) {
  return (
    <>
      {ROOMS.map((r, i) =>
        r.images.floor ? (
          // 빈 곳을 잘라 낸 그림을 방 캔버스의 원래 자리에 놓는다
          <View key={r.id} pointerEvents="none" style={{ position: 'absolute', left: i * W, top: 0, width: W, height: H }}>
            <TrimmedImage art={r.images.floor} />
          </View>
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
  /** 방 확대(두 손가락). 고양이 위에서 시작해도 확대되게 쓰다듬기와 동시에 받는다 */
  zoomGesture: PinchGesture;
  /** 고양이 발 위치 (긴 방 좌표). 방 화면이 카메라에 쓰려고 만들어 넘긴다 */
  fx: SharedValue<number>;
  fy: SharedValue<number>;
  cat: { furColor: string; pattern: string; patternColor?: string; bodyType?: string };
  mood: Mood;
  /** 캣타워·선반으로 올라가는 길 (밟고 가는 발판). null이면 내려온다 */
  perch: Point[] | null;
  /** 정해진 자리로 보낼 때 (밥 먹으러 갈 때). 없으면 타워 또는 돌아다니는 자리 */
  target: { x: number; y: number } | null;
  eating: boolean;
  /** 돌아다녀도 되는지 (잘 때·밥 먹을 때·타워 위에서는 false) */
  free: boolean;
  /** target에 도착했을 때 */
  onArrive?: () => void;
  /** 안 보이게 (책상 장면이 대신 고양이를 그릴 때) */
  hidden?: boolean;
  /** 명상 숨쉬기 */
  breathDrive?: SharedValue<number>;
  /** 기지개를 켜는 중 (포모도로 쉬는 시간) */
  stretching?: boolean;
  bubble: Bubble | null;
  onTap: () => void;
  onBehavior?: (b: Behavior) => void;
};

type Move = { gait: Gait; ms: number; id: number };
type Climb = { route: Point[]; i: number; down: boolean };

/** 발판 바로 아래 바닥 (오르기 전에 걸어가고, 내려와서 서는 자리) */
const floorBelow = (p: Point): Point => ({ x: p.x, y: CAT_SPOT.y });

function RoomCat({
  W,
  H,
  camera,
  insetTop,
  zoomGesture,
  fx,
  fy,
  cat,
  mood,
  perch,
  target,
  eating,
  free,
  bubble,
  onTap,
  onBehavior,
  onArrive,
  hidden = false,
  breathDrive,
  stretching = false,
}: RoomCatProps) {
  // 기지개: 가끔 몸을 가로로 쭉 늘인다
  const stretch = useSharedValue(0);
  useEffect(() => {
    if (!stretching) return;
    const { stretchMs, stretchHoldMs, stretchEveryMs } = ROOM_ACTIVITY;
    const ease = Easing.inOut(Easing.quad);
    stretch.set(
      withRepeat(
        withSequence(
          withDelay(stretchEveryMs, withTiming(1, { duration: stretchMs, easing: ease })),
          withDelay(stretchHoldMs, withTiming(0, { duration: stretchMs, easing: ease })),
        ),
        -1,
      ),
    );
    return () => {
      cancelAnimation(stretch);
      stretch.set(withTiming(0, { duration: 300 }));
    };
  }, [stretching, stretch]);
  /** 바닥에서 지금 가 있는(가는) 자리. 처음엔 가운데에서 주인을 바라본다 */
  const [home, setHome] = useState<Point>(CAT_HOME);
  const [move, setMove] = useState<Move | null>(null);
  /** 탭·쓰다듬기 뒤 이 시각까지는 그 자리에 머문다 */
  const [holdUntil, setHoldUntil] = useState(0);

  // 오르내리기: 발판을 하나씩 뛰어 오른다. i = -1은 첫 발판 아래 바닥 (먼저 걸어간다)
  const [climb, setClimb] = useState<Climb | null>(null);
  const routeKey = perch ? perch.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).join('|') : '';
  const [prevRouteKey, setPrevRouteKey] = useState(routeKey);
  if (prevRouteKey !== routeKey) {
    setPrevRouteKey(routeKey);
    if (perch) setClimb({ route: perch, i: -1, down: false });
    else if (climb) setClimb({ ...climb, down: true });
  }
  // 밥 먹기·책상처럼 정해진 자리로 불리면 오르내리기는 그만두고 바로 간다
  if (target && climb) setClimb(null);

  useEffect(() => {
    if (!climb) return;
    const last = climb.route.length - 1;
    if (!climb.down && climb.i >= last) return;
    // 바닥에서 첫 발판 아래까지는 걸어가니 거리만큼 기다린다
    const below = floorBelow(climb.route[0]);
    const walk = Math.hypot(below.x - fx.get(), below.y - fy.get());
    const moveMs = climb.i < 0 && !climb.down && walk > LONG_WALK ? walk * LONG_WALK_MS_PER_ROOM : CAT_PERCH.moveMs;
    const t = setTimeout(() => {
      if (!climb.down) setClimb({ ...climb, i: climb.i + 1 });
      else if (climb.i >= 0) setClimb({ ...climb, i: climb.i - 1 });
      else {
        setHome(below);
        setClimb(null);
      }
    }, moveMs + CAT_PERCH.stepPauseMs);
    return () => clearTimeout(t);
  }, [climb, fx, fy]);

  const towerSpot = climb && climb.i >= 0 ? climb.route[climb.i] : null;
  const climbSpot = climb ? (towerSpot ?? floorBelow(climb.route[0])) : null;

  const overridden = target !== null || climb !== null;
  const onArriveRef = useRef(onArrive);
  useEffect(() => {
    onArriveRef.current = onArrive;
  });
  const spot = target ?? climbSpot ?? home;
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

    // 그 밖(타워·밥그릇·책상·제자리): 한 번에 옮겨 간다. 멀면 걸어서 (거리만큼 오래)
    const dist = Math.hypot(spot.x - fx.get(), spot.y - fy.get());
    const far = dist > 0.005 || s.get() !== scale || Math.abs(dz.get() - depth) > 0.01;
    if (!far) {
      if (target) onArriveRef.current?.();
      return;
    }
    const longWalk = dist > LONG_WALK && s.get() === scale;
    const d = longWalk ? dist * LONG_WALK_MS_PER_ROOM : CAT_PERCH.moveMs;
    const ease = longWalk ? Easing.inOut(Easing.quad) : Easing.inOut(Easing.cubic);
    const arrive = target ? setTimeout(() => onArriveRef.current?.(), d) : undefined;
    if (longWalk) {
      const g = CAT_WANDER.gaits.walk;
      const dir = Math.sign(spot.x - fx.get()) || 1;
      fx.set(withTiming(spot.x, { duration: d, easing: ease }));
      fy.set(withTiming(spot.y, { duration: d, easing: ease }));
      dz.set(withTiming(depth, { duration: d, easing: ease }));
      step.set(
        withRepeat(
          withSequence(withTiming(1, { duration: g.stepMs / 2 }), withTiming(0, { duration: g.stepMs / 2 })),
          Math.max(1, Math.round(d / g.stepMs)),
        ),
      );
      lean.set(
        withSequence(
          withTiming(g.leanDeg * dir, { duration: 150 }),
          withTiming(g.leanDeg * dir, { duration: Math.max(0, d - 300) }),
          withTiming(0, { duration: 150 }),
        ),
      );
      return () => clearTimeout(arrive);
    }
    // 발판 사이·타워로는 크게 뛰어오른다
    const height = towerSpot || s.get() !== scale ? 1 : BOB_WALK;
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
    return () => clearTimeout(arrive);
    // target은 spot으로 이미 들어가 있다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spot.x, spot.y, scale, depth, move, overridden, fx, fy, s, dz, hop, step, lean]);

  // 정해진 자리(책상·명상·밥)에서 풀려나면 그 자리에서부터 다시 돌아다닌다
  const targetX = target?.x;
  const targetY = target?.y;
  const lastTarget = useRef<Point | null>(null);
  useEffect(() => {
    if (targetX !== undefined && targetY !== undefined) lastTarget.current = { x: targetX, y: targetY };
    else if (lastTarget.current) {
      setHome(lastTarget.current);
      lastTarget.current = null;
    }
  }, [targetX, targetY]);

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
        { scaleX: 1 + ROOM_ACTIVITY.stretchX * stretch.value },
        { scaleY: 1 - ROOM_ACTIVITY.stretchY * stretch.value },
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

  return (
    <>
      <Animated.View
        pointerEvents={hidden ? 'none' : 'auto'}
        style={[
          styles.cat,
          { width: size, height: size, transformOrigin: `50% ${CAT_FEET_Y * 100}%` },
          hidden && styles.hidden,
          style,
        ]}>
        <PettableCat
          furColor={cat.furColor}
          pattern={cat.pattern}
          patternColor={cat.patternColor}
          bodyType={cat.bodyType}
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
          simultaneousWith={zoomGesture}
          breathDrive={breathDrive}
          nodding={eating}
        />
      </Animated.View>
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
  perfHidden: { display: 'none' },
  ceiling: { position: 'absolute', justifyContent: 'flex-end' },
  ceilingShade: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(90,60,40,0.1)' },
  crown: { height: 10, backgroundColor: 'rgba(255,255,255,0.55)', borderTopWidth: 2, borderColor: 'rgba(90,60,40,0.18)' },
  hidden: { opacity: 0 },
  bowlMenu: { position: 'absolute', alignItems: 'center' },
  dim: { position: 'absolute', left: 0, top: 0, backgroundColor: '#14122A' },
  cushion: { position: 'absolute', borderRadius: 999, backgroundColor: '#8E7CD6', opacity: 0.85 },
  breathCircle: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(170,150,240,0.22)',
    borderWidth: 2,
    borderColor: 'rgba(200,185,255,0.5)',
  },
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
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  roomTabOn: { backgroundColor: 'rgba(59,42,34,0.85)' },
  roomTabText: { fontSize: 12, fontWeight: '700', color: '#6B5646' },
  roomTabTextOn: { color: '#fff' },
  findCat: {
    position: 'absolute',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(59,42,34,0.85)',
  },
  noReach: {
    position: 'absolute',
    bottom: '100%',
    alignSelf: 'center',
    marginBottom: 2,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(192,88,63,0.9)',
  },
  noReachText: { fontSize: 10, fontWeight: '800', color: '#fff' },
  findCatLeft: { left: 10, top: '45%' },
  findCatUp: { alignSelf: 'center' },
  findCatDown: { alignSelf: 'center', bottom: 96 },
  findCatRight: { right: 10, top: '45%' },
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
  tileCenter: { alignItems: 'center', justifyContent: 'center' },
  /** 러그 버튼: 이 점을 가운데로 */
  /** 러그 버튼 상자: 버튼과 Remove가 이 안에 들어가야 Android에서도 눌린다. 위쪽 버튼의 가운데가 그 점 */
  handleSpot: { position: 'absolute', width: 120, height: 72, marginLeft: -60, marginTop: -15, alignItems: 'center', gap: 6 },
  rugPill: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#E8964A',
  },
  rugPillActive: { backgroundColor: '#E8964A' },
  rugPillText: { fontSize: 13, fontWeight: '800', color: '#B4612A' },
  rugPillTextActive: { color: '#fff' },
  rugRemove: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#C0392B',
  },
  /** 가구를 고르면 나오는 메뉴 (돌리기 · 옮기기 · 빼기, 세로로) */
  menu: { position: 'absolute', gap: MENU.gap },
  menuRow: { height: MENU.row, paddingVertical: 0, justifyContent: 'center', alignItems: 'center' },
  rotate: { backgroundColor: '#5B7DB1' },
  move: { backgroundColor: '#5E9C6E' },
  remove: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#C0392B',
  },
  removeText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
