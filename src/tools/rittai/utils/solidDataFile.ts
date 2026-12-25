import {
  ColorMap,
  SolidColorState,
  SolidDimensions,
  SolidType,
  UnitType,
  getSolidPartCounts,
} from '../types/solid';

export const SOLID_DATA_FORMAT = 'rittai-viewer-data';
export const SOLID_DATA_VERSION = 1;
const MAX_IMPORT_BYTES = 1024 * 1024; // 1 MB safety limit

const VALID_SOLID_TYPES = new Set<SolidType>([
  'box',
  'cylinder',
  'prism',
  'cone',
  'sphere',
]);

const VALID_UNITS = new Set<UnitType>(['mm', 'cm', 'm']);

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const INDEX_KEY_RE = /^(0|[1-9]\d*)$/;

const ALLOWED_ROOT_KEYS = new Set([
  'format',
  'version',
  'solidType',
  'unit',
  'dimensions',
  'colors',
  'savedAt',
]);

const REQUIRED_ROOT_KEYS = [
  'format',
  'version',
  'solidType',
  'unit',
  'dimensions',
  'colors',
];

const EXACT_DIM_KEYS = ['width', 'height', 'depth', 'diameter'];
const EXACT_COLOR_GROUP_KEYS = ['faces', 'edges', 'vertices'];

export interface SolidDataFilePayload {
  format: typeof SOLID_DATA_FORMAT;
  version: typeof SOLID_DATA_VERSION;
  solidType: SolidType;
  unit: UnitType;
  dimensions: SolidDimensions;
  colors: SolidColorState;
  savedAt: string;
}

export interface ParsedSolidData {
  solidType: SolidType;
  unit: UnitType;
  dimensions: SolidDimensions;
  colors: SolidColorState;
}

export type SolidDataParseError =
  | 'file_too_large'
  | 'invalid_json'
  | 'invalid_format';

export type SolidDataParseResult =
  | { ok: true; data: ParsedSolidData }
  | { ok: false; error: SolidDataParseError };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function getUnitBounds(unit: UnitType): { min: number; max: number } {
  if (unit === 'mm') return { min: 1, max: 10000 };
  if (unit === 'cm') return { min: 0.1, max: 1000 };
  return { min: 0.1, max: 200 };
}

function formatNumForFilename(value: number): string {
  const rounded = Number.isInteger(value) ? value : Number(value.toFixed(2));
  return String(rounded).replace(/[^0-9.]/g, '');
}

function formatDateForFilename(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildSolidDataFilename(
  solidLabel: string,
  solidType: SolidType,
  dims: SolidDimensions,
  unit: UnitType,
  date: Date = new Date(),
): string {
  const safeLabel =
    solidLabel
      .replace(/[\\/:*?"<>|\s]+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '') || solidType;
  const datePart = formatDateForFilename(date);

  let sizePart: string;
  if (solidType === 'box' || solidType === 'prism') {
    sizePart = `${formatNumForFilename(dims.width)}x${formatNumForFilename(dims.height)}x${formatNumForFilename(dims.depth)}${unit}`;
  } else if (solidType === 'cylinder' || solidType === 'cone') {
    sizePart = `${formatNumForFilename(dims.diameter)}x${formatNumForFilename(dims.height)}${unit}`;
  } else {
    sizePart = `${formatNumForFilename(dims.diameter)}${unit}`;
  }

  return `${safeLabel}_${sizePart}_${datePart}.json`;
}

export function createSolidDataPayload(
  solidType: SolidType,
  unit: UnitType,
  dims: SolidDimensions,
  colors: SolidColorState,
): SolidDataFilePayload {
  const counts = getSolidPartCounts(solidType);

  const sanitizeColorMap = (map: ColorMap, maxCount: number): ColorMap => {
    const out: ColorMap = {};
    for (const [k, v] of Object.entries(map)) {
      if (!INDEX_KEY_RE.test(k)) continue;
      const idx = Number(k);
      if (idx < 0 || idx >= maxCount) continue;
      if (typeof v !== 'string' || !HEX_COLOR_RE.test(v)) continue;
      out[idx] = v.toLowerCase();
    }
    return out;
  };

  return {
    format: SOLID_DATA_FORMAT,
    version: SOLID_DATA_VERSION,
    solidType,
    unit,
    dimensions: {
      width: Number(dims.width),
      height: Number(dims.height),
      depth: Number(dims.depth),
      diameter: Number(dims.diameter),
    },
    colors: {
      faces: sanitizeColorMap(colors.faces, counts.faces),
      edges: sanitizeColorMap(colors.edges, counts.edges),
      vertices: sanitizeColorMap(colors.vertices, counts.vertices),
    },
    savedAt: new Date().toISOString(),
  };
}

export function downloadSolidDataJson(
  payload: SolidDataFilePayload,
  filename: string,
): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function validateColorMap(raw: unknown, maxCount: number): ColorMap | null {
  if (!isPlainObject(raw)) return null;
  const out: ColorMap = {};
  for (const key of Object.keys(raw)) {
    if (!INDEX_KEY_RE.test(key)) return null;
    const idx = Number(key);
    if (!Number.isSafeInteger(idx) || idx < 0 || idx >= maxCount) return null;
    const val = raw[key];
    if (typeof val !== 'string' || !HEX_COLOR_RE.test(val)) return null;
    out[idx] = val.toLowerCase();
  }
  return out;
}

export function parseSolidDataJson(rawText: string): SolidDataParseResult {
  if (rawText.length > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'file_too_large' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'invalid_json' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'invalid_format' };
  }

  const rootKeys = Object.keys(parsed);
  for (const key of rootKeys) {
    if (!ALLOWED_ROOT_KEYS.has(key)) {
      return { ok: false, error: 'invalid_format' };
    }
  }
  for (const req of REQUIRED_ROOT_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(parsed, req)) {
      return { ok: false, error: 'invalid_format' };
    }
  }

  if (parsed.format !== SOLID_DATA_FORMAT) {
    return { ok: false, error: 'invalid_format' };
  }
  if (parsed.version !== SOLID_DATA_VERSION) {
    return { ok: false, error: 'invalid_format' };
  }

  if (
    typeof parsed.solidType !== 'string' ||
    !VALID_SOLID_TYPES.has(parsed.solidType as SolidType)
  ) {
    return { ok: false, error: 'invalid_format' };
  }
  const solidType = parsed.solidType as SolidType;

  if (
    typeof parsed.unit !== 'string' ||
    !VALID_UNITS.has(parsed.unit as UnitType)
  ) {
    return { ok: false, error: 'invalid_format' };
  }
  const unit = parsed.unit as UnitType;

  if (Object.prototype.hasOwnProperty.call(parsed, 'savedAt')) {
    if (
      typeof parsed.savedAt !== 'string' ||
      Number.isNaN(Date.parse(parsed.savedAt))
    ) {
      return { ok: false, error: 'invalid_format' };
    }
  }

  const rawDims = parsed.dimensions;
  if (!isPlainObject(rawDims)) {
    return { ok: false, error: 'invalid_format' };
  }
  const dimKeys = Object.keys(rawDims);
  if (
    dimKeys.length !== EXACT_DIM_KEYS.length ||
    !EXACT_DIM_KEYS.every((k) => Object.prototype.hasOwnProperty.call(rawDims, k))
  ) {
    return { ok: false, error: 'invalid_format' };
  }

  const bounds = getUnitBounds(unit);
  const readDim = (key: keyof SolidDimensions): number | null => {
    const val = rawDims[key];
    if (typeof val !== 'number' || !Number.isFinite(val)) return null;
    if (val < bounds.min || val > bounds.max) return null;
    return val;
  };

  const width = readDim('width');
  const height = readDim('height');
  const depth = readDim('depth');
  const diameter = readDim('diameter');
  if (width === null || height === null || depth === null || diameter === null) {
    return { ok: false, error: 'invalid_format' };
  }

  const rawColors = parsed.colors;
  if (!isPlainObject(rawColors)) {
    return { ok: false, error: 'invalid_format' };
  }
  const colorGroupKeys = Object.keys(rawColors);
  if (
    colorGroupKeys.length !== EXACT_COLOR_GROUP_KEYS.length ||
    !EXACT_COLOR_GROUP_KEYS.every((k) =>
      Object.prototype.hasOwnProperty.call(rawColors, k),
    )
  ) {
    return { ok: false, error: 'invalid_format' };
  }

  const counts = getSolidPartCounts(solidType);
  const faces = validateColorMap(rawColors.faces, counts.faces);
  const edges = validateColorMap(rawColors.edges, counts.edges);
  const vertices = validateColorMap(rawColors.vertices, counts.vertices);
  if (!faces || !edges || !vertices) {
    return { ok: false, error: 'invalid_format' };
  }

  return {
    ok: true,
    data: {
      solidType,
      unit,
      dimensions: { width, height, depth, diameter },
      colors: { faces, edges, vertices },
    },
  };
}
