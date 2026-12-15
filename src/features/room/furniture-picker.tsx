import { router } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FURNITURE, type FurnitureId, ownedCount, placedCount } from '@/features/furniture/catalog';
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
  // 목록이 길면 화면 높이의 절반 남짓까지만 차고 그 안에서 스크롤
  const { height } = useWindowDimensions();
  const options = info ? FURNITURE.filter((f) => owned.includes(f.id) && fitsSlot(f, info)) : [];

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
          <>
          {options.every((f) => ownedCount(owned, f.id) <= placedCount(placed, f.id)) && (
            <Text style={styles.allUsed}>Everything you have is already in the room. Buy another in the Shop.</Text>
          )}
          {/* 세로 목록: 왼쪽 그림, 오른쪽 이름·남은 수 */}
          <ScrollView style={{ maxHeight: height * 0.55 }} contentContainerStyle={styles.column}>
            {options.map((f) => {
              // 남은 것만 놓을 수 있다. 다 놓였으면 "All in use"로 보여 주고 누를 수 없다
              const left = ownedCount(owned, f.id) - placedCount(placed, f.id);
              const inUse = left <= 0;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => onPick(f.id)}
                  disabled={inUse}
                  accessibilityRole="button"
                  accessibilityLabel={inUse ? `${f.name}, all in use` : `Place ${f.name}`}
                  accessibilityState={{ disabled: inUse }}
                  style={({ pressed }) => [styles.option, inUse && styles.inUse, pressed && styles.pressed]}>
                  <FurniturePreview item={f} style={styles.preview} />
                  <View style={styles.info}>
                    <Text style={styles.name} numberOfLines={1}>
                      {f.name}
                    </Text>
                    {inUse ? (
                      <Text style={styles.inUseNote}>All in use</Text>
                    ) : (
                      <Text style={styles.moveNote}>{left} left</Text>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
          </>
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
  column: { gap: 8, paddingVertical: 4 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#FAF4EC',
  },
  preview: { width: 72, height: 72 },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '700', color: '#222' },
  moveNote: { fontSize: 13, color: '#888' },
  inUse: { opacity: 0.45 },
  allUsed: { fontSize: 14, color: '#C0583F', textAlign: 'center' },
  inUseNote: { fontSize: 13, fontWeight: '700', color: '#C0583F' },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 12 },
  emptyText: { fontSize: 15, color: '#555' },
  shopButton: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 10, backgroundColor: '#E8964A' },
  shopText: { color: '#fff', fontWeight: '700' },
  cancel: { paddingVertical: 12, alignItems: 'center', marginBottom: 8 },
  cancelText: { fontSize: 15, color: '#666', fontWeight: '600' },
  pressed: { opacity: 0.7 },
});
