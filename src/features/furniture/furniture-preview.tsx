import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import type { Furniture } from './catalog';

/** inRoom: 방에 놓인 그림 (늘여 그리는 가구는 자리 크기에 맞게). 가게·고르기 창에서는 비율 유지 */
type Props = { item: Furniture; style?: StyleProp<ViewStyle>; inRoom?: boolean };

/** 가구 그림. 그림이 없으면 이름이 적힌 색 사각형 */
export function FurniturePreview({ item, style, inRoom = false }: Props) {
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

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', borderRadius: 10, padding: 4 },
  name: { fontSize: 13, fontWeight: '700', color: '#fff', textAlign: 'center' },
});
