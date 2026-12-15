import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { DEFAULT_FUR_COLOR, DEFAULT_PATTERN } from '@/features/cat/appearance';
import { StudyScene } from '@/features/focus/study-scene';

import type { Furniture } from './catalog';

/** inRoom: 방에 놓인 그림 (늘여 그리는 가구는 자리 크기에 맞게). 가게·고르기 창에서는 비율 유지 */
type Props = { item: Furniture; style?: StyleProp<ViewStyle>; inRoom?: boolean };

/** 가구 그림. 그림이 없으면 이름이 적힌 색 사각형 */
export function FurniturePreview({ item, style, inRoom = false }: Props) {
  if (item.id === 'desk') return <DeskPreview style={style} />;
  if (item.image != null) {
    return (
      <View style={style}>
        <Image source={item.image} style={StyleSheet.absoluteFill} contentFit={inRoom && item.stretch ? 'fill' : 'contain'} />
      </View>
    );
  }
  return (
    <View style={[styles.box, { backgroundColor: item.placeholderColor }, style]}>
      <Text style={styles.name} numberOfLines={2}>
        {item.name}
      </Text>
    </View>
  );
}

/** 공부 책상: 공부 장면의 책상 (고양이 없이). 상자 안 아래쪽 가운데에 정사각형으로 */
function DeskPreview({ style }: { style?: StyleProp<ViewStyle> }) {
  const [size, setSize] = useState(0);
  return (
    <View
      style={[style, styles.desk]}
      onLayout={(e) => setSize(Math.min(e.nativeEvent.layout.width, e.nativeEvent.layout.height))}>
      {size > 0 && <StudyScene furColor={DEFAULT_FUR_COLOR} pattern={DEFAULT_PATTERN} size={size} showCat={false} />}
    </View>
  );
}

const styles = StyleSheet.create({
  desk: { alignItems: 'center', justifyContent: 'flex-end' },
  box: { alignItems: 'center', justifyContent: 'center', borderRadius: 10, padding: 4 },
  name: { fontSize: 13, fontWeight: '700', color: '#fff', textAlign: 'center' },
});
