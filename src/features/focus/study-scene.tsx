/**
 * 고양이가 책상에 앉아 공부하는 장면.
 * 고양이(CatView)와 같은 크기의 정사각형 캔버스에 소품 레이어를 앞뒤로 겹친다.
 */
import { Image, type ImageSource } from 'expo-image';
import type { ComponentType } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { DEFAULT_FUR_COLOR, FUR_COLORS, isFurColorId } from '@/features/cat/appearance';
import type { Mood } from '@/features/cat/cat-layers';
import { CatView } from '@/features/cat/cat-view';

type Img = ImageSource | number | null;

/**
 * 장면 그림. assets/room에 PNG를 넣으면 null을 require(...)로 바꾼다.
 * 고양이 그림과 같은 크기의 정사각형 캔버스에 그려야 위치가 맞는다.
 *
 * 예) desk: require('@/assets/room/study_desk.png'),
 */
export const STUDY_SCENE_IMAGES: {
  lamp: Img;
  desk: Img;
  book: Img;
  paws: Img;
} = {
  lamp: null,
  desk: null,
  book: null,
  paws: null,
};

type SceneLayerId = keyof typeof STUDY_SCENE_IMAGES;

type ScenePlaceholder = ComponentType<{ size: number; furColor: string }>;

/**
 * 그리는 순서. 'behind'는 고양이 뒤, 'front'는 고양이 앞.
 * fur: true면 털색을 입힌다 (앞발).
 */
const SCENE_LAYERS: readonly {
  id: SceneLayerId;
  place: 'behind' | 'front';
  fur?: boolean;
  placeholder: ScenePlaceholder;
}[] = [
  { id: 'lamp', place: 'behind', placeholder: LampPlaceholder },
  { id: 'desk', place: 'front', placeholder: DeskPlaceholder },
  { id: 'book', place: 'front', placeholder: BookPlaceholder },
  { id: 'paws', place: 'front', fur: true, placeholder: PawsPlaceholder },
];

type Props = {
  furColor: string;
  pattern: string;
  patternColor?: string;
  bodyType?: string;
  mood?: Mood;
  size?: number;
  /** false면 고양이 없이 책상·스탠드·책만 (방에 놓인 빈 책상) */
  showCat?: boolean;
};

export function StudyScene({ furColor, pattern, patternColor, bodyType, mood = 'neutral', size = 260, showCat = true }: Props) {
  const fur = FUR_COLORS[isFurColorId(furColor) ? furColor : DEFAULT_FUR_COLOR].color;

  const renderLayers = (place: 'behind' | 'front') =>
    SCENE_LAYERS.filter((l) => l.place === place && (showCat || !l.fur)).map((l) => {
      const image = STUDY_SCENE_IMAGES[l.id];
      const Placeholder = l.placeholder;
      return (
        <View key={l.id} style={StyleSheet.absoluteFill} pointerEvents="none">
          {image != null ? (
            <Image
              source={image}
              style={StyleSheet.absoluteFill}
              contentFit="contain"
              tintColor={l.fur ? fur : null}
            />
          ) : (
            <Placeholder size={size} furColor={fur} />
          )}
        </View>
      );
    });

  return (
    <View style={{ width: size, height: size }}>
      {renderLayers('behind')}
      {showCat && <CatView furColor={furColor} pattern={pattern} patternColor={patternColor} bodyType={bodyType} mood={mood} size={size} />}
      {renderLayers('front')}
    </View>
  );
}

// ── 임시 도형 (100×100 캔버스 기준) ──

const LINE = '#3B2A22';

function rect(size: number, x: number, y: number, w: number, h: number): ViewStyle {
  const u = size / 100;
  return { position: 'absolute', left: x * u, top: y * u, width: w * u, height: h * u };
}

function LampPlaceholder({ size }: { size: number }) {
  const u = size / 100;
  const line = Math.max(1, size * 0.01);
  return (
    <>
      <View style={[rect(size, 12, 30, 2, 42), { backgroundColor: '#8A8F98' }]} />
      <View
        style={[
          rect(size, 2, 20, 22, 12),
          {
            backgroundColor: '#F6C94B',
            borderTopLeftRadius: 10 * u,
            borderTopRightRadius: 10 * u,
            borderWidth: line,
            borderColor: LINE,
          },
        ]}
      />
    </>
  );
}

function DeskPlaceholder({ size }: { size: number }) {
  const line = Math.max(1, size * 0.012);
  return (
    <>
      <View
        style={[
          rect(size, 0, 70, 100, 8),
          { backgroundColor: '#B98252', borderWidth: line, borderColor: LINE },
        ]}
      />
      <View
        style={[
          rect(size, 4, 78, 92, 22),
          { backgroundColor: '#9C6A3F', borderWidth: line, borderColor: LINE, borderTopWidth: 0 },
        ]}
      />
    </>
  );
}

function BookPlaceholder({ size }: { size: number }) {
  const u = size / 100;
  const line = Math.max(1, size * 0.01);
  const page: ViewStyle = { backgroundColor: '#FFFDF6', borderWidth: line, borderColor: LINE };
  return (
    <>
      <View
        style={[
          rect(size, 31, 61, 19, 11),
          page,
          { borderTopLeftRadius: 3 * u, transform: [{ skewY: '6deg' }] },
        ]}
      />
      <View
        style={[
          rect(size, 50, 61, 19, 11),
          page,
          { borderTopRightRadius: 3 * u, transform: [{ skewY: '-6deg' }] },
        ]}
      />
      {[64, 67].map((y) => (
        <View key={y} style={[rect(size, 35, y, 11, 0.8), { backgroundColor: '#C9C2B4' }]} />
      ))}
      {[64, 67].map((y) => (
        <View key={`r${y}`} style={[rect(size, 54, y, 11, 0.8), { backgroundColor: '#C9C2B4' }]} />
      ))}
    </>
  );
}

function PawsPlaceholder({ size, furColor }: { size: number; furColor: string }) {
  const u = size / 100;
  const paw: ViewStyle = {
    backgroundColor: furColor,
    borderWidth: Math.max(1, size * 0.01),
    borderColor: LINE,
    borderRadius: 6 * u,
  };
  return (
    <>
      <View style={[rect(size, 27, 66, 10, 7), paw]} />
      <View style={[rect(size, 63, 66, 10, 7), paw]} />
    </>
  );
}
