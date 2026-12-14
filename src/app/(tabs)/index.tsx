import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TreatsBadge } from '@/components/treats-badge';
import type { Mood } from '@/features/cat/cat-layers';
import { PettableCat } from '@/features/cat/pettable-cat';
import { useGameStore } from '@/store/game-store';

// 개발용: 표정 확인 버튼
const MOODS: { id: Mood; label: string }[] = [
  { id: 'neutral', label: '기본' },
  { id: 'happy', label: '기쁨' },
  { id: 'sleepy', label: '졸림' },
];

export default function RoomScreen() {
  const cat = useGameStore((s) => s.cat);
  const [mood, setMood] = useState<Mood>('neutral');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Room</Text>
        <View style={styles.badgeSpot}>
          <TreatsBadge />
        </View>
      </View>
      <View style={styles.center}>
        <PettableCat furColor={cat.furColor} pattern={cat.pattern} mood={mood} size={260} />
        <Text style={styles.name}>{cat.name}</Text>
        {/* 개발용: 쓰다듬기 결과 확인 */}
        <Text style={styles.stats}>Affection {cat.affection}</Text>
      </View>
      <View style={styles.devRow}>
        {MOODS.map((m) => (
          <Pressable
            key={m.id}
            onPress={() => setMood(m.id)}
            style={[styles.devButton, mood === m.id && styles.devButtonOn]}>
            <Text style={[styles.devText, mood === m.id && styles.devTextOn]}>{m.label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { marginTop: 16, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700', textAlign: 'center' },
  badgeSpot: { position: 'absolute', right: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  name: { fontSize: 18, fontWeight: '600' },
  stats: { fontSize: 13, color: '#888' },
  devRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingBottom: 24 },
  devButton: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#eee' },
  devButtonOn: { backgroundColor: '#333' },
  devText: { color: '#333' },
  devTextOn: { color: '#fff' },
});
