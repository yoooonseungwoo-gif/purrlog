import { useAudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import {
  GestureDetector,
  GestureStateManager,
  type PinchGesture,
  State,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';

import { feedbackOn, purrBuzz, useSound } from '@/features/feedback/feedback';
import { useGameStore } from '@/store/game-store';

import { type Mood, petZoneAt, type PetZone } from './cat-layers';
import { CatView } from './cat-view';
import { FloatUp } from './float-up';

// ───────────────────────────────────────────────
// 쓰다듬기 느낌 수치 — 여기 값만 바꾸면 된다
// ───────────────────────────────────────────────
export const PET_FEEL = {
  /**
   * 위아래로 이만큼(px) 움직여야 문지르기로 본다. 그 전에 옆으로 sideFailPx 넘게 움직이면
   * 고양이가 아니라 방을 미는 것으로 본다 (방 드래그와 겹치지 않게)
   */
  minDragPx: 10,
  sideFailPx: 14,
  /** 위아래로 이만큼 문질러야 골골송이 시작된다 (아래-위-아래 = 3번) */
  strokesToPurr: 3,
  /** 한 번 문지른 것으로 치는 최소 길이(px) */
  strokeMinPx: 12,
  /** 문지르는 동안 하트가 나오는 간격(ms) */
  heartIntervalMs: 300,
  /** 손을 뗀 뒤 기쁜 표정·빠른 꼬리를 유지하는 시간(ms) */
  afterglowMs: 1200,
  /** 하트·보상 글자가 떠오르는 시간(ms)과 높이(px) */
  floatMs: 1000,
  floatRisePx: 70,
} as const;
// ───────────────────────────────────────────────

/** 터치 이벤트 안에서만 부른다 (렌더링 중에는 부르지 않음) */
const nowMs = () => Date.now();

const PURR = require('@/assets/sound/purr.mp3');

type Float = { id: number; x: number; y: number; text: string; kind: 'heart' | 'reward' };

type Props = {
  furColor: string;
  pattern: string;
  patternColor?: string;
  /** 몸집 */
  bodyType?: string;
  /** 쓰다듬지 않을 때의 표정 */
  mood?: Mood;
  size?: number;
  /** 고양이를 톡 탭했을 때 (문지르기가 아닐 때) */
  onTap?: () => void;
  /** 문지르기를 시작할 때 */
  onPetStart?: () => void;
  /**
   * 고양이를 감싼 화면이 커지거나 작아져 있을 때 그 배율 (방에서 가까이 왔을 때).
   * 웹에서는 손가락 위치가 이 배율만큼 커져서 오므로 되돌린다 (휴대폰은 이미 맞게 온다)
   */
  touchScale?: () => number;
  /** 밥 먹는 중: 고개를 숙였다 드는 움직임 */
  nodding?: boolean;
  /** 고양이 위에서 시작해도 함께 받을 바깥 제스처 (방의 두 손가락 확대) */
  simultaneousWith?: PinchGesture;
  /** 밖에서 숨쉬기를 움직일 때 (명상: 0 = 날숨 끝, 1 = 들숨 끝) */
  breathDrive?: SharedValue<number>;
};

/**
 * 쓰다듬을 수 있는 고양이.
 * - 문지르기(위아래 드래그): 몇 번 문지르면 시작. 머리·턱이면 기쁜 표정, 등이면 꼬리를 빠르게.
 *   진동 + 골골송 + 하트. 옆으로 밀면 고양이가 아니라 방이 움직이고, 두 손가락으로 벌리면 방이 확대된다.
 * - 탭: 귀만 움찔.
 */
export function PettableCat({ furColor, pattern, patternColor, bodyType, mood = 'neutral', size = 260, onTap, onPetStart, touchScale, nodding = false, simultaneousWith, breathDrive }: Props) {
  /** 손가락 위치를 고양이 캔버스 안의 위치(px)로 */
  const local = (v: number) => (Platform.OS === 'web' && touchScale ? v / touchScale() : v);
  const petCat = useGameStore((s) => s.petCat);
  const player = useAudioPlayer(PURR);
  const playTreats = useSound('treats');

  /** 지금 문지르고 있는 영역 */
  const [zone, setZone] = useState<PetZone | null>(null);
  /** 손을 뗀 뒤 잠깐 남는 영역 */
  const [afterglow, setAfterglow] = useState<PetZone | null>(null);
  const [earTwitchKey, setEarTwitchKey] = useState(0);
  const [floats, setFloats] = useState<Float[]>([]);

  const petting = useRef(false);
  const lastZone = useRef<PetZone | null>(null);
  const lastHeartAt = useRef(0);
  const nextFloatId = useRef(1);
  const afterglowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** 골골송 전 문지르기 세기: 지금 방향(1 아래, -1 위, 0 아직), 이번 문지르기 시작·끝점, 끝낸 횟수 */
  const stroke = useRef({ dir: 0, from: 0, far: 0, done: 0 });

  // 화면을 떠날 때 정리
  useEffect(
    () => () => {
      purrBuzz.stop();
      if (afterglowTimer.current) clearTimeout(afterglowTimer.current);
    },
    [],
  );

  const addFloat = (x: number, y: number, text: string, kind: Float['kind']) => {
    const id = nextFloatId.current++;
    setFloats((list) => [...list, { id, x, y, text, kind }]);
    setTimeout(() => setFloats((list) => list.filter((f) => f.id !== id)), PET_FEEL.floatMs + 50);
  };

  const startPetting = (x: number, y: number) => {
    onPetStart?.();
    petting.current = true;
    if (afterglowTimer.current) clearTimeout(afterglowTimer.current);
    setAfterglow(null);

    const result = petCat();
    if (result.treats > 0) {
      addFloat(size / 2, size * 0.1, `+${result.treats} Treats`, 'reward');
      playTreats();
    }

    purrBuzz.start();

    // player는 React 상태가 아니라 네이티브 오디오 객체라서 속성을 바꿔도 된다 (expo-audio에 loop 옵션이 없음)
    // eslint-disable-next-line react-hooks/immutability
    player.loop = true;
    if (feedbackOn()) {
      player.seekTo(0);
      player.play();
    }
    lastHeartAt.current = 0;
    moveFinger(x, y);
  };

  const moveFinger = (x: number, y: number) => {
    const z = petZoneAt((x / size) * 100, (y / size) * 100);
    if (!petting.current) {
      // 고양이 밖에서 시작했으면 고양이 위로 올라왔을 때부터 쓰다듬기
      if (z) startPetting(x, y);
      return;
    }
    if (z) lastZone.current = z;
    setZone(z);

    const now = nowMs();
    if (z && now - lastHeartAt.current >= PET_FEEL.heartIntervalMs) {
      lastHeartAt.current = now;
      addFloat(x, y - 20, '♥', 'heart');
    }
  };

  /** 위아래 문지르기 횟수 세기. 방향이 바뀔 때 직전 문지르기가 충분히 길었으면 1번 */
  const countStroke = (y: number) => {
    const st = stroke.current;
    if (st.dir === 0) {
      if (Math.abs(y - st.from) >= 2) {
        st.dir = Math.sign(y - st.from);
        st.far = y;
      }
    } else if ((y - st.far) * st.dir > 0) {
      st.far = y; // 같은 방향으로 더 간다
    } else if (Math.abs(y - st.far) >= 6) {
      // 방향이 바뀌었다
      if (Math.abs(st.far - st.from) >= PET_FEEL.strokeMinPx) {
        st.done += 1;
        if (st.done === 1) setEarTwitchKey((k) => k + 1); // 알아챘다는 표시
      }
      st.from = st.far;
      st.far = y;
      st.dir = -st.dir;
    }
    const current = Math.abs(st.far - st.from) >= PET_FEEL.strokeMinPx ? 1 : 0;
    return st.done + current;
  };

  const stopPetting = () => {
    stroke.current = { dir: 0, from: 0, far: 0, done: 0 };
    if (!petting.current) return;
    petting.current = false;
    purrBuzz.stop();
    player.pause();

    setZone(null);
    setAfterglow(lastZone.current);
    afterglowTimer.current = setTimeout(() => setAfterglow(null), PET_FEEL.afterglowMs);
  };

  /** 골골송 전에는 문지른 횟수만 세고, 충분히 문지르면 그 자리부터 쓰다듬기 */
  const dragFinger = (x: number, y: number) => {
    if (petting.current) {
      moveFinger(x, y);
      return;
    }
    if (countStroke(y) >= PET_FEEL.strokesToPurr) moveFinger(x, y);
  };

  const pan = usePanGesture({
    runOnJS: true,
    // 손가락 두 개는 쓰다듬기가 아니라 방 확대다: 두 번째 손가락이 닿으면 바로 그만둔다
    maxPointers: 1,
    simultaneousWith,
    onTouchesDown: (e) => {
      if (e.numberOfTouches < 2) return;
      // 이미 쓰다듬는 중이었으면 끝내고, 아직이면 실패로 넘긴다
      if (e.state === State.ACTIVE) GestureStateManager.deactivate(e.handlerTag);
      else GestureStateManager.fail(e.handlerTag);
    },
    activeOffsetY: [-PET_FEEL.minDragPx, PET_FEEL.minDragPx],
    failOffsetX: [-PET_FEEL.sideFailPx, PET_FEEL.sideFailPx],
    onBegin: (e) => {
      const y = local(e.y);
      stroke.current = { dir: 0, from: y, far: y, done: 0 };
    },
    onActivate: (e) => dragFinger(local(e.x), local(e.y)),
    onUpdate: (e) => dragFinger(local(e.x), local(e.y)),
    onFinalize: () => stopPetting(),
  });

  const tap = useTapGesture({
    runOnJS: true,
    simultaneousWith,
    onTouchesDown: (e) => {
      if (e.numberOfTouches >= 2) GestureStateManager.fail(e.handlerTag);
    },
    onActivate: (e) => {
      if (petZoneAt((local(e.x) / size) * 100, (local(e.y) / size) * 100)) {
        setEarTwitchKey((k) => k + 1);
        onTap?.();
      }
    },
  });

  const gesture = useCompetingGestures(pan, tap);

  const activeZone = zone ?? afterglow;
  // 골골거리는 동안(어디를 쓰다듬든)과 그 여운 동안은 행복한 얼굴
  const shownMood: Mood = activeZone ? 'happy' : mood;

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width: size, height: size }}>
        <CatView
          furColor={furColor}
          pattern={pattern}
          patternColor={patternColor}
          bodyType={bodyType}
          mood={shownMood}
          size={size}
          tailFast={activeZone === 'back'}
          earTwitchKey={earTwitchKey}
          nodding={nodding}
          breathDrive={breathDrive}
        />
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {floats.map((f) => (
            <FloatUp
              key={f.id}
              x={f.x}
              y={f.y}
              text={f.text}
              rise={PET_FEEL.floatRisePx}
              durationMs={PET_FEEL.floatMs}
              style={f.kind === 'heart' ? styles.heart : styles.reward}
            />
          ))}
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  heart: { fontSize: 22, color: '#FF6B8A' },
  reward: { fontSize: 18, fontWeight: '800', color: '#E8964A' },
});
