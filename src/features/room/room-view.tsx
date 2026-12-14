import { Image } from "expo-image";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import type { Mood } from "@/features/cat/cat-layers";
import { PettableCat } from "@/features/cat/pettable-cat";
import {
  furnitureById,
  type Furniture,
  type FurnitureId,
} from "@/features/furniture/catalog";
import { FurniturePreview } from "@/features/furniture/furniture-preview";

import {
  CAT_PERCH_SIZE,
  CAT_SPOT,
  fitsSlot,
  itemBox,
  perchPoint,
  ROOM_ASPECT,
  ROOM_IMAGES,
  ROOM_SLOTS,
  SLOT_DRAW_ORDER,
  type Box,
  type SlotId,
} from "./room-layout";
import { CAT_PERCH } from "./use-cat-perch";

/** 고양이 그림 안에서 발이 닿는 높이 (그림 위쪽 0 ~ 아래쪽 1) */
const CAT_FEET_Y = 0.92;
/** 옮겨 앉을 때 살짝 뛰어오르는 높이 (방 너비 대비) */
const HOP = 0.06;

type Placed = Partial<Record<SlotId, FurnitureId>>;

type Props = {
  width: number;
  placed: Placed;
  cat: { furColor: string; pattern: string };
  mood: Mood;
  /** 고양이가 앉아 있는 타워 슬롯 (바닥이면 null) */
  perch: SlotId | null;
  decorating: boolean;
  /** 가게에서 고른 가구: 맞는 슬롯을 강조하고, 누르면 바로 놓는다 */
  pending: Furniture | null;
  selectedSlot: SlotId | null;
  onSlotPress: (slot: SlotId) => void;
  onRemove: (slot: SlotId) => void;
};

const boxStyle = (b: Box, W: number, H: number) => ({
  position: "absolute" as const,
  left: b.x * W,
  top: b.y * H,
  width: b.w * W,
  height: b.h * H,
});

/** 방: 배경 → 벽·창가 가구 → 러그 → 바닥 가구 → 고양이 (→ 꾸미기 표시) */
export function RoomView({
  width: W,
  placed,
  cat,
  mood,
  perch,
  decorating,
  pending,
  selectedSlot,
  onSlotPress,
  onRemove,
}: Props) {
  const H = W * ROOM_ASPECT;

  const items = SLOT_DRAW_ORDER.flatMap((slotId) => {
    const item = furnitureById(placed[slotId] ?? "");
    return item ? [{ slotId, item }] : [];
  });

  return (
    <View style={{ width: W, height: H }}>
      <RoomBackground W={W} H={H} />

      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {items.map(({ slotId, item }) => (
          <FurniturePreview
            key={slotId}
            item={item}
            style={[
              boxStyle(itemBox(ROOM_SLOTS[slotId], item), W, H),
              item.flat && styles.flat,
            ]}
          />
        ))}
      </View>

      <RoomCat
        W={W}
        H={H}
        cat={cat}
        mood={mood}
        perch={perch}
        placed={placed}
      />

      {decorating && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {SLOT_DRAW_ORDER.map((slotId) => {
            const slot = ROOM_SLOTS[slotId];
            const occupied = !!placed[slotId];
            const fitsPending = pending ? fitsSlot(pending, slot) : false;
            if (pending && !fitsPending) return null;
            const selected = selectedSlot === slotId;
            const box = boxStyle(slot, W, H);
            return (
              <View key={slotId} style={box} pointerEvents="box-none">
                <Pressable
                  onPress={() => onSlotPress(slotId)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    occupied
                      ? `${slot.label}: ${placed[slotId]}`
                      : `Add to ${slot.label}`
                  }
                  style={[
                    StyleSheet.absoluteFill,
                    styles.slot,
                    occupied ? styles.slotOccupied : styles.slotEmpty,
                    (fitsPending || selected) && styles.slotActive,
                  ]}
                >
                  {(!occupied || fitsPending) && (
                    <View style={styles.plus}>
                      <Text style={styles.plusText}>+</Text>
                    </View>
                  )}
                </Pressable>
                {selected && occupied && !pending && (
                  <Pressable
                    onPress={() => onRemove(slotId)}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.remove,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Text style={styles.removeText}>Remove</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

function RoomBackground({ W, H }: { W: number; H: number }) {
  if (ROOM_IMAGES.background != null) {
    return (
      <Image
        source={ROOM_IMAGES.background}
        style={StyleSheet.absoluteFill}
        contentFit="fill"
      />
    );
  }
  // 임시 배경: 벽, 바닥, 창문
  return (
    <View style={[StyleSheet.absoluteFill, styles.room]}>
      <View style={[styles.wall, { height: H * 0.62 }]} />
      <View style={[styles.floor, { top: H * 0.62 }]} />
      <View
        style={[
          styles.window,
          { left: W * 0.6, top: H * 0.06, width: W * 0.3, height: H * 0.3 },
        ]}
      >
        <View style={styles.windowBarV} />
        <View style={styles.windowBarH} />
      </View>
      <View
        style={[
          styles.sill,
          { left: W * 0.57, top: H * 0.36, width: W * 0.36, height: H * 0.025 },
        ]}
      />
    </View>
  );
}

function RoomCat({
  W,
  H,
  cat,
  mood,
  perch,
  placed,
}: {
  W: number;
  H: number;
  cat: { furColor: string; pattern: string };
  mood: Mood;
  perch: SlotId | null;
  placed: Placed;
}) {
  const tower = perch ? furnitureById(placed[perch] ?? "") : undefined;
  const spot =
    (perch && tower && perchPoint(ROOM_SLOTS[perch], tower)) || CAT_SPOT;
  const scale = perch && tower ? CAT_PERCH_SIZE / CAT_SPOT.size : 1;

  const fx = useSharedValue(spot.x);
  const fy = useSharedValue(spot.y);
  const s = useSharedValue(scale);
  const hop = useSharedValue(0);

  useEffect(() => {
    const d = CAT_PERCH.moveMs;
    const ease = Easing.inOut(Easing.cubic);
    fx.value = withTiming(spot.x, { duration: d, easing: ease });
    fy.value = withTiming(spot.y, { duration: d, easing: ease });
    s.value = withTiming(scale, { duration: d, easing: ease });
    hop.value = withSequence(
      withTiming(1, { duration: d / 2, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: d / 2, easing: Easing.in(Easing.quad) }),
    );
  }, [spot.x, spot.y, scale, fx, fy, s, hop]);

  const size = CAT_SPOT.size * W;
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: fx.value * W - size / 2 },
      { translateY: fy.value * H - size * CAT_FEET_Y - hop.value * HOP * W },
      { scale: s.value },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.cat,
        {
          width: size,
          height: size,
          transformOrigin: `50% ${CAT_FEET_Y * 100}%`,
        },
        style,
      ]}
    >
      <PettableCat
        furColor={cat.furColor}
        pattern={cat.pattern}
        mood={mood}
        size={size}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  room: { borderRadius: 16, overflow: "hidden", backgroundColor: "#F6E9D7" },
  wall: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: "#F6E9D7",
  },
  floor: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#D9B48A",
  },
  window: {
    position: "absolute",
    backgroundColor: "#CFE8F5",
    borderWidth: 4,
    borderColor: "#FFFFFF",
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  windowBarV: {
    position: "absolute",
    width: 4,
    top: 0,
    bottom: 0,
    backgroundColor: "#FFFFFF",
  },
  windowBarH: {
    position: "absolute",
    height: 4,
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
  },
  sill: { position: "absolute", backgroundColor: "#FFFFFF", borderRadius: 3 },
  flat: { borderRadius: 999 },
  cat: { position: "absolute", left: 0, top: 0 },
  slot: {
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  slotEmpty: {
    borderStyle: "dashed",
    borderColor: "rgba(60,40,30,0.45)",
    backgroundColor: "rgba(255,255,255,0.25)",
  },
  slotOccupied: { borderColor: "rgba(60,40,30,0.25)" },
  slotActive: {
    borderColor: "#E8964A",
    borderStyle: "solid",
    backgroundColor: "rgba(232,150,74,0.18)",
  },
  plus: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#E8964A",
    alignItems: "center",
    justifyContent: "center",
  },
  plusText: { color: "#fff", fontSize: 22, fontWeight: "800", lineHeight: 24 },
  remove: {
    position: "absolute",
    top: -14,
    alignSelf: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: "#C0392B",
  },
  removeText: { color: "#fff", fontSize: 13, fontWeight: "700" },
});
