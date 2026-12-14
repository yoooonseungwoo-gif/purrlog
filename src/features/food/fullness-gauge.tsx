import { StyleSheet, Text, View } from 'react-native';

import { ECONOMY } from '@/config/economy';

import { isHungry } from './fullness';

/** 작은 포만감 막대 ("Fullness") */
/** wide: 남는 너비를 다 쓰고 숫자(%)도 보여 준다. icon: 글자 대신 작은 그림 (한 줄 상태바) */
export function FullnessGauge({ value, wide = false, icon = false }: { value: number; wide?: boolean; icon?: boolean }) {
  const ratio = value / ECONOMY.fullness.max;
  const hungry = isHungry(value);
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Fullness"
      accessibilityValue={{ min: 0, max: ECONOMY.fullness.max, now: Math.round(value) }}>
      {icon ? <Text style={styles.icon}>🍚</Text> : <Text style={styles.label}>Fullness</Text>}
      <View style={[styles.track, wide && styles.trackWide]}>
        <View style={[styles.fill, { width: `${ratio * 100}%` }, hungry && styles.fillHungry]} />
      </View>
      {wide && <Text style={[styles.value, hungry && styles.valueHungry]}>{Math.round(ratio * 100)}%</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontSize: 12, fontWeight: '600', color: '#888' },
  icon: { fontSize: 13 },
  trackWide: { flex: 1, width: undefined, height: 8, borderRadius: 4 },
  value: { width: 38, textAlign: 'right', fontSize: 12, fontWeight: '700', color: '#5E8F5D', fontVariant: ['tabular-nums'] },
  valueHungry: { color: '#C0583F' },
  track: { width: 70, height: 6, borderRadius: 3, backgroundColor: '#E6E0D8', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3, backgroundColor: '#7FB77E' },
  fillHungry: { backgroundColor: '#E07A5F' },
});
