/**
 * 개발용: 방의 부분을 하나씩 끄고 프레임(Performance Monitor의 UI fps)을 비교하는 스위치.
 * Dev 패널에서만 바꾼다. 저장하지 않는다 (앱을 다시 열면 모두 켜진다)
 */
import { create } from 'zustand';

export const PERF_FLAGS = {
  roomArt: '방 그림',
  furniture: '가구',
  cat: '고양이',
  catAnim: '고양이 움직임',
  catButton: '고양이 버튼',
  front: '앞 소품',
} as const;
export type PerfFlag = keyof typeof PERF_FLAGS;

type State = { off: Partial<Record<PerfFlag, boolean>>; toggle: (f: PerfFlag) => void };

export const usePerfFlags = create<State>((set) => ({
  off: {},
  toggle: (f) => set((s) => ({ off: { ...s.off, [f]: !s.off[f] } })),
}));

/** 이 부분을 그려도 되는지 (Dev 패널에서 끄지 않았으면 true) */
export const usePerfOn = (f: PerfFlag) => usePerfFlags((s) => !s.off[f]);
