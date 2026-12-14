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

import type { Furniture, SlotKind } from '@/features/furniture/catalog';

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

export type RoomInfo = {
  id: RoomId;
  label: string;
  /**
   * 그림 (방 한 칸 크기 캔버스, 1000×1600 권장. 확대해도 선이 뭉개지지 않게 2000×3200이면 더 좋다).
   * wall: 벽 (창문 유리 부분은 투명하게 → 뒤로 하늘이 보인다), floor: 바닥 (벽 부분은 투명).
   * 넣으면 null을 require('@/assets/room/room_living_wall.png')처럼 바꾼다
   */
  images: { wall: Img; floor: Img };
  /** 그림이 없을 때 임시 색 */
  wallColor: string;
  floorColor: string;
  /** 임시 창문 (방 안 좌표). 그림이 없을 때만 쓴다 */
  window: { x: number; y: number; w: number; h: number } | null;
};

/** 왼쪽 → 오른쪽 순서 */
export const ROOMS: readonly RoomInfo[] = [
  {
    id: 'bedroom',
    label: 'Bedroom',
    images: { wall: null, floor: null },
    wallColor: '#EFE4F0',
    floorColor: '#D6B08A',
    window: { x: 0.3, y: by(0.297), w: 0.22, h: bh(0.172) },
  },
  {
    id: 'living',
    label: 'Living room',
    images: { wall: null, floor: null },
    wallColor: '#F6E9D7',
    floorColor: '#D9B48A',
    window: { x: 0.6, y: by(0.266), w: 0.3, h: bh(0.234) },
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    images: { wall: null, floor: null },
    wallColor: '#E3EEDF',
    floorColor: '#D2C2AA',
    window: { x: 0.12, y: by(0.281), w: 0.26, h: bh(0.188) },
  },
];

/** 하늘 그림 (창문 너머). 넣으면 긴 방 전체 너비 비율 그대로 늘여 그린다. 없으면 임시 하늘 */
export const SKY_IMAGE: Img = null;

/**
 * 앞쪽 소품: 화면에 가장 가까운 장식 (화분 등). 앞쪽이라 바닥보다 빨리 움직인다 (패럴랙스).
 * x·w는 긴 방 좌표, bottom은 소품 아래쪽 높이 (1보다 크면 아래가 화면 밖으로 잘린다)
 */
export const FOREGROUND_PROPS: readonly { x: number; bottom: number; w: number; image: Img }[] = [
  { x: 0.96, bottom: by(1.04), w: 0.2, image: null },
  { x: 2.06, bottom: by(1.06), w: 0.24, image: null },
];

export const ROOM_COUNT = ROOMS.length;
export const roomIndex = (id: RoomId) => ROOMS.findIndex((r) => r.id === id);
/** 처음 보이는 방 (밥그릇·쪽지가 있는 방) */
export const HOME_ROOM = roomIndex('living');
/** 바닥이 시작되는 높이 (벽과 바닥의 경계) */
export const FLOOR_TOP = by(0.703);

export type SlotId =
  | 'wall'
  | 'window'
  | 'rug'
  | 'floor_left'
  | 'floor_right'
  | 'bedroom_wall'
  | 'bedroom_floor'
  | 'kitchen_window'
  | 'kitchen_floor'
  | 'living_shelf_low'
  | 'living_shelf_high'
  | 'living_shelf_top'
  | 'bedroom_shelf_low'
  | 'bedroom_shelf_high'
  | 'kitchen_shelf_low'
  | 'kitchen_shelf_high';

export type RoomSlot = {
  label: string;
  room: RoomId;
  kind: SlotKind;
  /** 바닥 가운데 러그 자리 (납작한 가구만) */
  flat?: boolean;
  /** 슬롯 상자 (방 안 좌표): 왼쪽 위 (x, y)와 너비·높이. 가구는 상자 아래쪽 가운데에 맞춰 놓인다 */
  x: number;
  y: number;
  w: number;
  h: number;
};

/**
 * 높은 선반 자리. cx: 가운데 x (방 안 좌표), perchY: 고양이 발이 닿는 선반 윗면 높이 (아래쪽 방 기준, 음수 = 높은 벽).
 * 상자는 선반 위 고양이가 앉는 공간까지 포함한다 (누르기 쉽게). 선반 판은 상자 아래쪽에 그려진다
 */
const SHELF_BOX = { above: 0.075, below: 0.025 };
function shelfSlot(label: string, room: RoomId, cx: number, perchY: number, w: number): RoomSlot {
  return {
    label,
    room,
    kind: 'shelf',
    x: cx - w / 2,
    y: by(perchY - SHELF_BOX.above),
    w,
    h: bh(SHELF_BOX.above + SHELF_BOX.below),
  };
}

export const ROOM_SLOTS: Record<SlotId, RoomSlot> = {
  wall: { label: 'Wall', room: 'living', kind: 'wall', x: 0.1, y: by(0.297), w: 0.3, h: bh(0.156) },
  window: { label: 'Window', room: 'living', kind: 'window', x: 0.62, y: by(0.375), w: 0.26, h: bh(0.141) },
  rug: { label: 'Floor center', room: 'living', kind: 'floor', flat: true, x: 0.16, y: by(0.813), w: 0.68, h: bh(0.133) },
  floor_left: { label: 'Floor left', room: 'living', kind: 'floor', x: 0.02, y: by(0.531), w: 0.34, h: bh(0.359) },
  floor_right: { label: 'Floor right', room: 'living', kind: 'floor', x: 0.64, y: by(0.531), w: 0.34, h: bh(0.359) },
  bedroom_wall: { label: 'Bedroom wall', room: 'bedroom', kind: 'wall', x: 0.6, y: by(0.313), w: 0.3, h: bh(0.156) },
  bedroom_floor: { label: 'Bedroom floor', room: 'bedroom', kind: 'floor', x: 0.08, y: by(0.531), w: 0.36, h: bh(0.359) },
  kitchen_window: { label: 'Kitchen window', room: 'kitchen', kind: 'window', x: 0.12, y: by(0.391), w: 0.26, h: bh(0.125) },
  // 선반: 아래에서부터 이어져야 고양이가 올라간다 (캣타워 → 낮은 선반 → 높은 선반 …)
  living_shelf_low: shelfSlot('Living shelf', 'living', 0.5, 0.33, 0.2),
  living_shelf_high: shelfSlot('Living high shelf', 'living', 0.74, 0.078, 0.24),
  living_shelf_top: shelfSlot('Living top shelf', 'living', 0.4, -0.12, 0.36),
  bedroom_shelf_low: shelfSlot('Bedroom shelf', 'bedroom', 0.15, 0.33, 0.26),
  bedroom_shelf_high: shelfSlot('Bedroom high shelf', 'bedroom', 0.45, 0.078, 0.3),
  kitchen_shelf_low: shelfSlot('Kitchen shelf', 'kitchen', 0.55, 0.33, 0.22),
  kitchen_shelf_high: shelfSlot('Kitchen high shelf', 'kitchen', 0.3, 0.078, 0.26),
  kitchen_floor: { label: 'Kitchen floor', room: 'kitchen', kind: 'floor', x: 0.58, y: by(0.531), w: 0.36, h: bh(0.359) },
};

/** 그리는 순서 (뒤 → 앞). 고양이는 이 다음에 그린다 */
export const SLOT_DRAW_ORDER: readonly SlotId[] = [
  'living_shelf_top',
  'living_shelf_high',
  'living_shelf_low',
  'bedroom_shelf_high',
  'bedroom_shelf_low',
  'kitchen_shelf_high',
  'kitchen_shelf_low',
  'bedroom_wall',
  'wall',
  'window',
  'kitchen_window',
  'rug',
  'bedroom_floor',
  'floor_left',
  'floor_right',
  'kitchen_floor',
];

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

/**
 * 공부 책상 (긴 방 좌표, 침실 오른쪽): 책상 장면(StudyScene) 정사각형의 가운데 x, 아래쪽 y, 크기(방 너비 대비).
 * 공부를 시작하면 고양이가 여기로 와서 책상에 앉는다
 */
export const DESK_SPOT = { x: roomIndex('bedroom') + 0.66, y: by(0.92), size: 0.56 };
/** 책상에 앉으러 갈 때 고양이 발이 닿는 곳 (책상 바로 뒤) */
export const DESK_SEAT = { x: DESK_SPOT.x, y: by(0.86) };
/** 포모도로 쉬는 시간에 고양이가 기지개를 켜는 곳 (책상 왼쪽 옆) */
export const BREAK_SPOT = { x: DESK_SPOT.x - 0.34, y: by(0.9) };
/** 명상 자리 (긴 방 좌표, 거실 가운데): 고양이 발 위치 */
export const MEDITATE_SPOT = { x: HOME_ROOM + 0.5, y: by(0.86) };

/** 오늘의 쪽지가 놓이는 자리 (긴 방 좌표, 거실 가운데 기준, 방 너비 대비 크기) */
export const NOTE_SPOT = { x: HOME_ROOM + 0.8, y: by(0.953), w: 0.11 };
