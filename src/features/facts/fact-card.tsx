import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { en } from '@/i18n/en';

type Props = {
  /** en.catFacts 번호 */
  index: number;
  /** 어두운 화면(명상)용 */
  dark?: boolean;
  /** 보상 연출이 끝난 뒤 나오도록 늦추는 시간(ms) */
  delayMs?: number;
};

/** "Did you know?" 고양이 사실 카드 */
export function FactCard({ index, dark = false, delayMs = 900 }: Props) {
  const fact = en.catFacts[index];
  if (!fact) return null;
  return (
    <Animated.View entering={FadeInUp.delay(delayMs).duration(400)} style={[styles.card, dark && styles.cardDark]}>
      <View style={styles.headRow}>
        <Text style={styles.paw}>🐾</Text>
        <Text style={[styles.head, dark && styles.headDark]}>Did you know?</Text>
      </View>
      <Text style={[styles.fact, dark && styles.factDark]}>{fact}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'stretch',
    marginTop: 8,
    padding: 14,
    gap: 6,
    borderRadius: 14,
    backgroundColor: '#FFF7EE',
    borderWidth: 1,
    borderColor: '#F0D3B4',
  },
  cardDark: { backgroundColor: '#221F2E', borderColor: '#3A3550' },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  paw: { fontSize: 13 },
  head: { fontSize: 13, fontWeight: '800', color: '#B4612A' },
  headDark: { color: '#B8ABEB' },
  fact: { fontSize: 15, lineHeight: 21, color: '#3B2A22' },
  factDark: { color: '#EDE7F6' },
});
