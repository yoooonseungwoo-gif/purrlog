/**
 * 긴 방을 보는 카메라: 좌우(확대하면 위아래도) 드래그, 손을 놓으면 미끄러지듯 멈춤, 두 손가락 확대.
 * 카메라 값은 모두 UI 스레드의 shared value라서 움직임이 끊기지 않는다.
 *
 * 좌표: cx, cy는 화면 가운데가 보고 있는 긴 방 위치(px, 확대 1배 기준), z는 확대 배율.
 * W·H는 방 한 칸 크기, VW·VH는 화면에 보이는 창(뷰포트) 크기. 창이 방보다 좁으면 옆이 잘려 보인다.
 */
import { usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
} from 'react-native-reanimated';

import { HOME_ROOM, ROOM_COUNT } from './room-layout';

// ───────────────────────────────────────────────
// 카메라·패럴랙스 수치
// ───────────────────────────────────────────────
export const ROOM_CAMERA = {
  /**
   * 평소 배율·줌 아웃 한계는 '방 한 칸이 화면 너비를 꼭 채우는 배율'(fit)이다 (화면마다 다르다).
   * 그 배율에서는 방이 한 칸씩 넘어간다 (손을 놓으면 가까운 방 가운데로 붙는다)
   */
  maxZoom: 2.5,
  /** 방 넘기기: 손을 놓은 뒤 방 가운데로 붙는 시간(ms) */
  pageMs: 320,
  /** 방 넘기기: 이 빠르기(px/s)보다 빠르게 밀면 반을 안 넘겨도 다음 방으로 */
  pageFlingVelocity: 500,
  /** 손을 놓은 뒤 미끄러짐이 줄어드는 정도 (1에 가까울수록 오래 미끄러진다) */
  deceleration: 0.996,
  /** 이만큼(px) 움직여야 드래그로 본다 (고양이 쓰다듬기·탭과 헷갈리지 않게) */
  dragStartPx: 10,
  /** 방 이름·고양이 찾기 버튼으로 옮겨 갈 때 시간(ms) */
  glideMs: 650,
  /**
   * 층마다 움직이는 빠르기 (바닥 = 1). 작을수록 멀리 있는 것처럼 천천히 움직인다.
   * sky: 창문 너머 하늘, wall: 벽과 벽 가구, front: 화면 앞쪽 소품
   */
  // 벽은 바닥과 같이 움직인다 (다르면 방 한 칸을 꽉 채워 볼 때 옆방 벽이 비어져 나온다)
  parallax: { sky: 0.35, wall: 1, front: 1.3 },
} as const;
// ───────────────────────────────────────────────

export type RoomCamera = {
  cx: SharedValue<number>;
  cy: SharedValue<number>;
  z: SharedValue<number>;
  /** 처음 보는 자리 (거실 가운데). 패럴랙스는 여기서 모든 층이 맞춰져 있다 */
  refX: number;
  W: number;
  H: number;
  /** 보이는 창 크기 */
  VW: number;
  VH: number;
  /** 평소 배율: 방 한 칸이 화면 너비를 꼭 채운다 (줌 아웃 한계도 이것) */
  home: number;
};

const clampTo = (v: number, min: number, max: number) => {
  'worklet';
  return Math.min(max, Math.max(min, v));
};

/** 확대 z에서 카메라 가운데가 갈 수 있는 범위 (방 밖이 보이지 않게) */
function bounds(W: number, H: number, VW: number, VH: number, z: number) {
  'worklet';
  const halfW = VW / (2 * z);
  const halfH = VH / (2 * z);
  return {
    minX: halfW,
    maxX: Math.max(halfW, ROOM_COUNT * W - halfW),
    // 방이 창보다 낮으면(줌 아웃) 바닥을 화면 아래에 붙이고, 위로 천장이 보이게
    minY: halfH * 2 >= H ? H - halfH : halfH,
    maxY: H - halfH,
  };
}

/** W·H: 방 한 칸 크기, VW·VH: 보이는 창 크기 (창이 방보다 크면 안 된다) */
export function useRoomCamera(W: number, H: number, VW: number, VH: number, locked = false) {
  const refX = (HOME_ROOM + 0.5) * W;
  // 방 한 칸이 화면 너비를 꼭 채우는 배율
  const home = VW / W;
  const cx = useSharedValue(refX);
  // 창이 방보다 낮으면(넓은 화면) 바닥 쪽을 보여 준다
  const z = useSharedValue<number>(home);
  const cy = useSharedValue(bounds(W, H, VW, VH, home).minY);
  /** 드래그를 시작할 때 보던 방 (방 넘기기는 한 번에 한 칸만) */
  const startRoom = useSharedValue(HOME_ROOM);

  const pan = usePanGesture({
    // 공부·명상 중에는 방을 움직이지 않는다
    enabled: !locked,
    minDistance: ROOM_CAMERA.dragStartPx,
    averageTouches: true,
    onBegin: () => {
      'worklet';
      cancelAnimation(cx);
      cancelAnimation(cy);
      startRoom.set(clampTo(Math.floor(cx.get() / W), 0, ROOM_COUNT - 1));
    },
    onUpdate: (e) => {
      'worklet';
      const k = z.get();
      const b = bounds(W, H, VW, VH, k);
      cx.set(clampTo(cx.get() - e.changeX / k, b.minX, b.maxX));
      cy.set(clampTo(cy.get() - e.changeY / k, b.minY, b.maxY));
    },
    onDeactivate: (e) => {
      'worklet';
      const k = z.get();
      const b = bounds(W, H, VW, VH, k);
      const deceleration = ROOM_CAMERA.deceleration;
      if (k <= home * 1.02) {
        // 방 넘기기: 반 넘게 밀었거나 빠르게 밀면 옆방으로, 아니면 보던 방으로 돌아간다 (한 번에 한 칸)
        const s = startRoom.get();
        const offset = cx.get() / W - (s + 0.5);
        const v = -e.velocityX;
        let dir = Math.abs(offset) > 0.5 ? Math.sign(offset) : 0;
        if (Math.abs(v) > ROOM_CAMERA.pageFlingVelocity && Math.sign(v) === Math.sign(offset || v)) dir = Math.sign(v);
        const target = clampTo(s + dir, 0, ROOM_COUNT - 1);
        cx.set(withTiming((target + 0.5) * W, { duration: ROOM_CAMERA.pageMs, easing: Easing.out(Easing.cubic) }));
      } else {
        cx.set(withDecay({ velocity: -e.velocityX / k, deceleration, clamp: [b.minX, b.maxX] }));
      }
      if (b.maxY > b.minY) {
        cy.set(withDecay({ velocity: -e.velocityY / k, deceleration, clamp: [b.minY, b.maxY] }));
      }
    },
  });

  const pinch = usePinchGesture({
    enabled: !locked,
    onBegin: () => {
      'worklet';
      cancelAnimation(cx);
      cancelAnimation(cy);
    },
    onUpdate: (e) => {
      'worklet';
      // 두 손가락 가운데(focal)에 있던 지점이 그 자리에 머물도록 확대한다
      const z0 = z.get();
      const z1 = clampTo(z0 * e.scaleChange, home, ROOM_CAMERA.maxZoom);
      const fx = e.focalX - VW / 2;
      const fy = e.focalY - VH / 2;
      const wx = cx.get() + fx / z0;
      const wy = cy.get() + fy / z0;
      const b = bounds(W, H, VW, VH, z1);
      z.set(z1);
      cx.set(clampTo(wx - fx / z1, b.minX, b.maxX));
      cy.set(clampTo(wy - fy / z1, b.minY, b.maxY));
    },
  });

  const gesture = useSimultaneousGestures(pan, pinch);

  /**
   * 긴 방 x(px)가 화면 가운데에 오게 부드럽게 옮긴다.
   * zoom을 주면 그 배율로, y를 주면 그 높이(px)가 가운데에 오게 (방 밖은 보이지 않게 맞춘다)
   */
  const glideTo = (x0: number, opts?: { zoom?: number; y?: number; ms?: number }) => {
    const k = opts?.zoom ?? z.get();
    // 평소 배율이면 방 사이에 걸치지 않게 그 방 가운데로
    const x = k <= home * 1.02 ? (clampTo(Math.floor(x0 / W), 0, ROOM_COUNT - 1) + 0.5) * W : x0;
    const b = bounds(W, H, VW, VH, k);
    const timing = { duration: opts?.ms ?? ROOM_CAMERA.glideMs, easing: Easing.inOut(Easing.cubic) };
    cancelAnimation(cx);
    cancelAnimation(cy);
    cx.set(withTiming(clampTo(x, b.minX, b.maxX), timing));
    cy.set(withTiming(clampTo(opts?.y ?? cy.get(), b.minY, b.maxY), timing));
    if (opts?.zoom !== undefined) z.set(withTiming(k, timing));
  };

  const camera: RoomCamera = { cx, cy, z, refX, W, H, VW, VH, home };
  // pinch: 고양이 쓰다듬기와 동시에 받을 수 있게 따로 넘긴다 (고양이 위에서도 두 손가락 확대)
  return { camera, gesture, glideTo, pinch };
}

/** 층 하나(빠르기 factor)를 카메라에 맞춰 옮기는 스타일. 층 View는 왼쪽 위를 기준으로 커진다 */
export function useLayerStyle(cam: RoomCamera, factor: number) {
  const { cx, cy, z, refX, VW, VH } = cam;
  return useAnimatedStyle(() => {
    const k = z.get();
    const x = refX + (cx.get() - refX) * factor;
    return {
      transform: [{ translateX: VW / 2 - x * k }, { translateY: VH / 2 - cy.get() * k }, { scale: k }],
    };
  });
}

/**
 * 층 A 안에 그린 것을 층 B의 빠르기로 보이게 하는 추가 이동(px).
 * 예) 벽 층 안의 창문 너머 하늘을 하늘 빠르기로 움직일 때
 */
export function useInnerParallaxStyle(cam: RoomCamera, outerFactor: number, innerFactor: number) {
  const { cx, refX } = cam;
  return useAnimatedStyle(() => {
    const d = (cx.get() - refX) * (outerFactor - innerFactor);
    return { transform: [{ translateX: d }] };
  });
}
