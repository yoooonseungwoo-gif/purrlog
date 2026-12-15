/**
 * 고양이가 올라갈 수 있는 곳 (캣타워·선반)과 거기까지 가는 길.
 * 캣타워는 바닥에서 바로 오를 수 있고, 선반은 한 번에 뛸 수 있는 거리 안에 이미 오를 수 있는 발판이 있어야 한다.
 */
import { furnitureById } from '@/features/furniture/catalog';

import type { Point } from './cat-wander';
import { byPlacement, CAT_SPOT, perchPoint, type Placed, ROOM_ASPECT, type Rotations, type SlotId, SLOT_DRAW_ORDER } from './room-layout';

// ───────────────────────────────────────────────
// 고양이 점프 수치 (방 너비 대비 길이)
// ───────────────────────────────────────────────
export const CAT_JUMP = {
  /** 한 번에 오르내릴 수 있는 높이 */
  maxUp: 0.55,
  /** 한 번에 옆으로 건너뛸 수 있는 거리 */
  maxSide: 0.45,
  /** 바닥에서 바로 뛰어오를 수 있는 높이 (캣타워는 계단이 있어서 높이와 관계없이 오른다) */
  fromFloor: 0.55,
} as const;
// ───────────────────────────────────────────────


type Node = { slot: SlotId; p: Point; tower: boolean };

function nodesOf(placed: Placed, rotations: Rotations): Node[] {
  return SLOT_DRAW_ORDER.flatMap((slot) => {
    const item = furnitureById(placed[slot] ?? '');
    const p = item ? perchPoint(slot, item, rotations[slot] ?? 0) : null;
    return item && p ? [{ slot, p, tower: item.slot === 'floor' }] : [];
  });
}

/** 높이 차(방 높이 비율)를 방 너비 단위로 */
const upOf = (dy: number) => Math.abs(dy) * ROOM_ASPECT;

const canJump = (a: Point, b: Point) =>
  upOf(a.y - b.y) <= CAT_JUMP.maxUp && Math.abs(a.x - b.x) <= CAT_JUMP.maxSide;

const fromFloor = (n: Node) => n.tower || upOf(CAT_SPOT.y - n.p.y) <= CAT_JUMP.fromFloor;

/**
 * 오를 수 있는 곳마다 바닥에서 거기까지 밟고 가는 발판 (고양이 발 위치, 긴 방 좌표).
 * 길이 없는 선반은 빠진다
 */
export const perchRoutes = byPlacement(computePerchRoutes);
function computePerchRoutes(placed: Placed, rotations: Rotations): Map<SlotId, Point[]> {
  const nodes = nodesOf(placed, rotations);
  const routes = new Map<SlotId, Point[]>();
  // 바닥에서 가까운 발판부터 넓혀 간다 (가장 적게 뛰는 길)
  let frontier = nodes.filter(fromFloor);
  for (const n of frontier) routes.set(n.slot, [n.p]);
  while (frontier.length) {
    const next: Node[] = [];
    for (const from of frontier) {
      for (const to of nodes) {
        if (routes.has(to.slot) || !canJump(from.p, to.p)) continue;
        routes.set(to.slot, [...(routes.get(from.slot) ?? []), to.p]);
        next.push(to);
      }
    }
    frontier = next;
  }
  return routes;
}

/** 올라앉을 수 있는 가구가 놓였는데 길이 없는 자리 (꾸미기에서 "닿을 수 없어요"로 보여 준다) */
export const unreachableSlots = byPlacement(computeUnreachable);
function computeUnreachable(placed: Placed, rotations: Rotations): SlotId[] {
  const routes = perchRoutes(placed, rotations);
  return nodesOf(placed, rotations)
    .filter((n) => !routes.has(n.slot))
    .map((n) => n.slot);
}
