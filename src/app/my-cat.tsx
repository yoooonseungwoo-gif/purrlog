import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { CatCreator } from '@/features/cat/cat-creator';
import { useGameStore } from '@/store/game-store';

const SAVED_MESSAGE_MS = 2000;

export default function MyCatScreen() {
  const treats = useGameStore((s) => s.treats);
  const resetData = useGameStore((s) => s.resetData);
  const soundOn = useGameStore((s) => s.soundOn);
  const setSoundOn = useGameStore((s) => s.setSoundOn);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  // 저장 후 잠깐 "Saved!" 표시
  useEffect(() => {
    if (savedAt === null) return;
    const t = setTimeout(() => setSavedAt(null), SAVED_MESSAGE_MS);
    return () => clearTimeout(t);
  }, [savedAt]);

  const confirmReset = () => {
    Alert.alert('Reset data', '모든 데이터를 처음 상태로 되돌릴까요?', [
      { text: '취소', style: 'cancel' },
      { text: '초기화', style: 'destructive', onPress: resetData },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BackHeader title="My Cat" />
      <CatCreator
        onSaved={() => setSavedAt(Date.now())}
        footer={
          <View style={styles.footer}>
            {savedAt !== null && <Text style={styles.saved}>Saved!</Text>}
            <Pressable
              onPress={() => router.push('/activity-log')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.settingRow, pressed && styles.pressed]}>
              <Text style={styles.settingLabel}>Activity log</Text>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>Sound & vibration</Text>
              <Switch
                value={soundOn}
                onValueChange={setSoundOn}
                accessibilityLabel="Sound & vibration"
                trackColor={{ true: '#E8964A' }}
              />
            </View>
            {/* 개발용 */}
            <View style={styles.devArea}>
              <Text style={styles.devText}>Treats: {treats}</Text>
              <Pressable
                onPress={confirmReset}
                style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}>
                <Text style={styles.resetText}>Reset data</Text>
              </Pressable>
            </View>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  footer: { alignItems: 'center', gap: 12, marginTop: 12 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    marginHorizontal: 20,
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
  },
  chevron: { fontSize: 24, lineHeight: 26, color: '#999' },
  settingLabel: { fontSize: 16, fontWeight: '600', color: '#333' },
  saved: { fontSize: 15, fontWeight: '600', color: '#2E8B57' },
  devArea: { alignItems: 'center', gap: 12, marginTop: 32 },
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
