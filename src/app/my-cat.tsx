import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { CatCreator } from '@/features/cat/cat-creator';

const SAVED_MESSAGE_MS = 2000;

export default function MyCatScreen() {
  const [savedAt, setSavedAt] = useState<number | null>(null);

  // 저장 후 잠깐 "Saved!" 표시
  useEffect(() => {
    if (savedAt === null) return;
    const t = setTimeout(() => setSavedAt(null), SAVED_MESSAGE_MS);
    return () => clearTimeout(t);
  }, [savedAt]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BackHeader title="My Cat" />
      <CatCreator
        onSaved={() => setSavedAt(Date.now())}
        footer={
          <View style={styles.footer}>
            {savedAt !== null && <Text style={styles.saved}>Saved!</Text>}
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  footer: { alignItems: 'center', gap: 12, marginTop: 12 },
  saved: { fontSize: 15, fontWeight: '600', color: '#2E8B57' },
});
