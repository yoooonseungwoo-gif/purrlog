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

import { art, type TrimmedArt } from '@/features/trimmed-art';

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

/** 고양이 자리: 평소 위치(발 위치, 방 안 좌표)와 크기 (방 너비 대비) */
export const CAT_SPOT = { x: 0.5, y: by(0.922), size: 0.52 };

/** 침실 창문 (방 안 좌표, 아래쪽 방 기준 높이). 원근의 기준 크기로도 쓴다 */
const BEDROOM_WINDOW = { x: 0.3, y: 0.297, w: 0.22, h: 0.172 };

// ───────────────────────────────────────────────
// 원근: 가까이 올수록 크게, 발도 아래쪽에 보인다 (고양이와 바닥 가구가 같이 쓴다)
// ───────────────────────────────────────────────
/** 고양이 그림(정사각형) 중 실제 몸 높이 비율: 귀 끝 ~2%부터 발 92%까지 */
const CAT_BODY_RATIO = 0.9;
/** 가장 멀리(벽 쪽) 갔을 때 고양이 키 = 침실 창문 높이의 이만큼 */
const FAR_CAT_IN_WINDOWS = 1.5;

export const PERSPECTIVE = {
  /** 가운데 자리보다 앞(화면 쪽): 아주 멀리(크기 0)일 때 발이 닿는 높이. 다가올수록 빠르게 커진다 */
  horizonY: by(0.734),
  /** 크기 1(가운데 자리)일 때 발이 horizonY보다 이만큼 아래 → 발이 CAT_SPOT.y에 온다 */
  feetPerDepth: CAT_SPOT.y - by(0.734),
  /**
   * 가운데 자리보다 뒤(벽 쪽): 크기가 천천히 줄어 farY에서 farDepth가 된다.
   * farDepth: 그때 고양이 키가 침실 창문의 FAR_CAT_IN_WINDOWS배
   */
  farY: by(0.74),
  farDepth: (FAR_CAT_IN_WINDOWS * bh(BEDROOM_WINDOW.h) * ROOM_ASPECT) / (CAT_BODY_RATIO * CAT_SPOT.size),
} as const;

const backSlope = (1 - PERSPECTIVE.farDepth) / (CAT_SPOT.y - PERSPECTIVE.farY);

/** 크기(깊이) → 발 높이 (방 전체 기준) */
export const feetYAt = (depth: number) =>
  depth >= 1
    ? PERSPECTIVE.horizonY + depth * PERSPECTIVE.feetPerDepth
    : CAT_SPOT.y - (1 - depth) / backSlope;
/** 발 높이 (방 전체 기준) → 크기(깊이). 1 = 가운데 자리 크기 */
export const depthAt = (y: number) =>
  y >= CAT_SPOT.y
    ? (y - PERSPECTIVE.horizonY) / PERSPECTIVE.feetPerDepth
    : Math.max(0.1, 1 - (CAT_SPOT.y - y) * backSlope);
// ───────────────────────────────────────────────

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
  /** 바닥 3×3 칸: 꾸미기 때 바닥에 눕혀 보이는 타일 (방 안 x, 아래쪽 방 기준 y). 칸끼리 겹치지 않는다 */
  tile?: readonly { x: number; y: number }[];
  /** 러그 자리: 꾸미기 때 누르는 버튼 위치 (타일 경계가 만나는 곳, 타일의 +와 겹치지 않게) */
  handle?: { x: number; y: number };
};

/**
 * 벽 칸에 놓인 선반의 상자: 선반 위 고양이가 앉는 공간(above)과 판 아래(below). 칸 아래쪽에 붙는다.
 * 아래에서부터 이어져야 고양이가 올라간다 (캣타워 → 낮은 선반 → 높은 선반 …)
 */
const SHELF_BOX = { above: 0.075, below: 0.025 };

/** 바닥이 시작되는 높이 (아래쪽 방 기준). 벽과 바닥의 경계 */
const FLOOR_TOP_BASE = 0.703;

/**
 * 바닥 자리. cx: 가운데 x, bottom: 가구가 닿는 바닥 높이 (아래쪽 방 기준).
 * 모든 바닥 자리가 같은 기본 상자를 쓰므로 같은 가구는 어느 자리에서나 같은 크기다 (원근만 다르다)
 */
const FLOOR_BOX = { w: 0.34, h: 0.359 };

/**
 * 바닥 4×4 칸: 줄 r0(벽 쪽) ~ r3(화면 쪽) × 칸 c0(왼쪽) ~ c3(오른쪽).
 * 자리 id는 'r<줄>_c<칸>' (예: r0_c1 = 벽 쪽 왼쪽에서 둘째 칸). 세 방 모두 같은 칸을 쓴다.
 * 꾸미기 때는 바닥에 눕힌 타일로 보인다: 안쪽일수록 좁아지는 사다리꼴 격자 (원근)
 */
export const FLOOR_GRID = {
  rows: 4,
  cols: 4,
  /** 줄 높이 비율 (벽 쪽 → 화면 쪽). 가까울수록 두껍게 (원근) */
  rowWeights: [0.85, 0.95, 1.05, 1.15],
  /** 격자 절반 너비 (방 너비 대비): 맨 안쪽 → 맨 앞 */
  halfTop: 0.42,
  halfBottom: 0.5,
  /** 타일 사이 틈 (방 너비 / 아래쪽 방 높이 대비) */
  gapX: 0.006,
  gapY: 0.004,
  /** 가구 아랫면: 줄 아래쪽 경계보다 이만큼 위 (맨 앞줄은 화면 끝) */
  bottomInset: 0.008,
  /** 화면 쪽 줄의 가구 크기 상한 (고양이 원근대로면 너무 커서 옆 칸을 다 덮는다) */
  maxScale: 1.15,
} as const;

/** 줄 경계 높이 (아래쪽 방 기준): rows + 1개 */
const ROW_EDGES = (() => {
  const total = FLOOR_GRID.rowWeights.reduce((a, b) => a + b, 0);
  const edges = [FLOOR_TOP_BASE];
  for (const w of FLOOR_GRID.rowWeights) edges.push(edges.at(-1)! + ((1 - FLOOR_TOP_BASE) * w) / total);
  edges[edges.length - 1] = 1;
  return edges;
})();
/** 줄마다 가구 아랫면 높이 (아래쪽 방 기준) */
const rowBottom = (r: number) => (r === FLOOR_GRID.rows - 1 ? 1 : ROW_EDGES[r + 1] - FLOOR_GRID.bottomInset);
/** 가구 크기 1 기준 높이: 예전 3×3의 가운데 줄 */
const MIDDLE_BOTTOM = 0.89;
/** 줄마다 가구 크기: 고양이 원근(depthAt)을 그대로 따른다. 화면 쪽은 maxScale까지만 */
const rowScale = (r: number) =>
  Math.min(FLOOR_GRID.maxScale, depthAt(by(rowBottom(r))) / depthAt(by(MIDDLE_BOTTOM)));

const floor = (label: string, cx: number, r: number): SlotDef => {
  const scale = rowScale(r);
  const w = FLOOR_BOX.w * scale;
  const h = FLOOR_BOX.h * scale;
  return {
    label,
    kind: 'floor',
    front: r === FLOOR_GRID.rows - 1,
    x: cx - w / 2,
    y: rowBottom(r) - h,
    w,
    h,
  };
};

/** 바닥 높이 y(아래쪽 방 기준)에서 격자의 절반 너비 */
const tileHalfAt = (y: number) =>
  FLOOR_GRID.halfTop + ((FLOOR_GRID.halfBottom - FLOOR_GRID.halfTop) * (y - FLOOR_TOP_BASE)) / (1 - FLOOR_TOP_BASE);
/** 칸 경계 (절반 너비 대비, -1 = 격자 왼쪽 끝) */
const colEdge = (c: number) => -1 + (2 * c) / FLOOR_GRID.cols;

export const gridSlotKey = (r: number, c: number) => `r${r}_c${c}`;

const floorGrid = (room: string): Record<string, SlotDef> => {
  const out: Record<string, SlotDef> = {};
  const { gapX: gx, gapY: gy } = FLOOR_GRID;
  const edge = (k: number, y: number) => 0.5 + k * tileHalfAt(y);
  for (let r = 0; r < FLOOR_GRID.rows; r++) {
    const top = ROW_EDGES[r];
    const bottom = ROW_EDGES[r + 1];
    for (let c = 0; c < FLOOR_GRID.cols; c++) {
      const a = colEdge(c);
      const b = colEdge(c + 1);
      // 가구는 타일 가운데 줄에 맞춰 놓인다 (안쪽일수록 가운데로 모인다)
      const def = floor(`${room} row ${r + 1} spot ${c + 1}`, edge((a + b) / 2, rowBottom(r)), r);
      const tile = [
        { x: edge(a, top) + gx, y: top + gy },
        { x: edge(b, top) - gx, y: top + gy },
        { x: edge(b, bottom) - gx, y: bottom - gy },
        { x: edge(a, bottom) + gx, y: bottom - gy },
      ];
      out[gridSlotKey(r, c)] = { ...def, tile };
    }
  }
  return out;
};
/** 러그 버튼 자리: 맨 앞줄 위 경계와 오른쪽 두 칸 사이 경계가 만나는 곳 */
const RUG_HANDLE = { x: 0.5 + colEdge(3) * tileHalfAt(ROW_EDGES[3]), y: ROW_EDGES[3] };

/**
 * 벽 칸: 방마다 가로 3칸 × 세로 6줄. 자리 id는 'w<줄>_c<칸>' (w0 = 맨 위).
 * 액자·시계·포스터·창문 같은 벽 가구와 선반(고양이가 올라앉는다)을 아무 칸에나 놓는다.
 * 상자는 칸 가운데 아래쪽에 붙고, 칸끼리 겹치지 않는다
 */
export const WALL_GRID = {
  rows: 6,
  cols: 3,
  /** 맨 위 줄 위쪽과 맨 아래 줄 아래쪽 높이 (아래쪽 방 기준, 음수 = 높은 벽) */
  top: -0.44,
  bottom: 0.69,
  /** 칸 안 상자 크기 (방 너비 / 아래쪽 방 높이 대비) */
  box: { w: 0.3, h: 0.156 },
} as const;
const wallGrid = (room: string): Record<string, SlotDef> => {
  const out: Record<string, SlotDef> = {};
  const rowH = (WALL_GRID.bottom - WALL_GRID.top) / WALL_GRID.rows;
  const { w, h } = WALL_GRID.box;
  for (let r = 0; r < WALL_GRID.rows; r++) {
    // 상자 아래쪽을 칸 아래쪽에서 칸 높이의 1/12만큼 띄운다
    const bottom = WALL_GRID.top + rowH * (r + 1) - rowH / 12;
    for (let c = 0; c < WALL_GRID.cols; c++) {
      const cx = (c + 0.5) / WALL_GRID.cols;
      out[`w${r}_c${c}`] = { label: `${room} wall row ${r + 1} spot ${c + 1}`, kind: 'wall', x: cx - w / 2, y: bottom - h, w, h };
    }
  }
  return out;
};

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
   * 파일 이름: assets/room/full/room_<방 id>_wall.png, room_<방 id>_floor.png (scripts/trim-art.mjs로 빈 곳을 잘라 쓴다)
   */
  images: { wall: TrimmedArt | null; floor: TrimmedArt | null };
  /** 그림이 없을 때 임시 색 */
  wallColor: string;
  floorColor: string;
  /** 벽 그림이 없을 때 그리는 임시 창문 (방 안 좌표, 아래쪽 방 기준 높이). 창문은 이제 가구라서 모두 null */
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
      wall: art('room/room_bedroom_wall', require('@/assets/room/room_bedroom_wall.png')),
      floor: art('room/room_bedroom_floor', require('@/assets/room/room_bedroom_floor.png')),
    },
    wallColor: '#EFE4F0',
    floorColor: '#D6B08A',
    window: null,
    unlock: { kind: 'start' },
    slots: {
      ...wallGrid('Bedroom'),
      ...floorGrid('Bedroom'),
    },
  },
  {
    id: 'living',
    label: 'Living room',
    images: {
      wall: art('room/room_living_wall', require('@/assets/room/room_living_wall.png')),
      floor: art('room/room_living_floor', require('@/assets/room/room_living_floor.png')),
    },
    wallColor: '#F6E9D7',
    floorColor: '#D9B48A',
    window: null,
    unlock: { kind: 'start' },
    slots: {
      ...wallGrid('Living'),
      rug: {
        label: 'Floor center',
        kind: 'floor',
        flat: true,
        x: 0.16,
        y: 0.813,
        w: 0.68,
        h: 0.133,
        handle: RUG_HANDLE,
      },
      ...floorGrid('Living'),
    },
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    images: {
      wall: art('room/room_kitchen_wall', require('@/assets/room/room_kitchen_wall.png')),
      floor: art('room/room_kitchen_floor', require('@/assets/room/room_kitchen_floor.png')),
    },
    wallColor: '#E3EEDF',
    floorColor: '#D2C2AA',
    window: null,
    unlock: { kind: 'start' },
    slots: {
      ...wallGrid('Kitchen'),
      ...floorGrid('Kitchen'),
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
export const FLOOR_TOP = by(FLOOR_TOP_BASE);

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
  /** 바닥 칸 타일 (방 안 x, 방 전체 높이 기준 y) */
  tile?: readonly { x: number; y: number }[];
  /** 러그 자리 버튼 위치 (방 안 x, 방 전체 높이 기준 y) */
  handle?: { x: number; y: number };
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
        tile: d.tile?.map((p) => ({ x: p.x, y: by(p.y) })),
        handle: d.handle && { x: d.handle.x, y: by(d.handle.y) },
      },
    ]),
  ),
);

export const isSlotId = (id: string): id is SlotId => id in ROOM_SLOTS;

/**
 * 그리는 순서 (뒤 → 앞): 선반(높은 것부터) → 벽·창가 → 러그 → 바닥 가구(안쪽부터, 왼쪽부터).
 * 고양이는 바닥 가구 다음에, 앞쪽 자리(front)는 고양이 다음에 그린다
 */
const drawRank = (s: RoomSlot) => (s.kind === 'wall' ? 1 : s.flat ? 2 : s.front ? 4 : 3);
export const SLOT_DRAW_ORDER: readonly SlotId[] = (Object.keys(ROOM_SLOTS) as SlotId[]).sort((a, b) => {
  const A = ROOM_SLOTS[a];
  const B = ROOM_SLOTS[b];
  const ax = roomIndex(A.room) + A.x;
  const bx = roomIndex(B.room) + B.x;
  return (
    drawRank(A) - drawRank(B) ||
    (drawRank(A) <= 1 ? 0 : A.y + A.h - (B.y + B.h)) ||
    // 벽 칸: 위쪽 줄부터 (선반은 높은 것부터 그린다)
    (drawRank(A) === 1 ? A.y - B.y : 0) ||
    ax - bx
  );
});

/**
 * 벽에 붙는 슬롯 (벽과 같이 움직인다). 나머지는 바닥과 같이 움직인다.
 * 선반은 고양이가 올라앉으므로 고양이와 같은 바닥 층에 그린다 (벽보다 살짝 앞으로 튀어나온 선반)
 */
export const isWallSlot = (slot: RoomSlot) => slot.kind === 'wall';
/** 벽 칸에 놓였지만 바닥 층(고양이와 같은 층)에 그리는 가구: 선반 (고양이가 올라앉는다) */
export const drawsOnFloorLayer = (item: Furniture) => item.slot === 'shelf';

/** 처음 고양이가 앉아 있는 자리 (긴 방 좌표) */
export const CAT_HOME = { x: HOME_ROOM + CAT_SPOT.x, y: CAT_SPOT.y };
/** 캣타워 위에 앉을 때 크기 (방 너비 대비) */
export const CAT_PERCH_SIZE = 0.3;

/** 가구가 이 자리에 맞는지: 바닥 가구는 바닥 칸, 벽 가구와 선반은 벽 칸 */
export function fitsSlot(item: Furniture, slot: RoomSlot): boolean {
  const kind = item.slot === 'shelf' ? 'wall' : item.slot;
  return kind === slot.kind && !!item.flat === !!slot.flat;
}

export type Box = { x: number; y: number; w: number; h: number };

/** 슬롯 상자 (긴 방 좌표) */
export function slotBox(slot: RoomSlot): Box {
  return { x: roomIndex(slot.room) + slot.x, y: slot.y, w: slot.w, h: slot.h };
}

/** 슬롯 안에서 가구가 차지하는 상자 (긴 방 좌표, 아래쪽 가운데 정렬) */
export function itemBox(slot: RoomSlot, item: Furniture): Box {
  const s = slotBox(slot);
  // 선반은 벽 칸 아래쪽에 붙은 얇은 상자 기준 (위로 고양이가 앉을 공간)
  const b =
    item.slot === 'shelf'
      ? { x: s.x, y: s.y + s.h - bh(SHELF_BOX.above + SHELF_BOX.below), w: s.w, h: bh(SHELF_BOX.above + SHELF_BOX.below) }
      : s;
  const w = b.w * item.size.w;
  const h = b.h * item.size.h;
  return { x: b.x + (b.w - w) / 2, y: b.y + b.h - h, w, h };
}

// ───────────────────────────────────────────────
// 바닥 칸 차지와 방향: 큰 가구는 두 칸, 바닥 가구는 90도씩 돌린다
// ───────────────────────────────────────────────
export type Rotation = 0 | 90 | 180 | 270;
export const ROTATIONS: readonly Rotation[] = [0, 90, 180, 270];
export type Placed = Partial<Record<SlotId, FurnitureId>>;
/** 놓인 가구의 방향 (기준 자리별). 없으면 0 */
export type Rotations = Partial<Record<SlotId, Rotation>>;

/** 옆으로 돌렸을 때 (90·270): 두 칸 가구는 앞뒤로 두 칸 */
export const isSideways = (rot: Rotation) => rot === 90 || rot === 270;
/** 뒤집어 그릴 때 (180·270) */
export const isMirrored = (rot: Rotation) => rot === 180 || rot === 270;
/** 돌릴 수 있는 가구: 바닥 가구 (러그·밥그릇 제외) */
export const isRotatable = (item: Furniture) => item.slot === 'floor' && !item.flat && item.id !== 'food_bowl';

/** 옆모습 그림이 없을 때 앞모습을 좁히는 비율 */
const SIDEWAYS_SQUEEZE = 0.6;

type GridPos = { room: RoomId; row: number; col: number };

/** 바닥 칸의 위치. 바닥 칸이 아니면 null */
function gridPos(slot: SlotId): GridPos | null {
  if (!ROOM_SLOTS[slot]?.tile) return null;
  const m = /^(\w+):r(\d+)_c(\d+)$/.exec(slot);
  return m ? { room: m[1] as RoomId, row: Number(m[2]), col: Number(m[3]) } : null;
}
const gridSlot = (room: RoomId, row: number, col: number): SlotId => `${room}:${gridSlotKey(row, col)}`;

/** 차지하는 칸 수 (가로 × 앞뒤). 90·270도로 돌리면 바뀐다 */
export function footSize(item: Furniture, rot: Rotation): { w: number; d: number } {
  const f = item.foot ?? { w: 1, d: 1 };
  return isSideways(rot) ? { w: f.d, d: f.w } : f;
}

/** 가구가 차지하는 칸. 첫 칸이 기준 자리 (가장 안쪽 줄의 왼쪽 칸). 방 밖으로 나가면 null */
export function footprint(anchor: SlotId, item: Furniture, rot: Rotation): SlotId[] | null {
  const { w, d } = footSize(item, rot);
  if (w === 1 && d === 1) return [anchor];
  const g = gridPos(anchor);
  if (!g) return null;
  if (g.row + d > FLOOR_GRID.rows || g.col + w > FLOOR_GRID.cols) return null;
  const cells: SlotId[] = [];
  for (let r = g.row; r < g.row + d; r++) for (let c = g.col; c < g.col + w; c++) cells.push(gridSlot(g.room, r, c));
  return cells;
}

// ───────────────────────────────────────────────
// 놓인 가구로 계산하는 값은 놓인 가구·방향이 바뀔 때만 다시 계산한다 (저장소 객체가 바뀔 때만 새 객체)
// ───────────────────────────────────────────────
/** 방향이 없을 때 쓰는 같은 빈 객체 (매번 새 {}를 만들면 캐시가 안 맞는다) */
export const NO_ROTATIONS: Rotations = Object.freeze({});

/** (놓인 가구, 방향) 객체가 같으면 지난 결과를 돌려준다. 결과는 읽기만 해야 한다 */
export function byPlacement<R>(compute: (placed: Placed, rotations: Rotations) => R) {
  const cache = new WeakMap<Placed, WeakMap<Rotations, R>>();
  return (placed: Placed, rotations: Rotations = NO_ROTATIONS): R => {
    let inner = cache.get(placed);
    if (!inner) cache.set(placed, (inner = new WeakMap()));
    if (!inner.has(rotations)) inner.set(rotations, compute(placed, rotations));
    return inner.get(rotations) as R;
  };
}

/** 칸 → 그 칸을 차지한 가구의 기준 자리 */
export const occupancy = byPlacement(computeOccupancy);
function computeOccupancy(placed: Placed, rotations: Rotations): Map<SlotId, SlotId> {
  const map = new Map<SlotId, SlotId>();
  for (const [anchor, id] of Object.entries(placed) as [SlotId, FurnitureId][]) {
    const item = furnitureById(id ?? '');
    if (!item) continue;
    for (const s of footprint(anchor, item, rotations[anchor] ?? 0) ?? [anchor]) map.set(s, anchor);
  }
  return map;
}

/**
 * 누른 칸에 이 가구를 놓을 기준 자리와 방향. 두 칸 가구는 왼쪽·안쪽 칸으로 밀어서라도 맞춘다.
 * rots: 해 볼 방향 순서, free: 쓸 수 있는 칸인지 (없으면 모든 칸)
 */
export function fitAt(
  tapped: SlotId,
  item: Furniture,
  rots: readonly Rotation[] = ROTATIONS,
  free: (slot: SlotId) => boolean = () => true,
): { anchor: SlotId; rot: Rotation } | null {
  const slot = ROOM_SLOTS[tapped];
  if (!slot || !fitsSlot(item, slot)) return null;
  const g = gridPos(tapped);
  for (const rot of rots) {
    const { w, d } = footSize(item, rot);
    if ((w === 1 && d === 1) || !g) {
      if (free(tapped)) return { anchor: tapped, rot };
      continue;
    }
    // 누른 칸이 들어가는 기준 자리 중, 누른 칸이 가장 왼쪽·안쪽에 가까운 것부터
    for (let dr = 0; dr < d; dr++) {
      for (let dc = 0; dc < w; dc++) {
        const row = g.row - dr;
        const col = g.col - dc;
        if (row < 0 || col < 0) continue;
        const anchor = gridSlot(g.room, row, col);
        const fp = footprint(anchor, item, rot);
        if (fp && fp.every(free)) return { anchor, rot };
      }
    }
  }
  return null;
}

/** 다음 방향으로 돌렸을 때 기준 자리와 방향. 다른 가구와 겹치지 않는 방향만. 돌릴 수 없으면 null */
export function nextRotation(anchor: SlotId, placed: Placed, rotations: Rotations): { anchor: SlotId; rot: Rotation } | null {
  const item = furnitureById(placed[anchor] ?? '');
  if (!item || !isRotatable(item)) return null;
  const now = rotations[anchor] ?? 0;
  const occ = occupancy(placed, rotations);
  const free = (s: SlotId) => !occ.has(s) || occ.get(s) === anchor;
  const order = [1, 2, 3].map((k) => ROTATIONS[(ROTATIONS.indexOf(now) + k) % 4]);
  for (const rot of order) {
    // 같은 기준 자리부터: 지금 칸 중 하나를 그대로 쓰는 쪽
    const fit = fitAt(anchor, item, [rot], free);
    if (fit) return fit;
  }
  return null;
}

/**
 * 놓인 가구가 그려지는 상자 (긴 방 좌표). 여러 칸 가구는 차지한 칸 중 가장 앞줄에 서서 그 칸들 가운데에.
 * 옆모습 그림은 앞모습과 같은 캔버스라 같은 상자에 넣는다. 그림이 없으면 좁혀 그린다
 */
export function placedBox(anchor: SlotId, item: Furniture, rot: Rotation = 0): Box {
  const fp = footprint(anchor, item, rot) ?? [anchor];
  const frontRow = Math.max(...fp.map((s) => gridPos(s)?.row ?? 0));
  const front = fp.filter((s) => (gridPos(s)?.row ?? 0) === frontRow);
  const center = (s: SlotId) => slotBox(ROOM_SLOTS[s]).x + slotBox(ROOM_SLOTS[s]).w / 2;
  const cx = front.reduce((sum, s) => sum + center(s), 0) / front.length;
  const base = itemBox(ROOM_SLOTS[front[0]], item);
  const w = isSideways(rot) && !item.sideImage ? base.w * SIDEWAYS_SQUEEZE : base.w;
  return { ...base, x: cx - w / 2, w };
}

/** 캣타워·선반 위 고양이 발 위치 (긴 방 좌표). 올라앉을 수 없는 가구면 null */
export function perchPoint(anchor: SlotId, item: Furniture, rot: Rotation = 0): { x: number; y: number } | null {
  if (!item.perch) return null;
  const b = placedBox(anchor, item, rot);
  // 옆모습 그림에서는 오르는 판이 가운데에 온다
  const x = isSideways(rot) && item.sideImage ? 0.5 : item.perch.x;
  const px = isMirrored(rot) ? 1 - x : x;
  return { x: b.x + px * b.w, y: b.y + item.perch.y * b.h };
}

/**
 * 방에 놓인 밥그릇 (여러 개면 왼쪽 방부터 첫 번째). 없으면 null: 가게에서 사서 놓아야 밥을 줄 수 있다.
 * x·y: 그릇 아래쪽 가운데 (긴 방 좌표), w: 그릇 너비 (방 너비 대비).
 * eat: 밥 먹을 때 고양이 발 위치 (그릇 바로 뒤라 그릇이 고양이 앞에 그려진다)
 */
export type FoodBowlSpot = { slot: SlotId; x: number; y: number; w: number; eat: { x: number; y: number } };
/** 예전 고정 밥그릇 너비 (방 너비 대비). 고양이 밥 먹는 자리 거리는 이 크기 기준 */
const BOWL_BASE_W = 0.16;

export const foodBowlSpot = byPlacement((placed) => computeFoodBowlSpot(placed));
function computeFoodBowlSpot(placed: Partial<Record<SlotId, FurnitureId>>): FoodBowlSpot | null {
  const slot = SLOT_DRAW_ORDER.slice()
    .sort((a, b) => slotBox(ROOM_SLOTS[a]).x - slotBox(ROOM_SLOTS[b]).x)
    .find((id) => placed[id] === 'food_bowl');
  const bowl = furnitureById('food_bowl');
  if (!slot || !bowl) return null;
  const box = itemBox(ROOM_SLOTS[slot], bowl);
  const k = box.w / BOWL_BASE_W;
  const x = box.x + box.w / 2;
  const y = box.y + box.h;
  return { slot, x, y, w: box.w, eat: { x: x + 0.01 * k, y: y - bh(0.067) * k } };
}

/** 처음 책상을 놓아 주는 자리 */
export const STARTER_DESK_SLOT: SlotId = 'bedroom:r2_c1';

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

export const studyDesk = byPlacement(computeStudyDesk);
function computeStudyDesk(placed: Placed, rotations: Rotations): StudyDesk {
  const slot = (Object.keys(ROOM_SLOTS) as SlotId[]).find((id) => placed[id] === 'desk') ?? null;
  const desk = furnitureById('desk');
  let spot = FALLBACK_DESK;
  if (slot && desk) {
    const box = placedBox(slot, desk, rotations[slot] ?? 0);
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
