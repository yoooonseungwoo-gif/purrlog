import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';

import type { FactToastState } from './use-fact-toast';

type Props = { toast: FactToastState; onDismiss: () => void };

/** 화면 위쪽에 잠깐 떴다 사라지는 "Did you know?" (탭하면 바로 닫힌다) */
export function FactToast({ toast, onDismiss }: Props) {
  return (
    <View style={styles.spot} pointerEvents="box-none">
      {toast && (
        <Animated.View key={toast.id} entering={FadeInUp.duration(300)} exiting={FadeOutUp.duration(250)}>
          <Pressable
            onPress={onDismiss}
            accessibilityRole="button"
            accessibilityHint="Closes the fact"
            accessibilityLiveRegion="polite"
            style={styles.card}>
            <Text style={styles.head}>🐾 Did you know?</Text>
            <Text style={styles.fact}>{toast.text}</Text>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  spot: { position: 'absolute', top: 8, left: 16, right: 16, alignItems: 'stretch', zIndex: 10 },
  card: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 4,
    borderRadius: 14,
    backgroundColor: 'rgba(255,247,238,0.97)',
    borderWidth: 1,
    borderColor: '#F0D3B4',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  head: { fontSize: 12, fontWeight: '800', color: '#B4612A' },
  fact: { fontSize: 14, lineHeight: 20, color: '#3B2A22' },
});
