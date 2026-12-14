import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

/** 따로 열리는 화면의 머리: 왼쪽 뒤로 가기(‹), 가운데 제목 */
export function BackHeader({ title }: { title: string }) {
  return (
    <View style={styles.header}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={12}
        style={({ pressed }) => [styles.side, pressed && styles.pressed]}>
        <Text style={styles.backText}>‹</Text>
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.side} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingHorizontal: 16 },
  side: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 34, lineHeight: 38, color: '#333' },
  title: { flex: 1, fontSize: 26, fontWeight: '700', textAlign: 'center' },
  pressed: { opacity: 0.7 },
});
