import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { useGameStore } from '@/store/game-store';

export default function OptionsScreen() {
  const treats = useGameStore((s) => s.treats);
  const resetData = useGameStore((s) => s.resetData);
  const soundOn = useGameStore((s) => s.soundOn);
  const setSoundOn = useGameStore((s) => s.setSoundOn);

  const confirmReset = () => {
    const message = '모든 데이터를 처음 상태로 되돌릴까요?';
    if (Platform.OS === 'web') {
      if (window.confirm(message)) resetData();
      return;
    }
    Alert.alert('Reset data', message, [
      { text: '취소', style: 'cancel' },
      { text: '초기화', style: 'destructive', onPress: resetData },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BackHeader title="Options" />
      <View style={styles.list}>
        <View style={styles.row}>
          <Text style={styles.label}>Sound & vibration</Text>
          <Switch
            value={soundOn}
            onValueChange={setSoundOn}
            accessibilityLabel="Sound & vibration"
            trackColor={{ true: '#E8964A' }}
          />
        </View>
      </View>
      {/* 개발용 */}
      <View style={styles.devArea}>
        <Text style={styles.devText}>Treats: {treats}</Text>
        <Pressable onPress={confirmReset} style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}>
          <Text style={styles.resetText}>Reset data</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: { paddingHorizontal: 20, paddingTop: 12, gap: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
  },
  label: { fontSize: 16, fontWeight: '600', color: '#333' },
  devArea: { alignItems: 'center', gap: 12, marginTop: 40 },
  devText: { fontSize: 14, color: '#666' },
  resetButton: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, backgroundColor: '#E5484D' },
  resetText: { color: '#fff', fontWeight: '600' },
  pressed: { opacity: 0.7 },
});
