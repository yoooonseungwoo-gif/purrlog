import { type AudioSource, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useCallback, useRef } from 'react';
import { Platform, Vibration } from 'react-native';

import { useGameStore } from '@/store/game-store';

/**
 * 효과음 파일. assets/sound에 넣고 null을 require(...)로 바꾼다.
 *   treats: assets/sound/treats_earned.mp3  (Treats 받을 때)
 *   buy:    assets/sound/buy.mp3            (가구 살 때)
 *   eat:    assets/sound/eat.mp3            (고양이가 밥 먹을 때)
 */
export const SOUNDS: Record<'treats' | 'buy' | 'eat', AudioSource> = {
  treats: null,
  buy: null,
  eat: null,
};

export type SoundId = keyof typeof SOUNDS;

/** 고양이 울음 (여러 개 중 무작위). 늘리려면 meow_5.mp3를 넣고 여기에 한 줄 더 */
const MEOWS = [
  require('@/assets/sound/meow_1.mp3'),
  require('@/assets/sound/meow_2.mp3'),
  require('@/assets/sound/meow_3.mp3'),
  require('@/assets/sound/meow_4.mp3'),
] as const;

/** 설정에서 '소리와 진동'이 켜져 있는지 (이벤트 처리 중에 부른다) */
export const feedbackOn = () => useGameStore.getState().soundOn;

/** 진동. 설정이 꺼져 있으면 아무것도 하지 않는다 */
export const haptic = {
  light: () => {
    if (feedbackOn()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  /** 아주 약한 진동 (명상 날숨) */
  soft: () => {
    if (feedbackOn()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
  },
  select: () => {
    if (feedbackOn()) Haptics.selectionAsync().catch(() => {});
  },
  success: () => {
    if (feedbackOn())
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
};

/**
 * 고양이 울음. meow(chance)는 chance(0~1) 확률로 울고, 울었으면 true.
 * 바로 전과 같은 소리는 고르지 않고, cooldownMs 안에는 다시 울지 않는다.
 */
export function useMeow(cooldownMs: number) {
  const p1 = useAudioPlayer(MEOWS[0]);
  const p2 = useAudioPlayer(MEOWS[1]);
  const p3 = useAudioPlayer(MEOWS[2]);
  const p4 = useAudioPlayer(MEOWS[3]);
  const last = useRef(-1);
  const lastAt = useRef(0);
  return useCallback(
    (chance: number) => {
      const now = Date.now();
      if (!feedbackOn() || now - lastAt.current < cooldownMs || Math.random() >= chance) return false;
      const players = [p1, p2, p3, p4];
      const choices = players.map((_, i) => i).filter((i) => i !== last.current);
      const i = choices[Math.floor(Math.random() * choices.length)];
      last.current = i;
      lastAt.current = now;
      players[i].seekTo(0);
      players[i].play();
      return true;
    },
    [p1, p2, p3, p4, cooldownMs],
  );
}

// ───────────────────────────────────────────────
// 골골 진동: 골골송과 함께 이어지는 살짝 떨림
// ───────────────────────────────────────────────
export const PURR_BUZZ = {
  /** Android: 떨림(ms)과 쉼(ms)을 계속 반복. 떨림이 짧을수록 약하게 느껴진다 */
  androidOnMs: 16,
  androidOffMs: 64,
  /** iOS: 가장 약한 진동을 이 간격(ms)으로 반복 */
  iosIntervalMs: 90,
} as const;
// ───────────────────────────────────────────────

let purrTimer: ReturnType<typeof setInterval> | null = null;

/** 골골 진동 시작/멈춤. 설정이 꺼져 있으면 시작하지 않는다 */
export const purrBuzz = {
  start: () => {
    purrBuzz.stop();
    if (!feedbackOn()) return;
    if (Platform.OS === 'android') {
      Vibration.vibrate([0, PURR_BUZZ.androidOnMs, PURR_BUZZ.androidOffMs], true);
    } else if (Platform.OS === 'ios') {
      purrTimer = setInterval(
        () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {}),
        PURR_BUZZ.iosIntervalMs,
      );
    }
  },
  stop: () => {
    if (purrTimer) clearInterval(purrTimer);
    purrTimer = null;
    if (Platform.OS === 'android') Vibration.cancel();
  },
};

/** 효과음 하나. 파일이 아직 없거나(null) 설정이 꺼져 있으면 조용히 넘어간다 */
export function useSound(id: SoundId) {
  const source = SOUNDS[id];
  const player = useAudioPlayer(source);
  return useCallback(() => {
    if (source == null || !feedbackOn()) return;
    player.seekTo(0);
    player.play();
  }, [player, source]);
}
