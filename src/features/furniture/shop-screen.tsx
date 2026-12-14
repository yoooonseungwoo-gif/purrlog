import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/screen-header';
import { pickFrom } from '@/features/facts/fact-config';
import { FactToast } from '@/features/facts/fact-toast';
import { useFactToast } from '@/features/facts/use-fact-toast';
import { haptic, useSound } from '@/features/feedback/feedback';
import { en } from '@/i18n/en';
import { useGameStore } from '@/store/game-store';

import {
  FURNITURE,
  type Furniture,
  type FurnitureId,
  furniturePrice,
  ownedCount,
  placedCount,
  SLOT_LABEL,
} from './catalog';
import { FurniturePreview } from './furniture-preview';

/** 그 가구와 이어지는 고양이 사실 (없으면 null) */
const furnitureFacts: Partial<Record<FurnitureId, readonly string[]>> = en.behaviorFacts.furniture;

export function ShopScreen() {
  const { toast, showFact, dismiss } = useFactToast();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Shop" />
      <View style={styles.body}>
        <FlatList
          data={FURNITURE}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.columns}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <ShopCard item={item} onBought={() => showFact(pickFrom(furnitureFacts[item.id] ?? []))} />
          )}
        />
        <FactToast toast={toast} onDismiss={dismiss} />
      </View>
    </SafeAreaView>
  );
}

function ShopCard({ item, onBought }: { item: Furniture; onBought: () => void }) {
  const owned = useGameStore((s) => ownedCount(s.ownedFurniture, item.id));
  const placed = useGameStore((s) => placedCount(s.placedFurniture, item.id));
  const treats = useGameStore((s) => s.treats);
  const buyFurniture = useGameStore((s) => s.buyFurniture);
  const playBuy = useSound('buy');

  const price = furniturePrice(item.id);
  const affordable = treats >= price;

  const buy = () => {
    if (buyFurniture(item.id)) {
      haptic.success();
      playBuy();
      onBought();
    }
  };

  const placeInRoom = () => {
    // Room 탭으로 이동. place 값은 배치 기능에서 쓸 예정
    router.navigate({ pathname: '/', params: { place: item.id } });
  };

  return (
    <View style={styles.card}>
      <FurniturePreview item={item} style={styles.preview} />
      <Text style={styles.name} numberOfLines={1}>
        {item.name}
      </Text>
      <View style={styles.metaRow}>
        <Text style={styles.slot}>{SLOT_LABEL[item.slot]}</Text>
        <View style={styles.price}>
          <View style={styles.coin} />
          <Text style={styles.priceText}>{price}</Text>
        </View>
      </View>

      {owned > 0 && (
        <>
          <Text style={styles.owned}>
            Owned ×{owned} · {placed} in room
          </Text>
          {placed < owned ? (
            <Pressable
              onPress={placeInRoom}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, styles.placeButton, pressed && styles.pressed]}>
              <Text style={styles.buttonText}>Place in room</Text>
            </Pressable>
          ) : (
            <View
              style={[styles.button, styles.disabledButton]}
              accessibilityRole="button"
              accessibilityState={{ disabled: true }}>
              <Text style={styles.disabledText}>All in room</Text>
            </View>
          )}
        </>
      )}
      {affordable ? (
        <Pressable
          onPress={buy}
          accessibilityRole="button"
          accessibilityLabel={`Buy ${item.name} for ${price} Treats`}
          style={({ pressed }) => [styles.button, styles.buyButton, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>{owned > 0 ? 'Buy another' : 'Buy'}</Text>
        </Pressable>
      ) : (
        <View
          style={[styles.button, styles.disabledButton]}
          accessibilityRole="button"
          accessibilityState={{ disabled: true }}>
          <Text style={styles.disabledText}>Not enough treats</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  safe: { flex: 1 },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  columns: { gap: 12 },
  card: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    gap: 6,
  },
  preview: { width: '100%', aspectRatio: 1 },
  name: { fontSize: 15, fontWeight: '700', color: '#222', marginTop: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  slot: { fontSize: 12, color: '#888' },
  price: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  coin: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E8964A',
    borderWidth: 1.5,
    borderColor: '#B4612A',
  },
  priceText: { fontSize: 15, fontWeight: '800', color: '#7A4A1E' },
  owned: { fontSize: 13, fontWeight: '700', color: '#2E8B57', textAlign: 'center' },
  button: { marginTop: 4, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  buyButton: { backgroundColor: '#E8964A' },
  placeButton: { backgroundColor: '#333' },
  disabledButton: { backgroundColor: '#eee' },
  buttonText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  disabledText: { fontSize: 13, fontWeight: '600', color: '#999' },
  pressed: { opacity: 0.7 },
});
