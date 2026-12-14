/**
 * 함께 쉬기(명상) 진행 상태. 방 화면과 Meditation 탭이 같이 쓴다 (저장하지 않음: 앱을 끄면 사라진다).
 * 시간이 끝났는지 판정하고 소리·화면 켜짐을 맡는 것은 useMeditationRunner (방 화면에서 한 번만 쓴다).
 */
import { type AudioPlayer, useAudioPlayer } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { create } from 'zustand';

import { meditationReward } from '@/config/economy';
import { feedbackOn } from '@/features/feedback/feedback';
import { useGameStore } from '@/store/game-store';

import { useBreathCycle } from './use-breath-cycle';

/** 골골송 음량 (0~1) */
const PURR_VOLUME = 0.25;
const PURR = require('@/assets/sound/purr.mp3');
const KEEP_AWAKE_TAG = 'rest-together';

export type MeditationRun = {
  minutes: number;
  startedAt: number;
  endsAt: number;
  /** 개발용 빠르기 (시간만 빨라지고 숨 쉬는 속도는 그대로) */
  speed: number;
  inhaleSec: number;
  exhaleSec: number;
  /** 포모도로 쉬는 시간의 1분 호흡이면 true (끝나도 결과 카드 없이 쉬는 화면으로 돌아간다) */
  fromBreak: boolean;
};

export type MeditationResult =
  | { kind: 'done'; minutes: number; treats: number; capped: boolean; factIndex: number }
  | { kind: 'stopped'; loggedMinutes: number };

type MeditationState = {
  run: MeditationRun | null;
  result: MeditationResult | null;
  /** 쉬는 시간 호흡을 끝까지 했을 때 받은 Treats (안 했으면 null) */
  breakBreath: number | null;
  start: (opts: Omit<MeditationRun, 'startedAt' | 'endsAt'>) => void;
  /** 시간이 다 됐을 때 */
  complete: () => void;
  /**
   * 중간에 그만두기. 그때까지 한 분은 기록에 남는다 (보상 없음).
   * 'end': End 버튼 → 시무룩한 결과 카드, 'leave': 화면을 떠남 → 카드 없이 조용히
   */
  stop: (how: 'end' | 'leave') => void;
  clearResult: () => void;
  clearBreakBreath: () => void;
};

/** 시작부터 지금까지 명상한 분 (끝난 분만, 개발용 빠르게 포함) */
const meditatedMinutes = (r: MeditationRun, now: number) =>
  Math.min(r.minutes, Math.max(0, Math.floor(((Math.min(now, r.endsAt) - r.startedAt) * r.speed) / 60_000)));

export const useMeditation = create<MeditationState>()((set, get) => ({
  run: null,
  result: null,
  breakBreath: null,

  start: (opts) => {
    const startedAt = Date.now();
    set({
      run: { ...opts, startedAt, endsAt: startedAt + (opts.minutes * 60_000) / opts.speed },
      result: null,
      breakBreath: opts.fromBreak ? null : get().breakBreath,
    });
  },

  complete: () => {
    const r = get().run;
    if (!r) return;
    const game = useGameStore.getState();
    const treats = game.completeRest(r.minutes);
    if (r.fromBreak) {
      set({ run: null, breakBreath: treats });
      return;
    }
    set({
      run: null,
      result: {
        kind: 'done',
        minutes: r.minutes,
        treats,
        capped: treats < meditationReward(r.minutes),
        factIndex: game.drawFact(),
      },
    });
  },

  stop: (how) => {
    const r = get().run;
    if (!r) return;
    const logged = meditatedMinutes(r, Date.now());
    useGameStore.getState().logRest(logged);
    set({
      run: null,
      result: how === 'end' && !r.fromBreak ? { kind: 'stopped', loggedMinutes: logged } : get().result,
    });
  },

  clearResult: () => set({ result: null }),
  clearBreakBreath: () => set({ breakBreath: null }),
}));

/** 골골송을 작게 반복 재생. player는 네이티브 오디오 객체라 속성을 바꿔도 된다 (expo-audio에 loop 옵션이 없음) */
function startPurr(player: AudioPlayer) {
  player.loop = true;
  player.volume = PURR_VOLUME;
  player.seekTo(0);
  player.play();
}

/**
 * 명상 진행: 숨쉬기 주기, 남은 시간, 끝나면 완료, 골골송, 화면 켜짐 유지.
 * 방 화면에서 한 번만 쓴다.
 */
export function useMeditationRunner() {
  const run = useMeditation((s) => s.run);
  const complete = useMeditation((s) => s.complete);
  const [now, setNow] = useState(() => Date.now());
  const player = useAudioPlayer(PURR);
  const { phase, level } = useBreathCycle(
    run !== null,
    (run?.inhaleSec ?? 4) * 1000,
    (run?.exhaleSec ?? 6) * 1000,
  );

  useEffect(() => {
    if (!run) return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    if (feedbackOn()) startPurr(player);
    const tick = setInterval(() => setNow(Date.now()), 500);
    const done = setTimeout(complete, Math.max(0, run.endsAt - Date.now()));
    return () => {
      clearInterval(tick);
      clearTimeout(done);
      try {
        player.pause();
      } catch {
        // 화면을 닫는 중이면 플레이어가 이미 정리되었을 수 있다
      }
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [run, complete, player]);

  const remainingMs = run ? Math.max(0, run.endsAt - now) * run.speed : 0;
  return { run, phase, level, remainingMs };
}
