import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = { fact: string | null; onClose: () => void };

/** 쪽지를 열면 나오는 오늘의 사실 */
export function NoteSheet({ fact, onClose }: Props) {
  return (
    <Modal visible={fact !== null} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <View style={styles.card}>
          <Text style={styles.head}>📜 Today&apos;s note</Text>
          <Text style={styles.sub}>Did you know?</Text>
          <Text style={styles.fact}>{fact}</Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
            <Text style={styles.buttonText}>Got it</Text>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  card: {
    alignSelf: 'stretch',
    padding: 20,
    gap: 8,
    borderRadius: 18,
    backgroundColor: '#FFFDF6',
    borderWidth: 1.5,
    borderColor: '#E3C9A6',
  },
  head: { fontSize: 17, fontWeight: '800', color: '#3B2A22' },
  sub: { fontSize: 13, fontWeight: '800', color: '#B4612A', marginTop: 4 },
  fact: { fontSize: 16, lineHeight: 23, color: '#3B2A22' },
  button: {
    marginTop: 10,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#E8964A',
  },
  buttonText: { fontSize: 15, fontWeight: '800', color: '#fff' },
  pressed: { opacity: 0.7 },
});
