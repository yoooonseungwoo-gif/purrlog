import { router } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FURNITURE, type FurnitureId } from '@/features/furniture/catalog';
import { FurniturePreview } from '@/features/furniture/furniture-preview';

import { fitsSlot, ROOM_SLOTS, type SlotId } from './room-layout';

type Props = {
  slot: SlotId | null;
  owned: readonly FurnitureId[];
  placed: Partial<Record<SlotId, FurnitureId>>;
  onPick: (id: FurnitureId) => void;
  onClose: () => void;
};

/** 빈 슬롯을 눌렀을 때: 그 자리에 맞는 가진 가구 목록 */
export function FurniturePicker({ slot, owned, placed, onPick, onClose }: Props) {
  const info = slot ? ROOM_SLOTS[slot] : null;
  const options = info ? FURNITURE.filter((f) => owned.includes(f.id) && fitsSlot(f, info)) : [];
  const placedIn = (id: FurnitureId) =>
    (Object.keys(placed) as SlotId[]).find((k) => placed[k] === id);

  return (
    <Modal visible={slot !== null} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <Text style={styles.title}>{info?.label}</Text>
        {options.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>You don&apos;t have furniture for this spot yet.</Text>
            <Pressable
              onPress={() => {
                onClose();
                router.navigate('/shop');
              }}
              style={({ pressed }) => [styles.shopButton, pressed && styles.pressed]}>
              <Text style={styles.shopText}>Go to Shop</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView horizontal contentContainerStyle={styles.row} showsHorizontalScrollIndicator={false}>
            {options.map((f) => {
              const elsewhere = placedIn(f.id);
              return (
                <Pressable
                  key={f.id}
                  onPress={() => onPick(f.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Place ${f.name}`}
                  style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                  <FurniturePreview item={f} style={styles.preview} />
                  <Text style={styles.name} numberOfLines={1}>
                    {f.name}
                  </Text>
                  {elsewhere && <Text style={styles.moveNote}>Move from {ROOM_SLOTS[elsewhere].label}</Text>}
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        <Pressable onPress={onClose} style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 18,
    paddingHorizontal: 16,
    gap: 12,
  },
  title: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  row: { gap: 12, paddingVertical: 4 },
  option: { width: 120, gap: 4 },
  preview: { width: 120, height: 120 },
  name: { fontSize: 14, fontWeight: '700', color: '#222' },
  moveNote: { fontSize: 11, color: '#888' },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 12 },
  emptyText: { fontSize: 15, color: '#555' },
  shopButton: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 10, backgroundColor: '#E8964A' },
  shopText: { color: '#fff', fontWeight: '700' },
  cancel: { paddingVertical: 12, alignItems: 'center', marginBottom: 8 },
  cancelText: { fontSize: 15, color: '#666', fontWeight: '600' },
  pressed: { opacity: 0.7 },
});
