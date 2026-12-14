/**
 * 그림이 준비되기 전에 쓰는 임시 도형들.
 * 모든 좌표는 100×100 캔버스 기준이고, size에 맞춰 늘어난다.
 */
import type { ComponentType } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

export type PlaceholderProps = {
  /** 캔버스 한 변(px) */
  size: number;
  /** paint가 'none'인 레이어는 undefined */
  color?: string;
};

export type PlaceholderLayer = ComponentType<PlaceholderProps>;

const LINE = '#3B2A22';
const EYE = '#1E1A18';
const NOSE = '#E58A92';
const BLUSH = '#F4A6AE';
const MOUTH = '#C9545E';

type Box = { x: number; y: number; w: number; h: number; rotate?: number };

function box(size: number, { x, y, w, h, rotate }: Box): ViewStyle {
  const u = size / 100;
  return {
    position: 'absolute',
    left: x * u,
    top: y * u,
    width: w * u,
    height: h * u,
    transform: rotate ? [{ rotate: `${rotate}deg` }] : undefined,
  };
}

/** 원·타원 */
function Ellipse({
  size,
  b,
  fill,
  stroke,
}: {
  size: number;
  b: Box;
  fill?: string;
  stroke?: string;
}) {
  const s = box(size, b);
  return (
    <View
      style={[
        s,
        {
          borderRadius: Math.max(Number(s.width), Number(s.height)),
          backgroundColor: fill ?? 'transparent',
          borderColor: stroke,
          borderWidth: stroke ? Math.max(1, size * 0.012) : 0,
        },
      ]}
    />
  );
}

/** 위를 향한 삼각형 (뒤집으려면 rotate: 180) */
function Triangle({ size, b, fill }: { size: number; b: Box; fill: string }) {
  const u = size / 100;
  const s = box(size, b);
  return (
    <View
      style={[
        s,
        {
          width: 0,
          height: 0,
          borderLeftWidth: (b.w / 2) * u,
          borderRightWidth: (b.w / 2) * u,
          borderBottomWidth: b.h * u,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: fill,
        },
      ]}
    />
  );
}

// 도형 위치 (선화도 같은 값을 써서 윤곽이 맞도록)
const TAIL: Box = { x: 70, y: 44, w: 12, h: 40, rotate: 28 };
const BODY: Box = { x: 22, y: 52, w: 56, h: 40 };
const HEAD: Box = { x: 28, y: 18, w: 44, h: 42 };
const EAR_L: Box = { x: 29, y: 10, w: 16, h: 18, rotate: -18 };
const EAR_R: Box = { x: 55, y: 10, w: 16, h: 18, rotate: 18 };

export function TailPlaceholder({ size, color = '#ccc' }: PlaceholderProps) {
  return <Ellipse size={size} b={TAIL} fill={color} />;
}

export function BodyPlaceholder({ size, color = '#ccc' }: PlaceholderProps) {
  return <Ellipse size={size} b={BODY} fill={color} />;
}

export function TabbyPlaceholder({ size, color = '#888' }: PlaceholderProps) {
  return (
    <>
      <Ellipse size={size} b={{ x: 30, y: 62, w: 5, h: 18, rotate: -20 }} fill={color} />
      <Ellipse size={size} b={{ x: 47, y: 74, w: 5, h: 16 }} fill={color} />
      <Ellipse size={size} b={{ x: 64, y: 62, w: 5, h: 18, rotate: 20 }} fill={color} />
    </>
  );
}

export function HeadPlaceholder({ size, color = '#ccc' }: PlaceholderProps) {
  return <Ellipse size={size} b={HEAD} fill={color} />;
}

export function EarsPlaceholder({ size, color = '#ccc' }: PlaceholderProps) {
  return (
    <>
      <Triangle size={size} b={EAR_L} fill={color} />
      <Triangle size={size} b={EAR_R} fill={color} />
    </>
  );
}

export function EyesPlaceholder({ size }: PlaceholderProps) {
  return (
    <>
      <Ellipse size={size} b={{ x: 38, y: 33, w: 7, h: 9 }} fill={EYE} />
      <Ellipse size={size} b={{ x: 55, y: 33, w: 7, h: 9 }} fill={EYE} />
      <Ellipse size={size} b={{ x: 40, y: 34.5, w: 2.4, h: 2.4 }} fill="#fff" />
      <Ellipse size={size} b={{ x: 57, y: 34.5, w: 2.4, h: 2.4 }} fill="#fff" />
    </>
  );
}

export function LineArtPlaceholder({ size }: PlaceholderProps) {
  return (
    <>
      <Ellipse size={size} b={BODY} stroke={LINE} />
      <Ellipse size={size} b={HEAD} stroke={LINE} />
    </>
  );
}

export function TailTabbyPlaceholder({ size, color = '#888' }: PlaceholderProps) {
  return (
    <>
      <Ellipse size={size} b={{ x: 75.8, y: 55.5, w: 8, h: 3, rotate: 28 }} fill={color} />
      <Ellipse size={size} b={{ x: 68.2, y: 69.5, w: 8, h: 3, rotate: 28 }} fill={color} />
    </>
  );
}

export function TailLinePlaceholder({ size }: PlaceholderProps) {
  return <Ellipse size={size} b={TAIL} stroke={LINE} />;
}

/** 감은 눈: 아래로 볼록한 선 */
export function EyesClosedPlaceholder({ size }: PlaceholderProps) {
  const line = { borderBottomColor: EYE, borderWidth: Math.max(1.5, size * 0.014) };
  return (
    <>
      <View style={[box(size, { x: 37.5, y: 34, w: 8, h: 6 }), styles.bottomArc, line]} />
      <View style={[box(size, { x: 54.5, y: 34, w: 8, h: 6 }), styles.bottomArc, line]} />
    </>
  );
}

function Nose({ size }: { size: number }) {
  return <Triangle size={size} b={{ x: 47.5, y: 45, w: 5, h: 3.5, rotate: 180 }} fill={NOSE} />;
}

/** 기본: ω 입 */
export function NeutralFacePlaceholder({ size }: PlaceholderProps) {
  const line = { borderBottomColor: LINE, borderWidth: Math.max(1, size * 0.01) };
  return (
    <>
      <Nose size={size} />
      <View style={[box(size, { x: 44, y: 46, w: 6, h: 5 }), styles.bottomArc, line]} />
      <View style={[box(size, { x: 50, y: 46, w: 6, h: 5 }), styles.bottomArc, line]} />
    </>
  );
}

/** 기쁨: 벌린 입 + 볼터치 */
export function HappyFacePlaceholder({ size }: PlaceholderProps) {
  const u = size / 100;
  return (
    <>
      <Ellipse size={size} b={{ x: 32, y: 42, w: 8, h: 5 }} fill={BLUSH} />
      <Ellipse size={size} b={{ x: 60, y: 42, w: 8, h: 5 }} fill={BLUSH} />
      <Nose size={size} />
      <View
        style={[
          box(size, { x: 45, y: 48.5, w: 10, h: 5 }),
          {
            backgroundColor: MOUTH,
            borderBottomLeftRadius: 5 * u,
            borderBottomRightRadius: 5 * u,
            borderColor: LINE,
            borderWidth: Math.max(1, size * 0.01),
          },
        ]}
      />
    </>
  );
}

/** 졸림: 작은 입 + z */
export function SleepyFacePlaceholder({ size }: PlaceholderProps) {
  const u = size / 100;
  return (
    <>
      <Nose size={size} />
      <Ellipse size={size} b={{ x: 48.5, y: 49, w: 3, h: 3 }} stroke={LINE} />
      <Text style={[box(size, { x: 70, y: 14, w: 12, h: 12 }), styles.z, { fontSize: 9 * u }]}>
        z
      </Text>
      <Text style={[box(size, { x: 77, y: 6, w: 12, h: 12 }), styles.z, { fontSize: 7 * u }]}>
        z
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  // 아래쪽 반원 테두리만 보이게 하는 호 (ω 입, 감은 눈)
  bottomArc: {
    borderTopColor: 'transparent',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderRadius: 100,
  },
  z: { color: LINE, fontWeight: '700' },
});
