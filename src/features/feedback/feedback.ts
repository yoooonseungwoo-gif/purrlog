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

/**
 * 웹(브라우저) 진동. Android의 Chrome·삼성 인터넷 등에서만 되고, iPhone Safari는 진동을 지원하지 않는다.
 * 브라우저는 화면을 한 번이라도 누른 뒤에만 진동을 허락한다.
 */
const IS_WEB = Platform.OS === 'web';
function webVibrate(pattern: number | number[]) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // 허락되지 않으면 조용히 넘어간다
    }
  }
}

/** 웹에서 쓰는 진동 길이(ms). 앱의 진동 세기와 비슷하게 맞춘 값 */
const WEB_HAPTIC = {
  light: 12,
  soft: 6,
  select: 8,
  success: [15, 60, 15],
} as const;

/** 진동. 설정이 꺼져 있으면 아무것도 하지 않는다 */
export const haptic = {
  light: () => {
    if (!feedbackOn()) return;
    if (IS_WEB) webVibrate(WEB_HAPTIC.light);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  /** 아주 약한 진동 (명상 날숨) */
  soft: () => {
    if (!feedbackOn()) return;
    if (IS_WEB) webVibrate(WEB_HAPTIC.soft);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
  },
  select: () => {
    if (!feedbackOn()) return;
    if (IS_WEB) webVibrate(WEB_HAPTIC.select);
    else Haptics.selectionAsync().catch(() => {});
  },
  success: () => {
    if (!feedbackOn()) return;
    if (IS_WEB) webVibrate([...WEB_HAPTIC.success]);
    else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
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
  /** 웹: 떨림(ms)을 이 간격(ms)으로 반복. 브라우저는 너무 짧은 떨림을 무시하기도 해서 앱보다 조금 길게 */
  webOnMs: 20,
  webIntervalMs: 90,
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
    } else if (IS_WEB) {
      // 브라우저 진동에는 '계속 반복'이 없어서 짧은 떨림을 타이머로 이어 준다
      webVibrate(PURR_BUZZ.webOnMs);
      purrTimer = setInterval(() => webVibrate(PURR_BUZZ.webOnMs), PURR_BUZZ.webIntervalMs);
    }
  },
  stop: () => {
    if (purrTimer) clearInterval(purrTimer);
    purrTimer = null;
    if (Platform.OS === 'android') Vibration.cancel();
    else if (IS_WEB) webVibrate(0);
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
