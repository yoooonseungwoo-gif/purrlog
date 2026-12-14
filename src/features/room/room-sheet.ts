/**
 * 방 위에 올라오는 공부·명상 시작 시트. 아래 탭(Study·Meditation)을 누르면 화면을 바꾸지 않고
 * 방으로 돌아와 이 시트를 연다. 이미 공부·명상 중이면 방만 보여 준다 (방 화면이 판단).
 */
import { router } from 'expo-router';
import { create } from 'zustand';

export type RoomSheetKind = 'focus' | 'meditate';

type RoomSheetState = {
  sheet: RoomSheetKind | null;
  open: (kind: RoomSheetKind) => void;
  close: () => void;
};

export const useRoomSheet = create<RoomSheetState>()((set) => ({
  sheet: null,
  open: (sheet) => set({ sheet }),
  close: () => set({ sheet: null }),
}));

/** 방으로 가서 시트를 연다 */
export function openRoomSheet(kind: RoomSheetKind) {
  useRoomSheet.getState().open(kind);
  router.navigate('/');
}
