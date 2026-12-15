/**
 * 방 오른쪽 아래의 고양이 얼굴 버튼. 둘레에는 친밀도(하트) 링이 있고,
 * 누르면 Decorate · Activity log · My Cat · Options가 위로 펼쳐진다.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn, ZoomOut } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { bondOf } from '@/features/cat/bond';
import type { Mood } from '@/features/cat/cat-layers';
import { CatView } from '@/features/cat/cat-view';
import { haptic } from '@/features/feedback/feedback';
import { useGameStore } from '@/store/game-store';

import { usePerfOn } from './perf-flags';

// ───────────────────────────────────────────────
// 고양이 버튼 수치
// ───────────────────────────────────────────────
const MENU_FEEL = {
  /** 버튼 지름(px)과 링 두께 */
  size: 64,
  ring: 4,
  /** 얼굴만 보이게: 고양이 그림을 버튼 안쪽의 몇 배로 그리고, 위로 얼마나 올릴지 (그림 크기 대비) */
  faceZoom: 2.8,
  faceLift: 0.1,
  /** 하트가 오르면 이만큼(ms) 웃는 얼굴 */
  happyMs: 2500,
  /** 펼쳐질 때 항목 사이 간격(ms) */
  staggerMs: 40,
} as const;
// ───────────────────────────────────────────────

const HEART = '#E5677D';

type Item = { id: string; icon: string; label: string; onPress: () => void };

type Props = {
  /** 배고프면 시무룩한 얼굴 */
  hungry: boolean;
  decorating: boolean;
  onDecorate: () => void;
  /** 개발용 메뉴 (출시 빌드에서는 없음) */
  devOpen?: boolean;
  onDev?: () => void;
};

export function CatMenu({ hungry, decorating, onDecorate, devOpen = false, onDev }: Props) {
  const cat = useGameStore((s) => s.cat);
  const perfCatButton = usePerfOn('catButton');
  const bond = bondOf(cat.affection);
  const [open, setOpen] = useState(false);

  // 하트가 오르면 잠깐 웃는다
  const [happy, setHappy] = useState(false);
  const lastHearts = useRef(cat.affection);
  useEffect(() => {
    if (cat.affection <= lastHearts.current) {
      lastHearts.current = cat.affection;
      return;
    }
    lastHearts.current = cat.affection;
    const on = setTimeout(() => setHappy(true), 0);
    const off = setTimeout(() => setHappy(false), MENU_FEEL.happyMs);
    return () => {
      clearTimeout(on);
      clearTimeout(off);
    };
  }, [cat.affection]);
  const mood: Mood = happy ? 'happy' : hungry ? 'sad' : 'neutral';

  const go = (fn: () => void) => () => {
    setOpen(false);
    haptic.select();
    fn();
  };
  const items: Item[] = [
    ...(__DEV__ && onDev ? [{ id: 'dev', icon: '⋯', label: devOpen ? 'Hide dev' : 'Dev', onPress: go(onDev) }] : []),
    { id: 'decorate', icon: '🛋️', label: 'Decorate', onPress: go(onDecorate) },
    { id: 'log', icon: '📊', label: 'Activity log', onPress: go(() => router.push('/activity-log')) },
    { id: 'cat', icon: '🐱', label: 'My Cat', onPress: go(() => router.push('/my-cat')) },
    { id: 'options', icon: '⚙️', label: 'Options', onPress: go(() => router.push('/options')) },
  ];

  // 꾸미는 중: 얼굴 대신 Done
  if (decorating) {
    return (
      <View style={styles.anchor} pointerEvents="box-none">
        <Pressable
          onPress={onDecorate}
          accessibilityRole="button"
          accessibilityLabel="Done decorating"
          style={({ pressed }) => [styles.done, pressed && styles.pressed]}>
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>
    );
  }

  const { size, ring, faceZoom, faceLift } = MENU_FEEL;
  const inner = size - ring * 2 - 4;
  const catPx = inner * faceZoom;
  const r = (size - ring) / 2;
  const length = 2 * Math.PI * r;

  return (
    <>
      {open && (
        <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)} style={styles.scrim}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Close menu" />
        </Animated.View>
      )}
      <View style={styles.anchor} pointerEvents="box-none">
        {open &&
          items.map((it, i) => (
            <Animated.View
              key={it.id}
              entering={ZoomIn.delay((items.length - 1 - i) * MENU_FEEL.staggerMs).duration(160)}
              exiting={ZoomOut.duration(120)}
              style={styles.itemRow}>
              <Pressable
                onPress={it.onPress}
                accessibilityRole="button"
                accessibilityLabel={it.label}
                style={({ pressed }) => [styles.itemRow, pressed && styles.pressed]}>
                <Text style={styles.itemLabel}>{it.label}</Text>
                <View style={styles.itemIcon}>
                  <Text style={styles.itemIconText}>{it.icon}</Text>
                </View>
              </Pressable>
            </Animated.View>
          ))}

        <Pressable
          onPress={() => {
            haptic.select();
            setOpen((o) => !o);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Menu. Bond level ${bond.level}, ${bond.into} of ${bond.need} hearts`}
          accessibilityState={{ expanded: open }}
          style={({ pressed }) => [styles.fab, { width: size, height: size, borderRadius: size / 2 }, pressed && styles.pressed]}>
          {/* 친밀도 링: 다음 레벨까지 얼마나 모았는지 */}
          <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke="#F3D9DE" strokeWidth={ring} fill="none" />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={HEART}
              strokeWidth={ring}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${length} ${length}`}
              strokeDashoffset={length * (1 - bond.progress)}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          </Svg>
          {/* 둥글게 잘라 그리는 건 안드로이드에서 비싸다: 멈춘 그림으로 그리고 한 장의 텍스처로 둔다 */}
          <View style={[styles.face, { width: inner, height: inner }]} renderToHardwareTextureAndroid>
            {perfCatButton && <CatView
              furColor={cat.furColor}
              pattern={cat.pattern}
              patternColor={cat.patternColor}
              bodyType={cat.bodyType}
              mood={mood}
              still
              size={catPx}
              style={{ marginTop: -catPx * faceLift }}
            />}
          </View>
          {/* 친밀도 레벨 */}
          <View style={styles.level}>
            <Text style={styles.levelText}>♥{bond.level}</Text>
          </View>
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  scrim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(30,20,15,0.25)' },
  anchor: { position: 'absolute', right: 14, bottom: 14, alignItems: 'flex-end', gap: 10 },
  fab: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  face: { borderRadius: 999, overflow: 'hidden', alignItems: 'center', backgroundColor: '#FFF6EC' },
  level: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 9,
    backgroundColor: HEART,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  levelText: { fontSize: 11, fontWeight: '800', color: '#fff' },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 6 },
  itemLabel: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 10,
    overflow: 'hidden',
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2A22',
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  itemIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  itemIconText: { fontSize: 20 },
  done: {
    paddingHorizontal: 22,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8964A',
    elevation: 4,
  },
  doneText: { fontSize: 16, fontWeight: '800', color: '#fff' },
  pressed: { opacity: 0.7 },
});
