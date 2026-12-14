import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/screen-header';
import { ECONOMY } from '@/config/economy';
import { currentFullness, type FoodKind, isFull, isHungry } from '@/features/food/fullness';
import { FullnessGauge } from '@/features/food/fullness-gauge';
import { useFeeding } from '@/features/food/use-feeding';
import { useNow } from '@/features/food/use-now';
import { haptic, useSound } from '@/features/feedback/feedback';
import { dailyFact } from '@/features/facts/fact-config';
import { FactToast } from '@/features/facts/fact-toast';
import { NoteSheet } from '@/features/facts/note-sheet';
import { useFactToast } from '@/features/facts/use-fact-toast';
import { useCatTalk } from '@/features/talk/use-cat-talk';
import { todayKey } from '@/utils/date';
import type { Mood } from '@/features/cat/cat-layers';
import { furnitureById, type FurnitureId } from '@/features/furniture/catalog';
import { useGameStore } from '@/store/game-store';

import { FurniturePicker } from './furniture-picker';
import { ROOM_ASPECT, SLOT_DRAW_ORDER, type SlotId } from './room-layout';
import { RoomView } from './room-view';
import { useCatPerch } from './use-cat-perch';

// 개발용: 표정 확인 버튼
const MOODS: { id: Mood; label: string }[] = [
  { id: 'neutral', label: '기본' },
  { id: 'happy', label: '기쁨' },
  { id: 'sleepy', label: '졸림' },
];

/** 포만감 표시를 새로 계산하는 간격(ms) */
const FULLNESS_REFRESH_MS = 30_000;

const FOODS: { kind: FoodKind; label: string }[] = [
  { kind: 'meal', label: 'Meal' },
  { kind: 'snack', label: 'Snack' },
];

const tap = haptic.select;

export function RoomScreen() {
  const cat = useGameStore((s) => s.cat);
  const owned = useGameStore((s) => s.ownedFurniture);
  const placed = useGameStore((s) => s.placedFurniture);
  const placeFurniture = useGameStore((s) => s.placeFurniture);
  const removeFurniture = useGameStore((s) => s.removeFurniture);
  const treats = useGameStore((s) => s.treats);
  const fullnessAt = useGameStore((s) => s.fullnessAt);
  const feedCat = useGameStore((s) => s.feedCat);
  const now = useNow(FULLNESS_REFRESH_MS);
  const noteDate = useGameStore((s) => s.noteDate);
  const openNote = useGameStore((s) => s.openNote);
  const [noteFact, setNoteFact] = useState<string | null>(null);
  const noteWaiting = noteDate !== todayKey(new Date(now)) && noteFact === null;
  const { toast, onBehavior, dismiss } = useFactToast();
  // 밥을 주면 fullnessAt이 바뀌므로 그때 바로 다시 계산된다
  const fullness = currentFullness(cat.fullness, fullnessAt, Math.max(now, fullnessAt));
  const { feeding, start: startFeeding } = useFeeding();
  const playEat = useSound('eat');
  const eatingNow = feeding?.phase === 'eat';
  useEffect(() => {
    if (eatingNow) {
      playEat();
      onBehavior('eat');
    }
  }, [eatingNow, playEat, onBehavior]);

  const [mood, setMood] = useState<Mood>('neutral');
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  const [decorating, setDecorating] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<SlotId | null>(null);
  const [pickerSlot, setPickerSlot] = useState<SlotId | null>(null);

  // 가게의 'Place in room'으로 왔을 때: 그 가구를 놓을 자리를 고르는 중
  const { place } = useLocalSearchParams<{ place?: string }>();
  const pendingItem = furnitureById(place ?? '');
  const pending = pendingItem && owned.includes(pendingItem.id) ? pendingItem : null;
  const clearPending = () => router.setParams({ place: undefined });

  const towerSlots = SLOT_DRAW_ORDER.filter((id) => !!furnitureById(placed[id] ?? '')?.perch);
  const { perch, togglePerch } = useCatPerch(towerSlots);
  useEffect(() => {
    if (perch) onBehavior('perch');
  }, [perch, onBehavior]);

  const showDecorate = decorating || pending !== null;

  const place_ = (slot: SlotId, id: FurnitureId) => {
    placeFurniture(slot, id);
    tap();
  };

  const onSlotPress = (slot: SlotId) => {
    if (pending) {
      place_(slot, pending.id);
      setDecorating(true);
      clearPending();
      return;
    }
    if (placed[slot]) setSelectedSlot((s) => (s === slot ? null : slot));
    else {
      setSelectedSlot(null);
      setPickerSlot(slot);
    }
  };

  const toggleDecorate = () => {
    if (showDecorate) {
      setDecorating(false);
      setSelectedSlot(null);
      if (pending) clearPending();
    } else setDecorating(true);
  };

  const feed = (kind: FoodKind) => {
    if (feeding || !feedCat(kind)) return;
    haptic.light();
    startFeeding(kind);
  };

  // 표정: 밥 먹는 중 > 개발용 버튼 > 배고픔
  const eatingMood: Mood | null =
    feeding && (feeding.phase === 'eat' || feeding.phase === 'back')
      ? feeding.kind === 'snack'
        ? 'happy'
        : 'neutral'
      : null;
  const shownMood: Mood = eatingMood ?? (mood !== 'neutral' ? mood : isHungry(fullness) ? 'sad' : 'neutral');

  const { bubble, tap: tapCat } = useCatTalk({
    hungry: isHungry(fullness),
    idleEnabled: !showDecorate && feeding === null,
    onMeow: () => onBehavior('meow'),
  });

  const roomWidth = area ? Math.min(area.w - 24, area.h / ROOM_ASPECT) : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Room" />

      <Text style={styles.hint}>
        {pending ? `Pick a spot for ${pending.name}` : showDecorate ? 'Tap + to add, tap furniture to remove' : ' '}
      </Text>

      <View style={styles.area} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {roomWidth > 0 && (
          <RoomView
            width={roomWidth}
            placed={placed}
            cat={cat}
            mood={shownMood}
            perch={perch}
            feeding={feeding}
            bubble={bubble}
            onCatTap={tapCat}
            onCatBehavior={onBehavior}
            onNoteOpen={
              noteWaiting
                ? () => {
                    haptic.light();
                    setNoteFact(dailyFact());
                    openNote();
                  }
                : null
            }
            decorating={showDecorate}
            pending={pending}
            selectedSlot={selectedSlot}
            onSlotPress={onSlotPress}
            onRemove={(slot) => {
              removeFurniture(slot);
              setSelectedSlot(null);
              tap();
            }}
          />
        )}
        <FactToast toast={toast} onDismiss={dismiss} />
      </View>

      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {cat.name}
            </Text>
            <Text style={styles.affection} accessibilityLabel={`Affection ${cat.affection}`}>
              ♥ {cat.affection}
            </Text>
          </View>
          <Pressable
            onPress={toggleDecorate}
            accessibilityRole="button"
            style={({ pressed }) => [styles.decorate, showDecorate && styles.decorateOn, pressed && styles.pressed]}>
            <Text style={[styles.decorateText, showDecorate && styles.decorateTextOn]}>
              {showDecorate ? 'Done' : 'Decorate'}
            </Text>
          </Pressable>
        </View>

        <FullnessGauge value={fullness} wide />

        <View style={styles.foodRow}>
          {FOODS.map(({ kind, label }) => {
            const price = ECONOMY.foodPrice[kind];
            const full = ECONOMY.food[kind].fullness > 0 && isFull(fullness);
            const disabled = feeding !== null || treats < price || full;
            return (
              <Pressable
                key={kind}
                onPress={() => feed(kind)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityState={{ disabled }}
                accessibilityLabel={`${label}, ${price} Treats`}
                style={({ pressed }) => [styles.foodButton, disabled && styles.foodDisabled, pressed && styles.pressed]}>
                <Text style={[styles.foodText, disabled && styles.foodTextDisabled]}>
                  {full ? 'Full' : label}
                </Text>
                <View style={styles.coin} />
                <Text style={[styles.foodPrice, disabled && styles.foodTextDisabled]}>{price}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {__DEV__ && (
        <View style={styles.devRow}>
          {MOODS.map((m) => (
            <Pressable
              key={m.id}
              onPress={() => setMood(m.id)}
              style={[styles.devButton, mood === m.id && styles.devButtonOn]}>
              <Text style={[styles.devText, mood === m.id && styles.devTextOn]}>{m.label}</Text>
            </Pressable>
          ))}
          {towerSlots.length > 0 && (
            <Pressable onPress={togglePerch} style={[styles.devButton, perch && styles.devButtonOn]}>
              <Text style={[styles.devText, perch && styles.devTextOn]}>타워</Text>
            </Pressable>
          )}
        </View>
      )}

      <NoteSheet fact={noteFact} onClose={() => setNoteFact(null)} />

      <FurniturePicker
        slot={pickerSlot}
        owned={owned}
        placed={placed}
        onClose={() => setPickerSlot(null)}
        onPick={(id) => {
          if (pickerSlot) place_(pickerSlot, id);
          setPickerSlot(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  hint: { textAlign: 'center', fontSize: 13, color: '#B4612A', fontWeight: '600', marginTop: 6 },
  area: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  /** 방과 같은 좌우 여백(12)으로 맞춘 아래 카드 */
  card: {
    marginHorizontal: 12,
    marginTop: 10,
    marginBottom: 10,
    padding: 14,
    gap: 12,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EFE6DB',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  nameRow: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  name: { flexShrink: 1, fontSize: 20, fontWeight: '700', color: '#3B2A22' },
  affection: { fontSize: 14, fontWeight: '700', color: '#D9576B' },
  decorate: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#F2EEE9' },
  decorateOn: { backgroundColor: '#E8964A' },
  decorateText: { fontSize: 14, fontWeight: '700', color: '#5A4636' },
  decorateTextOn: { color: '#fff' },
  pressed: { opacity: 0.7 },
  foodRow: { flexDirection: 'row', gap: 10 },
  foodButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#FFF1E2',
    borderWidth: 1,
    borderColor: '#F0D3B4',
  },
  foodDisabled: { backgroundColor: '#F2F2F2', borderColor: '#E6E6E6' },
  foodText: { fontSize: 15, fontWeight: '700', color: '#7A4A1E' },
  foodPrice: { fontSize: 14, fontWeight: '800', color: '#7A4A1E' },
  foodTextDisabled: { color: '#AAA' },
  coin: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E8964A',
    borderWidth: 1.5,
    borderColor: '#B4612A',
  },
  devRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingBottom: 10 },
  devButton: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#eee' },
  devButtonOn: { backgroundColor: '#333' },
  devText: { fontSize: 12, color: '#333' },
  devTextOn: { color: '#fff' },
});
