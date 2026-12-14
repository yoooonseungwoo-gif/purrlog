import { StyleSheet, Text, View } from 'react-native';

import { useGameStore } from '@/store/game-store';

/** 현재 Treats 개수. 그림이 생기면 동그라미를 Treat 아이콘(assets/ui)으로 바꾼다 */
export function TreatsBadge() {
  const treats = useGameStore((s) => s.treats);
  return (
    <View
      style={styles.badge}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${treats} Treats`}>
      <View style={styles.coin} />
      <Text style={styles.count}>{treats}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#FFF1E2',
  },
  coin: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#E8964A',
    borderWidth: 1.5,
    borderColor: '#B4612A',
  },
  count: { fontSize: 16, fontWeight: '800', color: '#7A4A1E', fontVariant: ['tabular-nums'] },
});
