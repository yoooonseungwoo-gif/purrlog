import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';

import { ART_TRIM, type TrimBox } from './art-trim';

/** 빈 곳을 잘라 낸 그림 + 원래 캔버스에서의 자리 */
export type TrimmedArt = { source: number; trim: TrimBox };

/** 잘라 낸 그림을 이름(예: 'cat/slimbody/cat_body')으로 묶는다. 목록에 없으면 캔버스 전체로 본다 */
export function art(key: string, source: number): TrimmedArt {
  return { source, trim: ART_TRIM[key] ?? { x: 0, y: 0, w: 100, h: 100 } };
}

/** 원래 캔버스 크기의 부모 안에서, 잘라 낸 그림을 원래 자리에 놓는 스타일 */
export function trimStyle({ trim }: TrimmedArt): StyleProp<ImageStyle> {
  return { position: 'absolute', left: `${trim.x}%`, top: `${trim.y}%`, width: `${trim.w}%`, height: `${trim.h}%` };
}

/** 캔버스 크기의 부모(absolute fill로 채운 자리) 안에 잘라 낸 그림을 원래 자리에 그린다 */
export function TrimmedImage({ art: a, tintColor }: { art: TrimmedArt; tintColor?: string | null }) {
  return <Image source={a.source} style={trimStyle(a)} contentFit="fill" tintColor={tintColor ?? null} />;
}

/**
 * 상자 안에 원래 캔버스를 contain(비율 유지, 가운데) 또는 fill(늘이기)로 맞춘 뒤, 잘라 낸 그림을 그 안 원래 자리에 그린다.
 * 원본 그림을 그대로 contain/fill로 그린 것과 똑같이 보인다. 상자 크기는 style의 숫자 너비·높이, 없으면 재서 쓴다
 */
export function FittedArt({ art: a, fit, style }: { art: TrimmedArt; fit: 'contain' | 'fill'; style?: StyleProp<ViewStyle> }) {
  const flat = StyleSheet.flatten(style) ?? {};
  const known = typeof flat.width === 'number' && typeof flat.height === 'number';
  const [measured, setMeasured] = useState<{ w: number; h: number } | null>(null);
  const bw = known ? (flat.width as number) : measured?.w;
  const bh = known ? (flat.height as number) : measured?.h;
  let canvas: ViewStyle | null = null;
  if (bw != null && bh != null) {
    if (fit === 'fill') canvas = { left: 0, top: 0, width: bw, height: bh };
    else {
      const s = Math.min(bw / a.trim.cw, bh / a.trim.ch);
      const w = a.trim.cw * s;
      const h = a.trim.ch * s;
      canvas = { left: (bw - w) / 2, top: (bh - h) / 2, width: w, height: h };
    }
  }
  return (
    <View
      style={style}
      onLayout={known ? undefined : (e) => setMeasured({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {canvas && (
        <View style={[{ position: 'absolute' }, canvas]}>
          <TrimmedImage art={a} />
        </View>
      )}
    </View>
  );
}
