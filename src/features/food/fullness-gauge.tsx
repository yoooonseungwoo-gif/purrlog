import { StyleSheet, Text, View } from 'react-native';

import { ECONOMY } from '@/config/economy';

import { isHungry } from './fullness';

/** 작은 포만감 막대 ("Fullness") */
export function FullnessGauge({ value }: { value: number }) {
  const ratio = value / ECONOMY.fullness.max;
  const hungry = isHungry(value);
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Fullness"
      accessibilityValue={{ min: 0, max: ECONOMY.fullness.max, now: Math.round(value) }}>
      <Text style={styles.label}>Fullness</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${ratio * 100}%` }, hungry && styles.fillHungry]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontSize: 12, color: '#888' },
  track: { width: 70, height: 6, borderRadius: 3, backgroundColor: '#E6E0D8', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3, backgroundColor: '#7FB77E' },
  fillHungry: { backgroundColor: '#E07A5F' },
});
