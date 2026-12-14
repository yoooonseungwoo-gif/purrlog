import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useMeow } from '@/features/feedback/feedback';
import { useGameStore } from '@/store/game-store';

import { CAT_TALK, pickLine, type Situation, timeGreeting } from './cat-talk';

export type Bubble = { id: number; text: string };

type Options = {
  hungry: boolean;
  /** 꾸미기·밥 먹는 중에는 저절로 말하지 않는다 */
  idleEnabled: boolean;
  /** 야옹 소리가 실제로 났을 때 */
  onMeow?: () => void;
};

/**
 * Room 고양이의 말풍선.
 * - 탭하면(talk) 가끔(tapBubbleChance) 지금 상황에 맞는 대사를 잠깐(showMs) 보여 준다.
 *   말풍선이 안 나와도 meow 소리는 상황별 확률로 날 수 있다.
 * - 오랜만에 들어왔거나 Treats를 받았으면 Room을 볼 때 먼저 말한다.
 * - 가끔 저절로 한마디 한다.
 */
export function useCatTalk({ hungry, idleEnabled, onMeow }: Options) {
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [focused, setFocused] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const welcomePending = useRef(false);
  const treatsAt = useRef(0);
  const hungryRef = useRef(hungry);
  const meowSound = useMeow(CAT_TALK.meowCooldownMs);
  const onMeowRef = useRef(onMeow);
  useEffect(() => {
    onMeowRef.current = onMeow;
  }, [onMeow]);
  const meow = useCallback(
    (chance: number) => {
      if (meowSound(chance)) onMeowRef.current?.();
    },
    [meowSound],
  );

  useEffect(() => {
    hungryRef.current = hungry;
  }, [hungry]);

  /** idle: 저절로 말할 때 (덜 운다) */
  const say = useCallback((situation: Situation, idle = false) => {
    meow(CAT_TALK.meowChance[situation] * (idle ? CAT_TALK.meowIdleFactor : 1));
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setBubble({ id: Date.now(), text: pickLine(situation) });
    hideTimer.current = setTimeout(() => setBubble(null), CAT_TALK.showMs);
  }, [meow]);

  /** 지금 말할 상황: 오랜만 > Treats > 배고픔 > 아침·밤 > 그 밖 */
  const choose = useCallback((): Situation => {
    if (welcomePending.current) {
      welcomePending.current = false;
      return 'welcomeBack';
    }
    if (treatsAt.current && Date.now() - treatsAt.current < CAT_TALK.treatsFreshMs) {
      treatsAt.current = 0;
      return 'treats';
    }
    if (hungryRef.current) return 'hungry';
    return timeGreeting(new Date().getHours()) ?? 'anytime';
  }, []);

  /** 특별한 일 없이 평소 상황 (오랜만·Treats 기억은 건드리지 않는다) */
  const everyday = useCallback(
    (): Situation => (hungryRef.current ? 'hungry' : (timeGreeting(new Date().getHours()) ?? 'anytime')),
    [],
  );

  /** 특별한 일이 있으면 꼭 말하고, 탭이면 가끔만 말풍선 */
  const talk = useCallback(() => say(choose()), [say, choose]);
  const tap = useCallback(() => {
    if (Math.random() < CAT_TALK.tapBubbleChance) say(choose());
    else meow(CAT_TALK.meowChance[everyday()]);
  }, [say, choose, meow, everyday]);

  // 오랜만인지: 앱을 열 때와 다시 앞으로 올 때 확인하고, 나갈 때 시각을 남긴다
  useEffect(() => {
    const check = () => {
      const { lastVisitAt, touchVisit } = useGameStore.getState();
      if (lastVisitAt > 0 && Date.now() - lastVisitAt > CAT_TALK.welcomeBackHours * 3_600_000) {
        welcomePending.current = true;
      }
      touchVisit();
    };
    check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
      else useGameStore.getState().touchVisit();
    });
    return () => sub.remove();
  }, []);

  // Treats가 늘면 기억해 두었다가 축하 (Room을 보고 있으면 바로)
  useEffect(
    () =>
      useGameStore.subscribe((s, prev) => {
        if (s.treats <= prev.treats) return;
        treatsAt.current = Date.now();
      }),
    [],
  );

  // Room을 볼 때: 특별한 일이 있으면 먼저 말한다
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      const t = setTimeout(() => {
        if (welcomePending.current || treatsAt.current) talk();
      }, 600);
      return () => {
        clearTimeout(t);
        setFocused(false);
      };
    }, [talk]),
  );

  // 보고 있는 동안 가끔 저절로 한마디 (Treats를 받은 순간도 여기서 바로 잡는다)
  useEffect(() => {
    if (!focused || !idleEnabled) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const wait = CAT_TALK.idleMinMs + Math.random() * (CAT_TALK.idleMaxMs - CAT_TALK.idleMinMs);
      timer = setTimeout(() => {
        say(choose(), true);
        schedule();
      }, wait);
    };
    schedule();
    const unsub = useGameStore.subscribe((s, prev) => {
      if (s.treats > prev.treats) setTimeout(talk, 400);
    });
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [focused, idleEnabled, talk, say, choose]);

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    [],
  );

  return { bubble, tap };
}
