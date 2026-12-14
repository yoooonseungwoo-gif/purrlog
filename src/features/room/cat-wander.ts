import { by, CAT_SPOT, ROOM_COUNT } from './room-layout';

// ───────────────────────────────────────────────
// 원근: 고양이가 가까이 올수록 크게, 발도 아래쪽에 보인다
// ───────────────────────────────────────────────
export const PERSPECTIVE = {
  /** 아주 멀리(크기 0)일 때 발이 닿는 높이 (방 높이 비율). 바닥이 끝나는 벽 근처 */
  horizonY: by(0.734),
  /** 크기 1(가운데 자리)일 때 발이 horizonY보다 이만큼 아래 → 발이 CAT_SPOT.y에 온다 */
  feetPerDepth: CAT_SPOT.y - by(0.734),
} as const;

/** 크기(깊이) → 발 높이 */
export const feetYAt = (depth: number) => PERSPECTIVE.horizonY + depth * PERSPECTIVE.feetPerDepth;
/** 발 높이 → 크기(깊이). 1 = 가운데 자리 크기 */
export const depthAt = (y: number) => Math.max(0.1, (y - PERSPECTIVE.horizonY) / PERSPECTIVE.feetPerDepth);

// ───────────────────────────────────────────────
// Room 고양이 돌아다니기 수치
// ───────────────────────────────────────────────
export const CAT_WANDER = {
  /** 한 번 움직인 뒤 쉬는 시간 (무작위 범위, ms) */
  restMinMs: 4000,
  restMaxMs: 10_000,
  /** 옆방(왼쪽이나 오른쪽)으로 건너갈 확률 */
  otherRoomChance: 0.2,
  /** 다음에 가운데로 돌아와 주인을 바라볼 확률 (가운데가 아닐 때) */
  centerChance: 0.3,
  /** 화면 쪽으로 성큼 다가와 얼굴을 크게 보여 줄 확률 (가까이 있지 않을 때) */
  closeUpChance: 0.15,
  /** 탭하거나 쓰다듬은 뒤 그 자리에 머무는 시간(ms) */
  holdAfterTouchMs: 6000,
  /**
   * 바닥에서 돌아다닐 때: 가로 범위(방 안 좌표)와 크기 범위 (작을수록 멀리, 벽 쪽).
   * minDepth 0.4: 가장 멀리 갔을 때 고양이 키가 창문 네 칸 중 한 칸 높이(방 높이의 약 15%)쯤
   */
  floor: { minX: 0.2, maxX: 0.8, minDepth: 0.4, maxDepth: 1.3 },
  /** 화면 앞으로 다가올 때: 크기가 이만큼 커지고(몸 아래쪽은 방 밖으로 잘린다) 가운데 근처로 온다 */
  closeUp: { minX: 0.4, maxX: 0.6, minDepth: 2.8, maxDepth: 4.4 },
  /** 한 번에 최소 이만큼은 움직인다 (방 너비 대비, 화면 위 거리) */
  minDistance: 0.15,
  /**
   * 걸음걸이. chance는 고를 확률(합 1), speed는 크기 1일 때 초당 방 너비 비율(가까울수록 화면에서 빨라 보인다),
   * stepMs·stepPx는 걸음마다 위아래로 흔들리는 시간과 높이, leanDeg는 가는 쪽으로 기우는 각도
   */
  gaits: {
    walk: { chance: 0.5, speed: 0.16, stepMs: 260, stepPx: 2, leanDeg: 3 },
    run: { chance: 0.25, speed: 0.45, stepMs: 140, stepPx: 4, leanDeg: 8 },
    /** 깡충깡충: stepPx 대신 높이(방 너비 대비)만큼 뛴다 */
    hop: { chance: 0.25, speed: 0.26, stepMs: 380, stepPx: 0, leanDeg: 0, height: 0.05 },
  },
} as const;
// ───────────────────────────────────────────────

export type Gait = keyof typeof CAT_WANDER.gaits;
export type Point = { x: number; y: number };

const between = (min: number, max: number) => min + Math.random() * (max - min);

export const restMs = () => between(CAT_WANDER.restMinMs, CAT_WANDER.restMaxMs);

/** 지금 있는 방 번호 (좌표는 긴 방 좌표) */
const roomOf = (p: Point) => Math.min(ROOM_COUNT - 1, Math.max(0, Math.floor(p.x)));
const isCenter = (p: Point) =>
  Math.abs(p.x - (roomOf(p) + CAT_SPOT.x)) < 0.01 && Math.abs(p.y - CAT_SPOT.y) < 0.01;
const isClose = (p: Point) => depthAt(p.y) > CAT_WANDER.floor.maxDepth + 0.1;

function pickGait(): Gait {
  let r = Math.random();
  for (const [gait, g] of Object.entries(CAT_WANDER.gaits) as [Gait, { chance: number }][]) {
    if ((r -= g.chance) < 0) return gait;
  }
  return 'walk';
}

/**
 * 다음 목적지와 걸음걸이 (긴 방 좌표): 가끔 그 방 가운데로 돌아와 앉거나 화면 앞으로 다가오고,
 * 가끔 옆방으로 건너가고, 아니면 그 방 바닥 아무 데나
 */
export function pickNext(from: Point): { to: Point; gait: Gait } {
  let room = roomOf(from);
  if (!isClose(from) && Math.random() < CAT_WANDER.closeUpChance) {
    const c = CAT_WANDER.closeUp;
    return {
      to: { x: room + between(c.minX, c.maxX), y: feetYAt(between(c.minDepth, c.maxDepth)) },
      gait: 'walk',
    };
  }
  if (!isCenter(from) && Math.random() < CAT_WANDER.centerChance) {
    return { to: { x: room + CAT_SPOT.x, y: CAT_SPOT.y }, gait: 'walk' };
  }
  if (!isClose(from) && Math.random() < CAT_WANDER.otherRoomChance) {
    const left = room > 0;
    const right = room < ROOM_COUNT - 1;
    room += left && right ? (Math.random() < 0.5 ? -1 : 1) : left ? -1 : right ? 1 : 0;
  }
  const f = CAT_WANDER.floor;
  let to: Point = from;
  for (let i = 0; i < 10; i++) {
    to = { x: room + between(f.minX, f.maxX), y: feetYAt(between(f.minDepth, f.maxDepth)) };
    if (Math.hypot(to.x - from.x, to.y - from.y) >= CAT_WANDER.minDistance) break;
  }
  // 아주 가까이 있다가 물러날 때는 깡충 뛰지 않는다
  return { to, gait: isClose(from) ? 'walk' : pickGait() };
}
