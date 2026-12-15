/**
 * 방 배치 설정. 방 여러 개가 옆으로 이어진 "긴 방"이다.
 *
 * 좌표: 방 한 칸 너비가 1, 높이가 1인 비율 좌표 (왼쪽 위 0).
 * - 방 안 좌표: 그 방 그림 기준 (x 0~1). 슬롯·그림 작업은 이 좌표로 한다
 * - 긴 방 좌표: 왼쪽 방부터 x가 0~1, 1~2, 2~3 … (방 안 x + 방 번호)
 *
 * 방은 위로 길다: 화면 높이에 맞는 "아래쪽 방"(바닥·창문·가구) 위에 높은 벽(선반·캣워크 자리)이 더 있다.
 * 아래쪽 방 기준 숫자(0 = 아래쪽 방 맨 위, 1 = 바닥 끝, 음수 = 높은 벽)는 by()로 바꿔 쓴다
 */
import type { ImageSource } from 'expo-image';

import { furnitureById, type Furniture, type FurnitureId, type SlotKind } from '@/features/furniture/catalog';

type Img = ImageSource | number | null;

/**
 * 아래쪽 방(화면 높이에 맞는 부분)의 세로/가로 비율. 처음 화면에는 이만큼이 보인다.
 * 위쪽 벽 약 20%에는 화면 위 버튼(이름·포만감)이 겹쳐 뜬다
 */
export const BASE_ASPECT = 1.6;
/** 아래쪽 방 위에 더 있는 높은 벽 (아래쪽 방 높이 대비). 위로 끌면 보인다 */
export const UPPER = 0.5;
/**
 * 방 그림 한 칸 전체(높은 벽 포함)의 세로/가로 비율: 1.6 × 1.5 = 2.4 (1000×2400 그림).
 * 그림을 그릴 때는 위쪽 1/3이 높은 벽, 아래 2/3가 지금까지의 방이다
 */
export const ROOM_ASPECT = BASE_ASPECT * (1 + UPPER);
/** 아래쪽 방 기준 높이(y) → 방 전체 기준 높이 */
export const by = (y: number) => (UPPER + y) / (1 + UPPER);
/** 아래쪽 방 기준 길이(높이 차) → 방 전체 기준 길이 */
export const bh = (h: number) => h / (1 + UPPER);

export type RoomId = 'bedroom' | 'living' | 'kitchen';

/**
 * 가구 자리 설정 (방 안 좌표, 높이는 아래쪽 방 기준 숫자 그대로: 음수 = 높은 벽).
 * 상자 왼쪽 위 (x, y)와 너비·높이. 가구는 상자 아래쪽 가운데에 맞춰 놓인다
 */
type SlotDef = {
  label: string;
  kind: SlotKind;
  /** 바닥 가운데 러그 자리 (납작한 가구만) */
  flat?: boolean;
  /** 화면에 가까운 자리: 고양이보다 앞에 그린다 */
  front?: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
};

/**
 * 높은 선반 자리. cx: 가운데 x, perchY: 고양이 발이 닿는 선반 윗면 높이 (아래쪽 방 기준, 음수 = 높은 벽).
 * 상자는 선반 위 고양이가 앉는 공간까지 포함한다 (누르기 쉽게). 선반 판은 상자 아래쪽에 그려진다.
 * 아래에서부터 이어져야 고양이가 올라간다 (캣타워 → 낮은 선반 → 높은 선반 …)
 */
const SHELF_BOX = { above: 0.075, below: 0.025 };
const shelf = (label: string, cx: number, perchY: number, w: number): SlotDef => ({
  label,
  kind: 'shelf',
  x: cx - w / 2,
  y: perchY - SHELF_BOX.above,
  w,
  h: SHELF_BOX.above + SHELF_BOX.below,
});

/**
 * 바닥 자리. cx: 가운데 x, bottom: 가구가 닿는 바닥 높이 (아래쪽 방 기준).
 * 멀수록 작게: 벽에 붙은 자리 0.8 → 방 중간 1 → 화면에 가까운 자리 1.15.
 * 모든 바닥 자리가 같은 기본 상자를 쓰므로 같은 가구는 어느 자리에서나 같은 크기다 (원근만 다르다)
 */
const FLOOR_BOX = { w: 0.34, h: 0.359 };
export const DEPTH = {
  back: { bottom: 0.76, scale: 0.8 },
  middle: { bottom: 0.89, scale: 1 },
  front: { bottom: 1, scale: 1.15 },
};
const floor = (label: string, cx: number, depth: keyof typeof DEPTH): SlotDef => {
  const { bottom, scale } = DEPTH[depth];
  const w = FLOOR_BOX.w * scale;
  const h = FLOOR_BOX.h * scale;
  return {
    label,
    kind: 'floor',
    front: depth === 'front',
    x: cx - w / 2,
    y: bottom - h,
    w,
    h,
  };
};

/** 벽에 거는 자리. cx: 가운데 x, top: 위쪽 높이 (아래쪽 방 기준, 음수 = 높은 벽) */
const WALL_BOX = { w: 0.3, h: 0.156 };
const wallHang = (label: string, cx: number, top: number): SlotDef => ({
  label,
  kind: 'wall',
  x: cx - WALL_BOX.w / 2,
  y: top,
  w: WALL_BOX.w,
  h: WALL_BOX.h,
});

/** 방을 여는 조건. 지금은 모든 방이 처음부터 열려 있다 (나중에 친밀도·Treats로 여는 방에 쓴다) */
export type RoomUnlock = { kind: 'start' } | { kind: 'bond'; level: number } | { kind: 'treats'; price: number };

/**
 * 방 하나의 설정. 새 방은 그림 2장(벽·바닥)과 이 설정 한 덩어리로 추가한다.
 * 저장할 때 자리 이름은 '방 id:자리 id' (예: 'living:window')
 */
export type RoomInfo = {
  id: RoomId;
  label: string;
  /**
   * 그림 (방 한 칸 전체 크기 캔버스 1000×2400, 위쪽 1/3이 높은 벽).
   * wall: 벽 (창문 유리 부분은 투명하게 → 뒤로 하늘이 보인다, 바닥 부분도 투명), floor: 바닥 (벽 부분은 투명).
   * 파일 이름: assets/room/room_<방 id>_wall.png, room_<방 id>_floor.png
   */
  images: { wall: Img; floor: Img };
  /** 그림이 없을 때 임시 색 */
  wallColor: string;
  floorColor: string;
  /** 창문 (방 안 좌표, 아래쪽 방 기준 높이). 그림이 없을 때 임시 창문을 그린다 */
  window: { x: number; y: number; w: number; h: number } | null;
  unlock: RoomUnlock;
  /** 가구 자리: 자리 id → 설정 */
  slots: Record<string, SlotDef>;
};

/** 방 목록 (왼쪽 → 오른쪽 순서) */
export const ROOMS: readonly RoomInfo[] = [
  {
    id: 'bedroom',
    label: 'Bedroom',
    images: {
      wall: require('@/assets/room/room_bedroom_wall.png'),
      floor: require('@/assets/room/room_bedroom_floor.png'),
    },
    wallColor: '#EFE4F0',
    floorColor: '#D6B08A',
    window: { x: 0.3, y: 0.297, w: 0.22, h: 0.172 },
    unlock: { kind: 'start' },
    slots: {
      wall: wallHang('Bedroom wall', 0.75, 0.313),
      wall_high: wallHang('Bedroom high wall', 0.8, 0.03),
      wall_top: wallHang('Bedroom top wall', 0.2, -0.3),
      back: floor('Bedroom by the wall', 0.25, 'back'),
      back_right: floor('Bedroom by the wall right', 0.74, 'back'),
      floor: floor('Bedroom floor', 0.22, 'middle'),
      // 처음 주는 공부 책상 자리
      floor_right: floor('Bedroom floor right', 0.7, 'middle'),
      front: floor('Bedroom front', 0.45, 'front'),
      shelf_low: shelf('Bedroom shelf', 0.12, 0.33, 0.2),
      shelf_high: shelf('Bedroom high shelf', 0.45, 0.078, 0.3),
    },
  },
  {
    id: 'living',
    label: 'Living room',
    images: {
      wall: require('@/assets/room/room_living_wall.png'),
      floor: require('@/assets/room/room_living_floor.png'),
    },
    wallColor: '#F6E9D7',
    floorColor: '#D9B48A',
    window: { x: 0.6, y: 0.266, w: 0.3, h: 0.234 },
    unlock: { kind: 'start' },
    slots: {
      wall: wallHang('Wall', 0.25, 0.297),
      wall_high: wallHang('High wall', 0.17, 0.03),
      wall_top: wallHang('Top wall', 0.8, -0.3),
      window: {
        label: 'Window',
        kind: 'window',
        x: 0.62,
        y: 0.375,
        w: 0.26,
        h: 0.141,
      },
      rug: {
        label: 'Floor center',
        kind: 'floor',
        flat: true,
        x: 0.16,
        y: 0.813,
        w: 0.68,
        h: 0.133,
      },
      back: floor('By the wall', 0.5, 'back'),
      floor_left: floor('Floor left', 0.19, 'middle'),
      floor_right: floor('Floor right', 0.81, 'middle'),
      front: floor('Front right', 0.66, 'front'),
      shelf_low: shelf('Living shelf', 0.5, 0.33, 0.2),
      shelf_high: shelf('Living high shelf', 0.74, 0.078, 0.24),
      shelf_top: shelf('Living top shelf', 0.4, -0.12, 0.36),
    },
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    images: {
      wall: require('@/assets/room/room_kitchen_wall.png'),
      floor: require('@/assets/room/room_kitchen_floor.png'),
    },
    wallColor: '#E3EEDF',
    floorColor: '#D2C2AA',
    window: { x: 0.12, y: 0.281, w: 0.26, h: 0.188 },
    unlock: { kind: 'start' },
    slots: {
      window: {
        label: 'Kitchen window',
        kind: 'window',
        x: 0.12,
        y: 0.391,
        w: 0.26,
        h: 0.125,
      },
      wall: wallHang('Kitchen wall', 0.82, 0.3),
      wall_high: wallHang('Kitchen high wall', 0.75, -0.05),
      back: floor('Kitchen by the wall', 0.45, 'back'),
      floor_left: floor('Kitchen floor left', 0.22, 'middle'),
      floor: floor('Kitchen floor', 0.76, 'middle'),
      front: floor('Kitchen front', 0.5, 'front'),
      shelf_low: shelf('Kitchen shelf', 0.55, 0.33, 0.22),
      shelf_high: shelf('Kitchen high shelf', 0.3, 0.078, 0.26),
    },
  },
];

/** 하늘 그림 (창문 너머). 넣으면 긴 방 전체 너비 비율 그대로 늘여 그린다. 없으면 임시 하늘 */
export const SKY_IMAGE: Img = null;

/**
 * 앞쪽 소품: 화면에 가장 가까운 장식 (화분 등). 앞쪽이라 바닥보다 빨리 움직인다 (패럴랙스).
 * x·w는 긴 방 좌표, bottom은 소품 아래쪽 높이 (1보다 크면 아래가 화면 밖으로 잘린다)
 */
export const FOREGROUND_PROPS: readonly {
  x: number;
  bottom: number;
  w: number;
  image: Img;
}[] = [
  { x: 0.96, bottom: by(1.04), w: 0.2, image: null },
  { x: 2.06, bottom: by(1.06), w: 0.24, image: null },
];

export const ROOM_COUNT = ROOMS.length;
export const roomIndex = (id: RoomId) => ROOMS.findIndex((r) => r.id === id);
/** 처음 보이는 방 (밥그릇·쪽지가 있는 방) */
export const HOME_ROOM = roomIndex('living');
/** 바닥이 시작되는 높이 (벽과 바닥의 경계) */
export const FLOOR_TOP = by(0.703);

/** 저장되는 자리 이름: '방 id:자리 id' (예: 'living:window') */
export type SlotId = `${RoomId}:${string}`;

/** 자리 (방 전체 기준 좌표로 바꾼 것) */
export type RoomSlot = {
  label: string;
  room: RoomId;
  kind: SlotKind;
  flat?: boolean;
  /** 화면에 가까운 자리: 고양이보다 앞에 그린다 */
  front?: boolean;
  /** 슬롯 상자 (방 안 좌표, 방 전체 높이 기준): 왼쪽 위 (x, y)와 너비·높이 */
  x: number;
  y: number;
  w: number;
  h: number;
};

export const slotIdOf = (room: RoomId, slot: string): SlotId => `${room}:${slot}`;

/** 모든 방의 자리 (설정에서 만든다) */
export const ROOM_SLOTS: Record<SlotId, RoomSlot> = Object.fromEntries(
  ROOMS.flatMap((r) =>
    Object.entries(r.slots).map(([id, d]) => [
      slotIdOf(r.id, id),
      {
        label: d.label,
        room: r.id,
        kind: d.kind,
        flat: d.flat,
        front: d.front,
        x: d.x,
        y: by(d.y),
        w: d.w,
        h: bh(d.h),
      },
    ]),
  ),
);

export const isSlotId = (id: string): id is SlotId => id in ROOM_SLOTS;

/**
 * 그리는 순서 (뒤 → 앞): 선반(높은 것부터) → 벽·창가 → 러그 → 바닥 가구(안쪽부터, 왼쪽부터).
 * 고양이는 바닥 가구 다음에, 앞쪽 자리(front)는 고양이 다음에 그린다
 */
const drawRank = (s: RoomSlot) =>
  s.kind === 'shelf' ? 0 : s.kind === 'wall' || s.kind === 'window' ? 1 : s.flat ? 2 : s.front ? 4 : 3;
export const SLOT_DRAW_ORDER: readonly SlotId[] = (Object.keys(ROOM_SLOTS) as SlotId[]).sort((a, b) => {
  const A = ROOM_SLOTS[a];
  const B = ROOM_SLOTS[b];
  const ax = roomIndex(A.room) + A.x;
  const bx = roomIndex(B.room) + B.x;
  return (
    drawRank(A) - drawRank(B) ||
    (drawRank(A) <= 1 ? 0 : A.y + A.h - (B.y + B.h)) ||
    (drawRank(A) === 0 ? A.y - B.y : 0) ||
    ax - bx
  );
});

/**
 * 벽에 붙는 슬롯 (벽과 같이 움직인다). 나머지는 바닥과 같이 움직인다.
 * 선반은 고양이가 올라앉으므로 고양이와 같은 바닥 층에 그린다 (벽보다 살짝 앞으로 튀어나온 선반)
 */
export const isWallSlot = (slot: RoomSlot) => slot.kind === 'wall' || slot.kind === 'window';

/** 고양이 자리: 평소 위치(발 위치, 방 안 좌표)와 크기 (방 너비 대비) */
export const CAT_SPOT = { x: 0.5, y: by(0.922), size: 0.52 };
/** 처음 고양이가 앉아 있는 자리 (긴 방 좌표) */
export const CAT_HOME = { x: HOME_ROOM + CAT_SPOT.x, y: CAT_SPOT.y };
/** 캣타워 위에 앉을 때 크기 (방 너비 대비) */
export const CAT_PERCH_SIZE = 0.3;

export function fitsSlot(item: Furniture, slot: RoomSlot): boolean {
  return item.slot === slot.kind && !!item.flat === !!slot.flat;
}

export type Box = { x: number; y: number; w: number; h: number };

/** 슬롯 상자 (긴 방 좌표) */
export function slotBox(slot: RoomSlot): Box {
  return { x: roomIndex(slot.room) + slot.x, y: slot.y, w: slot.w, h: slot.h };
}

/** 슬롯 안에서 가구가 차지하는 상자 (긴 방 좌표, 아래쪽 가운데 정렬) */
export function itemBox(slot: RoomSlot, item: Furniture): Box {
  const b = slotBox(slot);
  const w = b.w * item.size.w;
  const h = b.h * item.size.h;
  return { x: b.x + (b.w - w) / 2, y: b.y + b.h - h, w, h };
}

/** 캣타워·선반 위 고양이 발 위치 (긴 방 좌표). 올라앉을 수 없는 가구면 null */
export function perchPoint(slot: RoomSlot, item: Furniture): { x: number; y: number } | null {
  if (!item.perch) return null;
  const b = itemBox(slot, item);
  return { x: b.x + item.perch.x * b.w, y: b.y + item.perch.y * b.h };
}

/** 밥그릇 자리 (긴 방 좌표, 거실): 아래쪽 가운데 기준점과 너비 (방 너비 대비) */
export const BOWL_SPOT = { x: HOME_ROOM + 0.22, y: by(0.969), w: 0.16 };
/** 밥 먹을 때 고양이 발 위치: 밥그릇 바로 뒤 (그릇이 고양이 앞에 그려진다) */
export const EAT_SPOT = { x: HOME_ROOM + 0.23, y: by(0.902) };

/** 처음 책상을 놓아 주는 자리 */
export const STARTER_DESK_SLOT: SlotId = 'bedroom:floor_right';

/**
 * 공부 책상: 방에 놓인 Desk 가구 (여러 개면 왼쪽 방부터 첫 번째).
 * x·y: 책상 장면(StudyScene) 정사각형의 가운데 x와 아래쪽 y (긴 방 좌표), size: 크기 (방 너비 대비).
 * seat: 고양이가 앉으러 가는 곳 (책상 바로 뒤), rest: 포모도로 쉬는 시간에 기지개 켜는 곳 (책상 옆).
 * 책상이 하나도 없으면 slot은 null이고, 공부하는 동안만 침실 오른쪽에 책상이 나타난다
 */
export type StudyDesk = {
  slot: SlotId | null;
  x: number;
  y: number;
  size: number;
  seat: { x: number; y: number };
  rest: { x: number; y: number };
};
const FALLBACK_DESK = { x: roomIndex('bedroom') + 0.66, y: by(0.92), size: 0.56 };

export function studyDesk(placed: Partial<Record<SlotId, FurnitureId>>): StudyDesk {
  const slot = (Object.keys(ROOM_SLOTS) as SlotId[]).find((id) => placed[id] === 'desk') ?? null;
  const desk = furnitureById('desk');
  let spot = FALLBACK_DESK;
  if (slot && desk) {
    const box = itemBox(ROOM_SLOTS[slot], desk);
    spot = { x: box.x + box.w / 2, y: box.y + box.h, size: Math.min(box.w, box.h * ROOM_ASPECT) };
  }
  const k = spot.size / FALLBACK_DESK.size;
  // 기지개는 책상 옆 (같은 방 안쪽으로)
  const inRoom = spot.x - Math.floor(spot.x);
  const side = inRoom > 0.45 ? -0.34 : 0.34;
  return {
    slot,
    ...spot,
    seat: { x: spot.x, y: spot.y - bh(0.06) * k },
    rest: { x: spot.x + side * k, y: spot.y - bh(0.02) * k },
  };
}

/** 명상 자리 (긴 방 좌표, 거실 가운데): 고양이 발 위치 */
export const MEDITATE_SPOT = { x: HOME_ROOM + 0.5, y: by(0.86) };

/** 오늘의 쪽지가 놓이는 자리 (긴 방 좌표, 거실 가운데 기준, 방 너비 대비 크기) */
export const NOTE_SPOT = { x: HOME_ROOM + 0.8, y: by(0.953), w: 0.11 };
