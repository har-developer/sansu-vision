export type SolidType = 'box' | 'cylinder' | 'prism' | 'cone' | 'sphere';

export type UnitType = 'mm' | 'cm' | 'm';

export type PaintTarget = 'face' | 'edge' | 'vertex';

export type ViewMode = 'solid' | 'frame' | 'faces';

export type Language = 'ja' | 'en' | 'zh';

export type JaScriptMode = 'hiragana' | 'kanji';

export type EdgeThickness = 'thin' | 'normal' | 'thick';

export type VertexSize = 'small' | 'normal' | 'large';

export interface AppSettings {
  darkMode: boolean;
  language: Language;
  jaScriptMode: JaScriptMode;
  showDimensionLines: boolean;
  showFloor: boolean;
  showShadow: boolean;
  allowMetrics: boolean;
  allowResize: boolean;
  allowCustomColor: boolean;
  edgeThickness: EdgeThickness;
  vertexSize: VertexSize;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  darkMode: false,
  language: 'ja',
  jaScriptMode: 'hiragana',
  showDimensionLines: true,
  showFloor: true,
  showShadow: true,
  allowMetrics: true,
  allowResize: true,
  allowCustomColor: true,
  edgeThickness: 'normal',
  vertexSize: 'normal',
};

export interface SolidDimensions {
  width: number;
  height: number;
  depth: number;
  diameter: number;
}

export type ColorMap = Partial<Record<number, string>>;

export interface SolidColorState {
  faces: ColorMap;
  edges: ColorMap;
  vertices: ColorMap;
}

export type AllSolidColors = Record<SolidType, SolidColorState>;

export interface PaintColorOption {
  id: string;
  label: string;
  hex: string;
  borderHex: string;
}

export interface DimensionLegendItem {
  id: string;
  label: string;
  valueText: string;
  axis: 'x' | 'y' | 'z' | 'd';
}

export interface SolidSpec {
  type: SolidType;
  label: string;
  hasEdges: boolean;
  hasVertices: boolean;
}

export const SOLID_SPECS: SolidSpec[] = [
  { type: 'box', label: 'ちょくほうたい / りっぽうたい', hasEdges: true, hasVertices: true },
  { type: 'cylinder', label: 'えんちゅう', hasEdges: true, hasVertices: false },
  { type: 'prism', label: 'さんかくちゅう', hasEdges: true, hasVertices: true },
  { type: 'cone', label: 'えんすい', hasEdges: true, hasVertices: true },
  { type: 'sphere', label: 'きゅう', hasEdges: true, hasVertices: false },
];

export const DEFAULT_FACE_HEX = '#ffffff';
export const DEFAULT_EDGE_HEX = '#ff1e38';
export const DEFAULT_VERTEX_HEX = '#0077ff';
export const WHITE_PAINT_HEX = '#ffffff';

export const PAINT_TARGETS: { id: PaintTarget; label: string }[] = [
  { id: 'face', label: 'めん' },
  { id: 'edge', label: 'へん' },
  { id: 'vertex', label: 'ちょうてん' },
];

export const PAINT_COLORS: PaintColorOption[] = [
  { id: 'red', label: 'あか', hex: '#ff1e38', borderHex: '#c70d25' },
  { id: 'orange', label: 'オレンジ', hex: '#ff7a00', borderHex: '#cc5c00' },
  { id: 'yellow', label: 'きいろ', hex: '#ffd600', borderHex: '#c7a400' },
  { id: 'green', label: 'みどり', hex: '#00c853', borderHex: '#00943c' },
  { id: 'blue', label: 'あお', hex: '#0077ff', borderHex: '#0052b8' },
  { id: 'purple', label: 'むらさき', hex: '#7c3aed', borderHex: '#561ec2' },
  { id: 'pink', label: 'ピンク', hex: '#ff2e93', borderHex: '#c4146a' },
  { id: 'white', label: 'しろ', hex: WHITE_PAINT_HEX, borderHex: '#cbd5e1' },
];

export function deriveBorderHex(hex: string): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return '#94a3b8';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const factor = 0.78;
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v * factor)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export const UNIT_CONFIG: Record<
  UnitType,
  { label: string; min: number; max: number; step: number; defaultDims: SolidDimensions }
> = {
  mm: {
    label: 'mm',
    min: 1,
    max: 500,
    step: 10,
    defaultDims: { width: 120, height: 80, depth: 100, diameter: 100 },
  },
  cm: {
    label: 'cm',
    min: 1,
    max: 100,
    step: 1,
    defaultDims: { width: 12, height: 8, depth: 10, diameter: 10 },
  },
  m: {
    label: 'm',
    min: 0.5,
    max: 20,
    step: 0.5,
    defaultDims: { width: 4, height: 2.5, depth: 3, diameter: 3 },
  },
};

export function createEmptySolidColorState(): SolidColorState {
  return { faces: {}, edges: {}, vertices: {} };
}

export function createEmptyAllSolidColors(): AllSolidColors {
  return {
    box: createEmptySolidColorState(),
    cylinder: createEmptySolidColorState(),
    prism: createEmptySolidColorState(),
    cone: createEmptySolidColorState(),
    sphere: createEmptySolidColorState(),
  };
}

export function getSolidPartCounts(type: SolidType): {
  faces: number;
  edges: number;
  vertices: number;
} {
  switch (type) {
    case 'box':
      return { faces: 6, edges: 12, vertices: 8 };
    case 'cylinder':
      return { faces: 3, edges: 2, vertices: 0 };
    case 'prism':
      return { faces: 5, edges: 9, vertices: 6 };
    case 'cone':
      return { faces: 2, edges: 1, vertices: 1 };
    case 'sphere':
      return { faces: 1, edges: 1, vertices: 0 };
  }
}

export interface SolidMetrics {
  volume: number;
  surfaceArea: number;
}

export function formatLength(value: number, unit: UnitType): string {
  const rounded = Number.isInteger(value)
    ? value.toLocaleString('ja-JP')
    : Number(value.toFixed(2)).toLocaleString('ja-JP', {
        maximumFractionDigits: 2,
      });
  return `${rounded} ${unit}`;
}

export function formatAreaOrVolume(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value >= 1000) {
    return Math.round(value).toLocaleString('ja-JP');
  }
  if (value >= 100) {
    return value.toLocaleString('ja-JP', { maximumFractionDigits: 1 });
  }
  return value.toLocaleString('ja-JP', { maximumFractionDigits: 2 });
}

export function getDimensionLegend(
  type: SolidType,
  dims: SolidDimensions,
  unit: UnitType,
): DimensionLegendItem[] {
  if (type === 'box' || type === 'prism') {
    return [
      {
        id: 'width',
        label: type === 'prism' ? 'ていへん' : 'はば',
        valueText: formatLength(dims.width, unit),
        axis: 'x',
      },
      {
        id: 'height',
        label: 'たかさ',
        valueText: formatLength(dims.height, unit),
        axis: 'y',
      },
      {
        id: 'depth',
        label: 'おくゆき',
        valueText: formatLength(dims.depth, unit),
        axis: 'z',
      },
    ];
  }
  if (type === 'cylinder' || type === 'cone') {
    return [
      {
        id: 'diameter',
        label: 'ちょっけい',
        valueText: formatLength(dims.diameter, unit),
        axis: 'd',
      },
      {
        id: 'height',
        label: 'たかさ',
        valueText: formatLength(dims.height, unit),
        axis: 'y',
      },
    ];
  }
  return [
    {
      id: 'diameter',
      label: 'ちょっけい',
      valueText: formatLength(dims.diameter, unit),
      axis: 'd',
    },
  ];
}

export function computeSolidMetrics(
  type: SolidType,
  dims: SolidDimensions,
): SolidMetrics {
  const { width: w, height: h, depth: d, diameter } = dims;
  const r = diameter / 2;

  switch (type) {
    case 'box':
      return {
        volume: w * h * d,
        surfaceArea: 2 * (w * h + h * d + d * w),
      };
    case 'cylinder':
      return {
        volume: Math.PI * r * r * h,
        surfaceArea: 2 * Math.PI * r * (r + h),
      };
    case 'prism': {
      const triangleArea = 0.5 * w * h;
      const slant = Math.hypot(w / 2, h);
      return {
        volume: triangleArea * d,
        surfaceArea: 2 * triangleArea + (w + 2 * slant) * d,
      };
    }
    case 'cone': {
      const slant = Math.hypot(r, h);
      return {
        volume: (Math.PI * r * r * h) / 3,
        surfaceArea: Math.PI * r * (r + slant),
      };
    }
    case 'sphere':
      return {
        volume: (4 / 3) * Math.PI * r * r * r,
        surfaceArea: 4 * Math.PI * r * r,
      };
  }
}

export function computeVisualScale(type: SolidType, dims: SolidDimensions): number {
  const TARGET_EXTENT = 4.2;
  let maxDim = 1;
  switch (type) {
    case 'box':
    case 'prism':
      maxDim = Math.max(dims.width, dims.height, dims.depth);
      break;
    case 'cylinder':
    case 'cone':
      maxDim = Math.max(dims.diameter, dims.height);
      break;
    case 'sphere':
      maxDim = dims.diameter;
      break;
  }
  return maxDim > 0 ? TARGET_EXTENT / maxDim : 1;
}

export function clampDimension(value: number, unit: UnitType): number {
  if (!Number.isFinite(value)) return UNIT_CONFIG[unit].min;
  const maxAllowed = unit === 'mm' ? 10000 : unit === 'cm' ? 1000 : 200;
  const minAllowed = unit === 'mm' ? 1 : unit === 'cm' ? 0.1 : 0.1;
  return Math.min(maxAllowed, Math.max(minAllowed, value));
}
