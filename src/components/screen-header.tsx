import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TreatsBadge } from '@/components/treats-badge';
import { CatView } from '@/features/cat/cat-view';
import { useGameStore } from '@/store/game-store';

type Props = {
  title: string;
  /** 어두운 화면(명상)용 글자색 */
  dark?: boolean;
};

/** 메인 화면 공통 머리: 왼쪽 위 내 고양이(My Cat), 가운데 제목, 오른쪽 Treats */
export function ScreenHeader({ title, dark = false }: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.side}>
        <MyCatButton dark={dark} />
      </View>
      <Text style={[styles.title, dark && styles.titleDark]} numberOfLines={1}>
        {title}
      </Text>
      <View style={[styles.side, styles.right]}>
        <TreatsBadge />
      </View>
    </View>
  );
}

const BUTTON = 40;

/** 내 고양이 얼굴 버튼 (누르면 My Cat). 머리가 없는 화면에서도 쓴다 */
export function MyCatButton({ dark = false }: { dark?: boolean }) {
  const cat = useGameStore((s) => s.cat);
  return (
    <Pressable
      onPress={() => router.push('/my-cat')}
      accessibilityRole="button"
      accessibilityLabel="My Cat"
      hitSlop={6}
      style={({ pressed }) => [styles.catButton, dark && styles.catButtonDark, pressed && styles.pressed]}>
      <CatView furColor={cat.furColor} pattern={cat.pattern} patternColor={cat.patternColor} bodyType={cat.bodyType} size={BUTTON * 1.15} style={styles.catFace} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 4,
    paddingHorizontal: 16,
  },
  side: { flex: 1, flexDirection: 'row' },
  right: { justifyContent: 'flex-end' },
  title: { fontSize: 26, fontWeight: '700', textAlign: 'center', color: '#222' },
  titleDark: { color: '#EDE7F6' },
  catButton: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    overflow: 'hidden',
    backgroundColor: '#FFF1E2',
    borderWidth: 1.5,
    borderColor: '#F0D3B4',
    alignItems: 'center',
  },
  catButtonDark: { backgroundColor: '#2A2638', borderColor: '#3A3550' },
  /** 고양이 얼굴이 동그라미 안에 오도록 살짝 위로 */
  catFace: { marginTop: 1 },
  pressed: { opacity: 0.7 },
});
