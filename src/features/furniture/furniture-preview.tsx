import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { DEFAULT_FUR_COLOR, DEFAULT_PATTERN } from '@/features/cat/appearance';
import { StudyScene } from '@/features/focus/study-scene';
import { FoodBowl } from '@/features/food/food-bowl';

import { isMirrored, isSideways, type Rotation } from '@/features/room/room-layout';

import type { Furniture } from './catalog';

/**
 * inRoom: 방에 놓인 그림 (늘여 그리는 가구는 자리 크기에 맞게). 가게·고르기 창에서는 비율 유지.
 * rotation: 방에서 돌린 방향. 180·270도는 좌우를 뒤집고, 90·270도는 옆모습 (없으면 앞모습을 좁혀서)
 */
type Props = { item: Furniture; style?: StyleProp<ViewStyle>; inRoom?: boolean; rotation?: Rotation };

/** 가구 그림. 그림이 없으면 이름이 적힌 색 사각형 */
export function FurniturePreview({ item, style, inRoom = false, rotation = 0 }: Props) {
  const flip = isMirrored(rotation) ? styles.mirror : null;
  const side = isSideways(rotation);
  if (item.id === 'desk' && !(side && item.sideImage)) return <DeskPreview style={[style, flip]} />;
  if (item.id === 'food_bowl') return <BowlPreview style={[style, flip]} />;
  const image = side && item.sideImage ? item.sideImage : item.image;
  if (image != null) {
    // 옆모습 그림이 없으면 앞모습을 좁은 상자에 맞춰 눌러 그린다
    const fill = inRoom && (item.stretch || (side && !item.sideImage));
    return (
      <View style={[style, flip]}>
        <Image source={image} style={StyleSheet.absoluteFill} contentFit={fill ? 'fill' : 'contain'} />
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

/** 밥그릇: 방의 밥그릇 그림. 상자 아래쪽 가운데, 상자 너비에 맞춰 (높이는 너비의 0.45) */
function BowlPreview({ style }: { style?: StyleProp<ViewStyle> }) {
  const [width, setWidth] = useState(0);
  return (
    <View
      style={[style, styles.desk]}
      onLayout={(e) => setWidth(Math.min(e.nativeEvent.layout.width, e.nativeEvent.layout.height / 0.45))}>
      {width > 0 && <FoodBowl width={width} kind={null} phase={null} />}
    </View>
  );
}

const styles = StyleSheet.create({
  desk: { alignItems: 'center', justifyContent: 'flex-end' },
  mirror: { transform: [{ scaleX: -1 }] },
  box: { alignItems: 'center', justifyContent: 'center', borderRadius: 10, padding: 4 },
  name: { fontSize: 13, fontWeight: '700', color: '#fff', textAlign: 'center' },
});
