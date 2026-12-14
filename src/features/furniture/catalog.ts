import type { ImageSource } from 'expo-image';

import { ECONOMY } from '@/config/economy';

/** 가구가 놓일 수 있는 자리 종류 (방에는 종류별로 정해진 슬롯이 있다) */
export type SlotKind = 'floor' | 'wall' | 'window';

export type FurnitureId = keyof typeof ECONOMY.furniturePrice;

export type Furniture = {
  id: FurnitureId;
  name: string;
  slot: SlotKind;
  /** 바닥에 까는 납작한 가구 (러그). 바닥 가운데 슬롯에만 놓인다 */
  flat?: boolean;
  /** 그림. assets/furniture에 PNG를 넣으면 null을 require(...)로 바꾼다 */
  image: ImageSource | number | null;
  /** 그림이 없을 때 임시 사각형 색 */
  placeholderColor: string;
  /** 슬롯 안에서 차지하는 크기 (슬롯 너비·높이 대비 비율, 아래쪽 가운데 정렬) */
  size: { w: number; h: number };
  /** 캣타워: 고양이가 앉는 자리 (가구 상자 안의 비율 위치, 고양이 발 위치) */
  perch?: { x: number; y: number };
};

/**
 * 가구 목록 (가게에 보이는 순서). 가격은 economy.ts에 있다.
 * 그림 파일 이름: furniture_<id>.png  예) assets/furniture/furniture_cat_cave.png
 * 그림을 넣으면 size를 그림 비율에 맞게, 캣타워는 perch를 앉는 판 위치에 맞게 고친다.
 */
export const FURNITURE: readonly Furniture[] = [
  { id: 'cushion', name: 'Cushion', slot: 'floor', image: null, placeholderColor: '#F2A7B5', size: { w: 0.8, h: 0.22 } },
  { id: 'plant', name: 'Plant', slot: 'window', image: null, placeholderColor: '#7FB77E', size: { w: 0.5, h: 1 } },
  { id: 'rug', name: 'Rug', slot: 'floor', flat: true, image: null, placeholderColor: '#C9A27E', size: { w: 1, h: 1 } },
  { id: 'picture_frame', name: 'Picture Frame', slot: 'wall', image: null, placeholderColor: '#9DB4D3', size: { w: 0.8, h: 1 } },
  { id: 'scratcher', name: 'Scratcher', slot: 'floor', image: null, placeholderColor: '#D8B26E', size: { w: 0.45, h: 0.55 } },
  { id: 'cat_cave', name: 'Cat Cave', slot: 'floor', image: null, placeholderColor: '#A88BC7', size: { w: 0.85, h: 0.45 } },
  {
    id: 'small_cat_tower',
    name: 'Small Cat Tower',
    slot: 'floor',
    image: null,
    placeholderColor: '#B98252',
    size: { w: 0.75, h: 0.7 },
    perch: { x: 0.5, y: 0.08 },
  },
  {
    id: 'big_cat_tower',
    name: 'Big Cat Tower',
    slot: 'floor',
    image: null,
    placeholderColor: '#8C5A33',
    size: { w: 0.85, h: 1 },
    perch: { x: 0.5, y: 0.06 },
  },
];

export const furnitureById = (id: string): Furniture | undefined => FURNITURE.find((f) => f.id === id);

export const furniturePrice = (id: FurnitureId): number => ECONOMY.furniturePrice[id];

export const SLOT_LABEL: Record<SlotKind, string> = {
  floor: 'Floor',
  wall: 'Wall',
  window: 'Window',
};
