/**
 * 방 배치 설정. 방 여러 개가 옆으로 이어진 "긴 방"이다.
 *
 * 좌표: 방 한 칸 너비가 1, 높이가 1인 비율 좌표 (왼쪽 위 0).
 * - 방 안 좌표: 그 방 그림 기준 (x 0~1). 슬롯·그림 작업은 이 좌표로 한다
 * - 긴 방 좌표: 왼쪽 방부터 x가 0~1, 1~2, 2~3 … (방 안 x + 방 번호)
 */
import type { ImageSource } from 'expo-image';

import type { Furniture, SlotKind } from '@/features/furniture/catalog';

type Img = ImageSource | number | null;

/**
 * 방 그림 한 칸의 세로/가로 비율 (1000×1600 그림이면 1.6).
 * 휴대폰 화면 높이를 채우도록 세로로 길다. 위쪽 벽 약 20%에는 화면 위 버튼(이름·포만감)이 겹쳐 뜬다
 */
export const ROOM_ASPECT = 1.6;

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
    window: { x: 0.3, y: 0.297, w: 0.22, h: 0.172 },
  },
  {
    id: 'living',
    label: 'Living room',
    images: { wall: null, floor: null },
    wallColor: '#F6E9D7',
    floorColor: '#D9B48A',
    window: { x: 0.6, y: 0.266, w: 0.3, h: 0.234 },
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    images: { wall: null, floor: null },
    wallColor: '#E3EEDF',
    floorColor: '#D2C2AA',
    window: { x: 0.12, y: 0.281, w: 0.26, h: 0.188 },
  },
];

/** 하늘 그림 (창문 너머). 넣으면 긴 방 전체 너비 비율 그대로 늘여 그린다. 없으면 임시 하늘 */
export const SKY_IMAGE: Img = null;

/**
 * 앞쪽 소품: 화면에 가장 가까운 장식 (화분 등). 앞쪽이라 바닥보다 빨리 움직인다 (패럴랙스).
 * x·w는 긴 방 좌표, bottom은 소품 아래쪽 높이 (1보다 크면 아래가 화면 밖으로 잘린다)
 */
export const FOREGROUND_PROPS: readonly { x: number; bottom: number; w: number; image: Img }[] = [
  { x: 0.96, bottom: 1.04, w: 0.2, image: null },
  { x: 2.06, bottom: 1.06, w: 0.24, image: null },
];

export const ROOM_COUNT = ROOMS.length;
export const roomIndex = (id: RoomId) => ROOMS.findIndex((r) => r.id === id);
/** 처음 보이는 방 (밥그릇·쪽지가 있는 방) */
export const HOME_ROOM = roomIndex('living');
/** 바닥이 시작되는 높이 (벽과 바닥의 경계) */
export const FLOOR_TOP = 0.703;

export type SlotId =
  | 'wall'
  | 'window'
  | 'rug'
  | 'floor_left'
  | 'floor_right'
  | 'bedroom_wall'
  | 'bedroom_floor'
  | 'kitchen_window'
  | 'kitchen_floor';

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

export const ROOM_SLOTS: Record<SlotId, RoomSlot> = {
  wall: { label: 'Wall', room: 'living', kind: 'wall', x: 0.1, y: 0.297, w: 0.3, h: 0.156 },
  window: { label: 'Window', room: 'living', kind: 'window', x: 0.62, y: 0.375, w: 0.26, h: 0.141 },
  rug: { label: 'Floor center', room: 'living', kind: 'floor', flat: true, x: 0.16, y: 0.813, w: 0.68, h: 0.133 },
  floor_left: { label: 'Floor left', room: 'living', kind: 'floor', x: 0.02, y: 0.531, w: 0.34, h: 0.359 },
  floor_right: { label: 'Floor right', room: 'living', kind: 'floor', x: 0.64, y: 0.531, w: 0.34, h: 0.359 },
  bedroom_wall: { label: 'Bedroom wall', room: 'bedroom', kind: 'wall', x: 0.6, y: 0.313, w: 0.3, h: 0.156 },
  bedroom_floor: { label: 'Bedroom floor', room: 'bedroom', kind: 'floor', x: 0.08, y: 0.531, w: 0.36, h: 0.359 },
  kitchen_window: { label: 'Kitchen window', room: 'kitchen', kind: 'window', x: 0.12, y: 0.391, w: 0.26, h: 0.125 },
  kitchen_floor: { label: 'Kitchen floor', room: 'kitchen', kind: 'floor', x: 0.58, y: 0.531, w: 0.36, h: 0.359 },
};

/** 그리는 순서 (뒤 → 앞). 고양이는 이 다음에 그린다 */
export const SLOT_DRAW_ORDER: readonly SlotId[] = [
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

/** 벽에 붙는 슬롯 (벽과 같이 움직인다). 나머지는 바닥과 같이 움직인다 */
export const isWallSlot = (slot: RoomSlot) => slot.kind === 'wall' || slot.kind === 'window';

/** 고양이 자리: 평소 위치(발 위치, 방 안 좌표)와 크기 (방 너비 대비) */
export const CAT_SPOT = { x: 0.5, y: 0.922, size: 0.52 };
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

/** 캣타워 위 고양이 발 위치 (긴 방 좌표). 캣타워가 아니면 null */
export function perchPoint(slot: RoomSlot, item: Furniture): { x: number; y: number } | null {
  if (!item.perch) return null;
  const b = itemBox(slot, item);
  return { x: b.x + item.perch.x * b.w, y: b.y + item.perch.y * b.h };
}

/** 밥그릇 자리 (긴 방 좌표, 거실): 아래쪽 가운데 기준점과 너비 (방 너비 대비) */
export const BOWL_SPOT = { x: HOME_ROOM + 0.22, y: 0.969, w: 0.16 };
/** 밥 먹을 때 고양이 발 위치: 밥그릇 바로 뒤 (그릇이 고양이 앞에 그려진다) */
export const EAT_SPOT = { x: HOME_ROOM + 0.23, y: 0.902 };

/** 오늘의 쪽지가 놓이는 자리 (긴 방 좌표, 거실 가운데 기준, 방 너비 대비 크기) */
export const NOTE_SPOT = { x: HOME_ROOM + 0.8, y: 0.953, w: 0.11 };
