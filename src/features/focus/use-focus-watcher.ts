import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useGameStore } from '@/store/game-store';

import { focusEndsAt, judgeFocus } from './focus-timer';

const KEEP_AWAKE_TAG = 'focus-timer';

/** 지금 시각으로 판정해서 끝났으면 끝내고, 진행 중이면 백그라운드 기록을 지운다 */
function evaluateFocus() {
  const { focusSession: s, endFocus, setFocusBackgroundAt } = useGameStore.getState();
  if (!s) return;
  const verdict = judgeFocus(s, Date.now());
  if (verdict === 'failed') endFocus('away');
  else if (verdict === 'done') endFocus('done');
  else if (s.backgroundAt !== null) setFocusBackgroundAt(null);
}

/**
 * 집중 타이머 감시 (탭 화면 전체에서 한 번만 쓴다).
 * - 집중하는 동안 화면이 저절로 꺼지지 않게 한다
 * - 앱이 백그라운드로 가면 시각을 기록하고, 돌아오면 허용 시간을 넘겼는지 판정한다
 * - 앱 안에 있을 때 목표 시간이 되면 완료한다
 * - 앱을 껐다 켰을 때도 저장된 기록으로 판정한다
 */
export function useFocusWatcher() {
  const session = useGameStore((s) => s.focusSession);
  const running = session !== null;

  useEffect(() => {
    if (!running) return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [running]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const { focusSession: s, setFocusBackgroundAt } = useGameStore.getState();
      if (!s) return;
      // iOS의 'inactive'(알림 센터·제어 센터 등)는 무시하고 'background'만 센다
      if (state === 'background') {
        if (s.backgroundAt === null) setFocusBackgroundAt(Date.now());
      } else if (state === 'active') {
        evaluateFocus();
      }
    });
    return () => sub.remove();
  }, []);

  // 앱을 다시 켰을 때 / 새 세션이 시작됐을 때 한 번 판정
  const startedAt = session?.startedAt;
  useEffect(() => {
    if (startedAt !== undefined && AppState.currentState === 'active') evaluateFocus();
  }, [startedAt]);

  // 앱 안에 있는 동안 목표 시각이 되면 완료
  useEffect(() => {
    if (!session || session.backgroundAt !== null) return;
    const wait = Math.max(0, focusEndsAt(session) - Date.now());
    const t = setTimeout(evaluateFocus, wait + 50);
    return () => clearTimeout(t);
  }, [session]);
}
