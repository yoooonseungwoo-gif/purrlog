import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';

import { openRoomSheet, type RoomSheetKind } from './room-sheet';

/**
 * Study·Meditation 탭 자리. 휴대폰에서는 탭을 눌러도 화면이 바뀌지 않고(disabled) 방에서 시트가 열린다.
 * 그래도 이 화면이 열리면(웹 등) 바로 방으로 돌아가 시트를 연다.
 */
export function RoomShortcut({ kind }: { kind: RoomSheetKind }) {
  useFocusEffect(
    useCallback(() => {
      openRoomSheet(kind);
    }, [kind]),
  );
  return <View style={{ flex: 1, backgroundColor: '#F6E9D7' }} />;
}
