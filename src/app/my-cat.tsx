import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenTitle } from '@/components/screen-title';
import { useGameStore } from '@/store/game-store';

export default function MyCatScreen() {
  const treats = useGameStore((s) => s.treats);
  const resetData = useGameStore((s) => s.resetData);

  const confirmReset = () => {
    Alert.alert('Reset data', '모든 데이터를 처음 상태로 되돌릴까요?', [
      { text: '취소', style: 'cancel' },
      { text: '초기화', style: 'destructive', onPress: resetData },
    ]);
  };

  return (
    <ScreenTitle title="My Cat">
      <View style={styles.devArea}>
        <Text style={styles.devText}>Treats: {treats}</Text>
        <Pressable
          onPress={confirmReset}
          style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}>
          <Text style={styles.resetText}>Reset data</Text>
        </Pressable>
      </View>
    </ScreenTitle>
  );
}

const styles = StyleSheet.create({
  devArea: { alignItems: 'center', gap: 12, paddingBottom: 24 },
  devText: { fontSize: 14, color: '#666' },
  resetButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#E5484D',
  },
  pressed: { opacity: 0.7 },
  resetText: { color: '#fff', fontWeight: '600' },
});
