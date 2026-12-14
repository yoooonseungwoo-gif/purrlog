import { useAudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';

import { feedbackOn, purrBuzz, useSound } from '@/features/feedback/feedback';
import { useGameStore } from '@/store/game-store';

import { type Mood, petZoneAt, type PetZone } from './cat-layers';
import { CatView } from './cat-view';
import { FloatUp } from './float-up';

// ───────────────────────────────────────────────
// 쓰다듬기 느낌 수치 — 여기 값만 바꾸면 된다
// ───────────────────────────────────────────────
export const PET_FEEL = {
  /** 이만큼(px) 움직여야 탭이 아니라 문지르기로 본다 */
  minDragPx: 8,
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
};

/**
 * 쓰다듬을 수 있는 고양이.
 * - 문지르기(드래그): 머리·턱이면 기쁜 표정, 등이면 꼬리를 빠르게. 진동 + 골골송 + 하트.
 * - 탭: 귀만 움찔.
 */
export function PettableCat({ furColor, pattern, mood = 'neutral', size = 260, onTap, onPetStart, touchScale, nodding = false }: Props) {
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

  const stopPetting = () => {
    if (!petting.current) return;
    petting.current = false;
    purrBuzz.stop();
    player.pause();

    setZone(null);
    setAfterglow(lastZone.current);
    afterglowTimer.current = setTimeout(() => setAfterglow(null), PET_FEEL.afterglowMs);
  };

  const pan = usePanGesture({
    runOnJS: true,
    minDistance: PET_FEEL.minDragPx,
    onActivate: (e) => moveFinger(local(e.x), local(e.y)),
    onUpdate: (e) => moveFinger(local(e.x), local(e.y)),
    onFinalize: () => stopPetting(),
  });

  const tap = useTapGesture({
    runOnJS: true,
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
          mood={shownMood}
          size={size}
          tailFast={activeZone === 'back'}
          earTwitchKey={earTwitchKey}
          nodding={nodding}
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
