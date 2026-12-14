import { type AudioSource, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';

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

/** 설정에서 '소리와 진동'이 켜져 있는지 (이벤트 처리 중에 부른다) */
export const feedbackOn = () => useGameStore.getState().soundOn;

/** 진동. 설정이 꺼져 있으면 아무것도 하지 않는다 */
export const haptic = {
  light: () => {
    if (feedbackOn()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  select: () => {
    if (feedbackOn()) Haptics.selectionAsync().catch(() => {});
  },
  success: () => {
    if (feedbackOn())
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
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
