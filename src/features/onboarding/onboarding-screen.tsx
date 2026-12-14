import { Image, type ImageSource } from 'expo-image';
import { useRef, useState } from 'react';
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DEFAULT_FUR_COLOR, DEFAULT_PATTERN } from '@/features/cat/appearance';
import type { Mood } from '@/features/cat/cat-layers';
import { CatView } from '@/features/cat/cat-view';
import { useGameStore } from '@/store/game-store';

type Page = {
  text: string;
  /** 그림. assets/ui/onboarding_1.png~3.png를 넣으면 null을 require(...)로 바꾼다 */
  image: ImageSource | number | null;
  /** 그림이 없을 때 대신 보여 줄 고양이 표정 */
  mood: Mood;
};

const PAGES: Page[] = [
  { text: 'Study with your cat to earn treats', image: null, mood: 'neutral' },
  { text: 'Spend treats on meals and furniture', image: null, mood: 'happy' },
  { text: 'Your cat waits for you, even on rest days', image: null, mood: 'sleepy' },
];

/** 처음 켰을 때 안내 3장 (옆으로 넘기기). 끝내면 고양이 만들기로 */
export function OnboardingScreen() {
  const finishOnboarding = useGameStore((s) => s.finishOnboarding);
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<Page>>(null);
  const [index, setIndex] = useState(0);
  /** 가로 목록은 세로로 늘어나지 않아서 높이를 재서 각 장에 준다 */
  const [pageHeight, setPageHeight] = useState(0);
  const last = index === PAGES.length - 1;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index && i >= 0 && i < PAGES.length) setIndex(i);
  };

  const next = () => {
    if (last) finishOnboarding();
    else list.current?.scrollToIndex({ index: index + 1, animated: true });
  };

  const artSize = Math.min(width * 0.7, 300);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        {!last && (
          <Pressable onPress={finishOnboarding} accessibilityRole="button" hitSlop={12}>
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        ref={list}
        data={PAGES}
        keyExtractor={(p) => p.text}
        horizontal
        pagingEnabled
        style={styles.list}
        onLayout={(e) => setPageHeight(e.nativeEvent.layout.height)}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={[styles.page, { width, height: pageHeight || undefined }]}>
            {item.image != null ? (
              <Image source={item.image} style={{ width: artSize, height: artSize }} contentFit="contain" />
            ) : (
              <CatView furColor={DEFAULT_FUR_COLOR} pattern={DEFAULT_PATTERN} mood={item.mood} size={artSize} />
            )}
            <Text style={styles.text}>{item.text}</Text>
          </View>
        )}
      />

      <View style={styles.dots}>
        {PAGES.map((p, i) => (
          <View key={p.text} style={[styles.dot, i === index && styles.dotOn]} />
        ))}
      </View>

      <View style={styles.bottom}>
        <Pressable
          onPress={next}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>{last ? 'Get started' : 'Next'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF8F0' },
  top: { height: 44, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 20 },
  skip: { fontSize: 16, fontWeight: '600', color: '#888' },
  list: { flex: 1 },
  page: { alignItems: 'center', justifyContent: 'center', gap: 28, paddingHorizontal: 32 },
  text: { fontSize: 22, fontWeight: '700', textAlign: 'center', color: '#3B2A22', lineHeight: 30 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 16 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E6D5C3' },
  dotOn: { width: 22, backgroundColor: '#E8964A' },
  bottom: { paddingHorizontal: 24, paddingBottom: 24 },
  button: { paddingVertical: 16, borderRadius: 14, backgroundColor: '#E8964A', alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
