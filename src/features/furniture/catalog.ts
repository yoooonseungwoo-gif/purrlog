import { art, type TrimmedArt } from '@/features/trimmed-art';

import { ECONOMY } from '@/config/economy';

/**
 * 가구가 놓이는 자리 종류: 바닥 칸(floor) · 벽 칸(wall). 선반(shelf)은 벽 칸에 놓이지만
 * 고양이가 올라앉으므로 바닥 층에 그린다
 */
export type SlotKind = 'floor' | 'wall' | 'shelf';

export type FurnitureId = keyof typeof ECONOMY.furniturePrice;

export type Furniture = {
  id: FurnitureId;
  name: string;
  slot: SlotKind;
  /** 바닥에 까는 납작한 가구 (러그). 바닥 가운데 슬롯에만 놓인다 */
  flat?: boolean;
  /** 그림. assets/furniture/full에 PNG를 넣고 scripts/trim-art.mjs를 돌린 뒤 null을 art(...)로 바꾼다 */
  image: TrimmedArt | null;
  /** 그림이 없을 때 임시 사각형 색 */
  placeholderColor: string;
  /** 슬롯 안에서 차지하는 크기 (슬롯 너비·높이 대비 비율, 아래쪽 가운데 정렬) */
  size: { w: number; h: number };
  /** 그림을 자리 크기에 맞게 늘여 그린다 (선반처럼 자리마다 너비가 다른 가구). 없으면 비율 유지 */
  stretch?: boolean;
  /** 캣타워·선반: 고양이가 앉는 자리 (가구 상자 안의 비율 위치, 고양이 발 위치) */
  perch?: { x: number; y: number };
  /** 바닥에서 차지하는 칸 수: 가로 w × 앞뒤 d (90도 돌리면 바뀐다). 없으면 1×1 */
  foot?: { w: number; d: number };
  /**
   * 옆모습 그림 (90도·270도로 돌렸을 때). 앞모습과 같은 캔버스 크기에 가운데 맞춰 그린다
   * (그래야 같은 상자에 넣었을 때 크기·바닥 높이가 앞모습과 같다). 없으면 앞모습을 좁혀 그린다
   */
  sideImage?: TrimmedArt | null;
};

/**
 * 가구 목록 (가게에 보이는 순서). 가격은 economy.ts에 있다.
 * 그림 파일 이름: furniture_<id>.png  예) assets/furniture/furniture_cat_cave.png
 * 그림을 넣으면 size를 그림 비율에 맞게, 캣타워는 perch를 앉는 판 위치에 맞게 고친다.
 */
export const FURNITURE: readonly Furniture[] = [
  // 밥그릇: 그림은 방의 밥그릇(FoodBowl)을 그대로 쓴다. 크기는 예전 거실 밥그릇과 같게 (중간 줄 기준)
  { id: 'food_bowl', name: 'Food Bowl', slot: 'floor', image: null, placeholderColor: '#5B8DB8', size: { w: 0.47, h: 0.125 } },
  { id: 'cushion', name: 'Cushion', slot: 'floor', image: art('furniture/furniture_cushion', require('@/assets/furniture/furniture_cushion.png')), sideImage: art('furniture/furniture_cushion_side', require('@/assets/furniture/furniture_cushion_side.png')), placeholderColor: '#F2A7B5', size: { w: 0.8, h: 0.22 } },
  { id: 'plant', name: 'Plant', slot: 'floor', image: art('furniture/furniture_plant', require('@/assets/furniture/furniture_plant.png')), placeholderColor: '#7FB77E', size: { w: 0.4, h: 0.6 } },
  { id: 'rug', name: 'Rug', slot: 'floor', flat: true, image: art('furniture/furniture_rug', require('@/assets/furniture/furniture_rug.png')), placeholderColor: '#C9A27E', size: { w: 1, h: 1 } },
  // 창문: 처음엔 방에 없다. 벽 칸 어디에나 건다
  { id: 'window', name: 'Window', slot: 'wall', image: art('furniture/furniture_window', require('@/assets/furniture/furniture_window.png')), placeholderColor: '#CFE8F5', size: { w: 0.9, h: 1.3 } },
  { id: 'curtain_window', name: 'Curtain Window', slot: 'wall', image: art('furniture/furniture_curtain_window', require('@/assets/furniture/furniture_curtain_window.png')), placeholderColor: '#E9B7C9', size: { w: 1.1, h: 1.35 } },
  { id: 'picture_frame', name: 'Picture Frame', slot: 'wall', image: art('furniture/furniture_picture_frame', require('@/assets/furniture/furniture_picture_frame.png')), placeholderColor: '#9DB4D3', size: { w: 0.8, h: 1 } },
  { id: 'scratcher', name: 'Scratcher', slot: 'floor', image: art('furniture/furniture_scratcher', require('@/assets/furniture/furniture_scratcher.png')), sideImage: art('furniture/furniture_scratcher_side', require('@/assets/furniture/furniture_scratcher_side.png')), placeholderColor: '#D8B26E', size: { w: 0.45, h: 0.55 } },
  { id: 'cat_cave', name: 'Cat Cave', slot: 'floor', image: art('furniture/furniture_cat_cave', require('@/assets/furniture/furniture_cat_cave.png')), sideImage: art('furniture/furniture_cat_cave_side', require('@/assets/furniture/furniture_cat_cave_side.png')), placeholderColor: '#A88BC7', size: { w: 0.85, h: 0.45 } },
  {
    id: 'small_cat_tower',
    name: 'Small Cat Tower',
    slot: 'floor',
    image: art('furniture/furniture_small_cat_tower', require('@/assets/furniture/furniture_small_cat_tower.png')), sideImage: art('furniture/furniture_small_cat_tower_side', require('@/assets/furniture/furniture_small_cat_tower_side.png')),
    placeholderColor: '#B98252',
    size: { w: 0.75, h: 0.7 },
    perch: { x: 0.5, y: 0.08 },
  },
  {
    id: 'big_cat_tower',
    name: 'Big Cat Tower',
    slot: 'floor',
    image: art('furniture/furniture_big_cat_tower', require('@/assets/furniture/furniture_big_cat_tower.png')), sideImage: art('furniture/furniture_big_cat_tower_side', require('@/assets/furniture/furniture_big_cat_tower_side.png')),
    placeholderColor: '#8C5A33',
    size: { w: 0.85, h: 1 },
    // 꼭대기 판이 오른쪽 기둥 위에 있다
    perch: { x: 0.7, y: 0.06 },
  },
  // 선반 자리용: 판(상자 아래쪽 25%) 윗면에 고양이가 앉는다. 판 아래는 받침
  {
    id: 'wall_shelf',
    name: 'Wall Shelf',
    slot: 'shelf',
    image: art('furniture/furniture_wall_shelf', require('@/assets/furniture/furniture_wall_shelf.png')),
    placeholderColor: '#C08A5B',
    size: { w: 0.75, h: 0.25 },
    stretch: true,
    perch: { x: 0.5, y: 0.08 },
  },
  {
    id: 'cat_walk',
    name: 'Cat Walk',
    slot: 'shelf',
    image: art('furniture/furniture_cat_walk', require('@/assets/furniture/furniture_cat_walk.png')),
    placeholderColor: '#9C6B45',
    size: { w: 1, h: 0.25 },
    stretch: true,
    perch: { x: 0.5, y: 0.1 },
  },
  // 사람이 쓰는 가구. 큰 가구는 자리보다 넓게 (size.w > 1) 그려진다
  { id: 'bed', name: 'Bed', slot: 'floor', foot: { w: 3, d: 2 }, image: art('furniture/furniture_bed', require('@/assets/furniture/furniture_bed.png')), sideImage: art('furniture/furniture_bed_side', require('@/assets/furniture/furniture_bed_side.png')), placeholderColor: '#9DB4D3', size: { w: 1.8, h: 0.72 } },
  { id: 'sofa', name: 'Sofa', slot: 'floor', foot: { w: 3, d: 1 }, image: art('furniture/furniture_sofa', require('@/assets/furniture/furniture_sofa.png')), sideImage: art('furniture/furniture_sofa_side', require('@/assets/furniture/furniture_sofa_side.png')), placeholderColor: '#7FA7A0', size: { w: 1.65, h: 0.54 } },
  { id: 'tv', name: 'TV', slot: 'floor', image: art('furniture/furniture_tv', require('@/assets/furniture/furniture_tv.png')), sideImage: art('furniture/furniture_tv_side', require('@/assets/furniture/furniture_tv_side.png')), placeholderColor: '#3B3F4A', size: { w: 1, h: 0.59 } },
  // 공부 책상: 공부할 때 고양이가 여기 앉는다. 그림은 공부 장면(StudyScene)의 책상을 그대로 쓴다. 처음에 하나 준다
  { id: 'desk', name: 'Desk', slot: 'floor', foot: { w: 3, d: 1 }, image: null, sideImage: art('furniture/furniture_desk_side', require('@/assets/furniture/furniture_desk_side.png')), placeholderColor: '#C08A5B', size: { w: 1.65, h: 0.97 } },
  { id: 'bookshelf', name: 'Bookshelf', slot: 'floor', image: art('furniture/furniture_bookshelf', require('@/assets/furniture/furniture_bookshelf.png')), sideImage: art('furniture/furniture_bookshelf_side', require('@/assets/furniture/furniture_bookshelf_side.png')), placeholderColor: '#B98252', size: { w: 0.76, h: 0.72 } },
  { id: 'floor_lamp', name: 'Floor Lamp', slot: 'floor', image: art('furniture/furniture_floor_lamp', require('@/assets/furniture/furniture_floor_lamp.png')), sideImage: art('furniture/furniture_floor_lamp', require('@/assets/furniture/furniture_floor_lamp.png')), placeholderColor: '#F6C94B', size: { w: 0.47, h: 0.83 } },
  { id: 'fridge', name: 'Fridge', slot: 'floor', image: art('furniture/furniture_fridge', require('@/assets/furniture/furniture_fridge.png')), sideImage: art('furniture/furniture_fridge_side', require('@/assets/furniture/furniture_fridge_side.png')), placeholderColor: '#E8EEF2', size: { w: 0.76, h: 0.86 } },
  { id: 'dining_table', name: 'Dining Table', slot: 'floor', foot: { w: 3, d: 2 }, image: art('furniture/furniture_dining_table', require('@/assets/furniture/furniture_dining_table.png')), sideImage: art('furniture/furniture_dining_table_side', require('@/assets/furniture/furniture_dining_table_side.png')), placeholderColor: '#B98252', size: { w: 1.47, h: 0.62 } },
  { id: 'wall_clock', name: 'Wall Clock', slot: 'wall', image: art('furniture/furniture_wall_clock', require('@/assets/furniture/furniture_wall_clock.png')), placeholderColor: '#FFFDF6', size: { w: 0.6, h: 0.72 } },
  { id: 'poster', name: 'Poster', slot: 'wall', image: art('furniture/furniture_poster', require('@/assets/furniture/furniture_poster.png')), placeholderColor: '#FCEFD8', size: { w: 0.6, h: 0.96 } },
];

export const furnitureById = (id: string): Furniture | undefined => FURNITURE.find((f) => f.id === id);

export const furniturePrice = (id: FurnitureId): number => ECONOMY.furniturePrice[id];

/** 가진 개수 (같은 가구를 여러 개 살 수 있다: 가진 목록에 같은 id가 여러 번 들어 있다) */
export const ownedCount = (owned: readonly string[], id: string): number => owned.filter((o) => o === id).length;

/** 방에 놓인 개수 */
export const placedCount = (placed: Partial<Record<string, string>>, id: string): number =>
  Object.values(placed).filter((p) => p === id).length;

export const SLOT_LABEL: Record<SlotKind, string> = {
  floor: 'Floor',
  wall: 'Wall',
  shelf: 'Wall shelf',
};
