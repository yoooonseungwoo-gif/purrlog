import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TreatsBadge } from '@/components/treats-badge';
import { haptic, useSound } from '@/features/feedback/feedback';
import { useGameStore } from '@/store/game-store';

import { FURNITURE, type Furniture, furniturePrice, SLOT_LABEL } from './catalog';
import { FurniturePreview } from './furniture-preview';

export function ShopScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Shop</Text>
        <View style={styles.badgeSpot}>
          <TreatsBadge />
        </View>
      </View>
      <FlatList
        data={FURNITURE}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.columns}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <ShopCard item={item} />}
      />
    </SafeAreaView>
  );
}

function ShopCard({ item }: { item: Furniture }) {
  const owned = useGameStore((s) => s.ownedFurniture.includes(item.id));
  const treats = useGameStore((s) => s.treats);
  const buyFurniture = useGameStore((s) => s.buyFurniture);
  const playBuy = useSound('buy');

  const price = furniturePrice(item.id);
  const affordable = treats >= price;

  const buy = () => {
    if (buyFurniture(item.id)) {
      haptic.success();
      playBuy();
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

      {owned ? (
        <>
          <Text style={styles.owned}>Owned</Text>
          <Pressable
            onPress={placeInRoom}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.placeButton, pressed && styles.pressed]}>
            <Text style={styles.buttonText}>Place in room</Text>
          </Pressable>
        </>
      ) : affordable ? (
        <Pressable
          onPress={buy}
          accessibilityRole="button"
          accessibilityLabel={`Buy ${item.name} for ${price} Treats`}
          style={({ pressed }) => [styles.button, styles.buyButton, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>Buy</Text>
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
  safe: { flex: 1 },
  header: { marginTop: 16, marginBottom: 8, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700', textAlign: 'center' },
  badgeSpot: { position: 'absolute', right: 16 },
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
