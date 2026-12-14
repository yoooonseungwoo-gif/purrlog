/**
 * 방 배치 설정. 모든 위치는 방 배경 그림 기준 비율 좌표 (왼쪽 위 0, 오른쪽 아래 1).
 * 배경 PNG를 넣으면 ROOM_ASPECT와 슬롯 위치를 그림에 맞게 조정한다.
 */
import type { ImageSource } from 'expo-image';

import type { Furniture, SlotKind } from '@/features/furniture/catalog';

/** 배경 그림. assets/room/room_background.png를 넣으면 null을 require(...)로 바꾼다 */
export const ROOM_IMAGES: { background: ImageSource | number | null } = {
  background: null,
};

/** 배경 그림의 세로/가로 비율 (예: 1200×1500 그림이면 1.25) */
export const ROOM_ASPECT = 1.25;

export type SlotId = 'wall' | 'window' | 'rug' | 'floor_left' | 'floor_right';

export type RoomSlot = {
  label: string;
  kind: SlotKind;
  /** 바닥 가운데 러그 자리 (납작한 가구만) */
  flat?: boolean;
  /** 슬롯 상자: 왼쪽 위 (x, y)와 너비·높이. 가구는 상자 아래쪽 가운데에 맞춰 놓인다 */
  x: number;
  y: number;
  w: number;
  h: number;
};

export const ROOM_SLOTS: Record<SlotId, RoomSlot> = {
  wall: { label: 'Wall', kind: 'wall', x: 0.1, y: 0.1, w: 0.3, h: 0.2 },
  window: { label: 'Window', kind: 'window', x: 0.62, y: 0.2, w: 0.26, h: 0.18 },
  rug: { label: 'Floor center', kind: 'floor', flat: true, x: 0.16, y: 0.76, w: 0.68, h: 0.17 },
  floor_left: { label: 'Floor left', kind: 'floor', x: 0.02, y: 0.4, w: 0.34, h: 0.46 },
  floor_right: { label: 'Floor right', kind: 'floor', x: 0.64, y: 0.4, w: 0.34, h: 0.46 },
};

/** 그리는 순서 (뒤 → 앞). 고양이는 이 다음에 그린다 */
export const SLOT_DRAW_ORDER: readonly SlotId[] = ['wall', 'window', 'rug', 'floor_left', 'floor_right'];

/** 고양이 자리: 평소 위치(발 위치)와 크기 (방 너비 대비) */
export const CAT_SPOT = { x: 0.5, y: 0.9, size: 0.52 };
/** 캣타워 위에 앉을 때 크기 (방 너비 대비) */
export const CAT_PERCH_SIZE = 0.3;

export function fitsSlot(item: Furniture, slot: RoomSlot): boolean {
  return item.slot === slot.kind && !!item.flat === !!slot.flat;
}

export type Box = { x: number; y: number; w: number; h: number };

/** 슬롯 안에서 가구가 차지하는 상자 (아래쪽 가운데 정렬) */
export function itemBox(slot: RoomSlot, item: Furniture): Box {
  const w = slot.w * item.size.w;
  const h = slot.h * item.size.h;
  return { x: slot.x + (slot.w - w) / 2, y: slot.y + slot.h - h, w, h };
}

/** 캣타워 위 고양이 발 위치 (방 기준 비율). 캣타워가 아니면 null */
export function perchPoint(slot: RoomSlot, item: Furniture): { x: number; y: number } | null {
  if (!item.perch) return null;
  const b = itemBox(slot, item);
  return { x: b.x + item.perch.x * b.w, y: b.y + item.perch.y * b.h };
}

/** 밥그릇 자리: 아래쪽 가운데 기준점과 너비 (방 너비 대비) */
export const BOWL_SPOT = { x: 0.22, y: 0.96, w: 0.16 };
/** 밥 먹을 때 고양이 발 위치: 밥그릇 바로 뒤 (그릇이 고양이 앞에 그려진다) */
export const EAT_SPOT = { x: 0.23, y: 0.875 };

/** 오늘의 쪽지가 놓이는 자리 (가운데, 방 너비 대비 크기) */
export const NOTE_SPOT = { x: 0.8, y: 0.94, w: 0.11 };
