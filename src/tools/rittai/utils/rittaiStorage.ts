import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  OperationType,
  db,
  handleFirestoreError,
} from '../../../firebase';
import {
  AllSolidColors,
  AppSettings,
  ColorMap,
  DEFAULT_APP_SETTINGS,
  EdgeThickness,
  JaScriptMode,
  Language,
  PAINT_COLORS,
  PaintColorOption,
  SolidColorState,
  SolidDimensions,
  SolidType,
  UNIT_CONFIG,
  UnitType,
  VertexSize,
  createEmptyAllSolidColors,
  deriveBorderHex,
  getSolidPartCounts,
} from '../types/solid';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const SOLID_TYPES: SolidType[] = ['box', 'cylinder', 'prism', 'cone', 'sphere'];
const UNITS: UnitType[] = ['mm', 'cm', 'm'];
const LANGUAGES: Language[] = ['ja', 'en', 'zh'];
const JA_SCRIPTS: JaScriptMode[] = ['hiragana', 'kanji'];
const EDGE_THICKNESSES: EdgeThickness[] = ['thin', 'normal', 'thick'];
const VERTEX_SIZES: VertexSize[] = ['small', 'normal', 'large'];

export interface RittaiPersistedState {
  solidType: SolidType;
  unit: UnitType;
  dims: SolidDimensions;
  allColors: AllSolidColors;
  customPalette: PaintColorOption[];
  settings: AppSettings;
}

export interface LoadedRittaiResult {
  exists: boolean;
  data: RittaiPersistedState | null;
}

function clampDim(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(10000, Math.max(0.1, val));
}

function sanitizeColorMap(raw: unknown, maxCount: number): ColorMap {
  const out: ColorMap = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out;
  const obj = raw as Record<string, unknown>;
  for (let i = 0; i < maxCount; i++) {
    const key = String(i);
    const val = obj[key];
    if (typeof val === 'string' && HEX_COLOR_RE.test(val)) {
      out[i] = val.toLowerCase();
    }
  }
  return out;
}

/** Converts numeric keys into string keys matching Firestore map rules strictly. */
function serializeColorMap(map: ColorMap, maxCount: number): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < maxCount; i++) {
    const val = map[i];
    if (typeof val === 'string' && HEX_COLOR_RE.test(val)) {
      out[String(i)] = val.toLowerCase();
    }
  }
  return out;
}

function sanitizeSolidColorState(raw: unknown, type: SolidType): SolidColorState {
  const counts = getSolidPartCounts(type);
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { faces: {}, edges: {}, vertices: {} };
  }
  const obj = raw as Record<string, unknown>;
  return {
    faces: sanitizeColorMap(obj.faces, counts.faces),
    edges: sanitizeColorMap(obj.edges, counts.edges),
    vertices: sanitizeColorMap(obj.vertices, counts.vertices),
  };
}

function serializeAllColors(allColors: AllSolidColors): Record<SolidType, {
  faces: Record<string, string>;
  edges: Record<string, string>;
  vertices: Record<string, string>;
}> {
  const make = (type: SolidType) => {
    const counts = getSolidPartCounts(type);
    const s = allColors[type];
    return {
      faces: serializeColorMap(s.faces, counts.faces),
      edges: serializeColorMap(s.edges, counts.edges),
      vertices: serializeColorMap(s.vertices, counts.vertices),
    };
  };
  return {
    box: make('box'),
    cylinder: make('cylinder'),
    prism: make('prism'),
    cone: make('cone'),
    sphere: make('sphere'),
  };
}

function sanitizePalette(raw: unknown): PaintColorOption[] {
  const fallback = PAINT_COLORS.map((c) => ({ ...c }));
  if (!Array.isArray(raw) || raw.length !== 8) return fallback;
  return raw.map((entry, idx) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      return fallback[idx];
    }
    const obj = entry as Record<string, unknown>;
    const id =
      typeof obj.id === 'string' && obj.id.length >= 1 && obj.id.length <= 128 && VALID_ID_RE.test(obj.id)
        ? obj.id
        : fallback[idx].id;
    const label =
      typeof obj.label === 'string' && obj.label.trim().length >= 1 && obj.label.length <= 32
        ? obj.label
        : fallback[idx].label;
    const hex =
      typeof obj.hex === 'string' && HEX_COLOR_RE.test(obj.hex)
        ? obj.hex.toLowerCase()
        : fallback[idx].hex;
    const borderHex =
      typeof obj.borderHex === 'string' && HEX_COLOR_RE.test(obj.borderHex)
        ? obj.borderHex.toLowerCase()
        : deriveBorderHex(hex);
    return { id, label, hex, borderHex };
  });
}

function serializePalette(palette: PaintColorOption[]): PaintColorOption[] {
  return sanitizePalette(palette);
}

function sanitizeSettings(raw: unknown): AppSettings {
  const d = DEFAULT_APP_SETTINGS;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ...d };
  }
  const obj = raw as Record<string, unknown>;
  return {
    darkMode: typeof obj.darkMode === 'boolean' ? obj.darkMode : d.darkMode,
    language:
      typeof obj.language === 'string' && LANGUAGES.includes(obj.language as Language)
        ? (obj.language as Language)
        : d.language,
    jaScriptMode:
      typeof obj.jaScriptMode === 'string' && JA_SCRIPTS.includes(obj.jaScriptMode as JaScriptMode)
        ? (obj.jaScriptMode as JaScriptMode)
        : d.jaScriptMode,
    showDimensionLines:
      typeof obj.showDimensionLines === 'boolean' ? obj.showDimensionLines : d.showDimensionLines,
    showFloor: typeof obj.showFloor === 'boolean' ? obj.showFloor : d.showFloor,
    showShadow: typeof obj.showShadow === 'boolean' ? obj.showShadow : d.showShadow,
    allowMetrics: typeof obj.allowMetrics === 'boolean' ? obj.allowMetrics : d.allowMetrics,
    allowResize: typeof obj.allowResize === 'boolean' ? obj.allowResize : d.allowResize,
    allowCustomColor:
      typeof obj.allowCustomColor === 'boolean' ? obj.allowCustomColor : d.allowCustomColor,
    edgeThickness:
      typeof obj.edgeThickness === 'string' &&
      EDGE_THICKNESSES.includes(obj.edgeThickness as EdgeThickness)
        ? (obj.edgeThickness as EdgeThickness)
        : d.edgeThickness,
    vertexSize:
      typeof obj.vertexSize === 'string' &&
      VERTEX_SIZES.includes(obj.vertexSize as VertexSize)
        ? (obj.vertexSize as VertexSize)
        : d.vertexSize,
  };
}

export async function loadRittaiFromCloud(userId: string): Promise<LoadedRittaiResult> {
  const path = `users/${userId}/toolData/rittai`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'toolData', 'rittai'));
    if (!snap.exists()) {
      return { exists: false, data: null };
    }
    const raw = snap.data() as Record<string, unknown>;
    const solidType: SolidType =
      typeof raw.solidType === 'string' && SOLID_TYPES.includes(raw.solidType as SolidType)
        ? (raw.solidType as SolidType)
        : 'box';
    const unit: UnitType =
      typeof raw.unit === 'string' && UNITS.includes(raw.unit as UnitType)
        ? (raw.unit as UnitType)
        : 'cm';
    const defaults = UNIT_CONFIG[unit].defaultDims;
    const rawDims =
      typeof raw.dims === 'object' && raw.dims !== null && !Array.isArray(raw.dims)
        ? (raw.dims as Record<string, unknown>)
        : {};
    const dims: SolidDimensions = {
      width: clampDim(rawDims.width, defaults.width),
      height: clampDim(rawDims.height, defaults.height),
      depth: clampDim(rawDims.depth, defaults.depth),
      diameter: clampDim(rawDims.diameter, defaults.diameter),
    };
    const rawColors =
      typeof raw.allColors === 'object' && raw.allColors !== null && !Array.isArray(raw.allColors)
        ? (raw.allColors as Record<string, unknown>)
        : {};
    const allColors: AllSolidColors = {
      ...createEmptyAllSolidColors(),
      box: sanitizeSolidColorState(rawColors.box, 'box'),
      cylinder: sanitizeSolidColorState(rawColors.cylinder, 'cylinder'),
      prism: sanitizeSolidColorState(rawColors.prism, 'prism'),
      cone: sanitizeSolidColorState(rawColors.cone, 'cone'),
      sphere: sanitizeSolidColorState(rawColors.sphere, 'sphere'),
    };
    return {
      exists: true,
      data: {
        solidType,
        unit,
        dims,
        allColors,
        customPalette: sanitizePalette(raw.customPalette),
        settings: sanitizeSettings(raw.settings),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function buildRittaiSignature(state: RittaiPersistedState): string {
  return JSON.stringify({
    solidType: state.solidType,
    unit: state.unit,
    dims: {
      width: clampDim(state.dims.width, 1),
      height: clampDim(state.dims.height, 1),
      depth: clampDim(state.dims.depth, 1),
      diameter: clampDim(state.dims.diameter, 1),
    },
    allColors: serializeAllColors(state.allColors),
    customPalette: serializePalette(state.customPalette),
    settings: sanitizeSettings(state.settings),
  });
}

export async function saveRittaiToCloud(
  userId: string,
  state: RittaiPersistedState,
  docExists: boolean,
): Promise<boolean> {
  const path = `users/${userId}/toolData/rittai`;
  const ref = doc(db, 'users', userId, 'toolData', 'rittai');

  const safePayload = {
    solidType: SOLID_TYPES.includes(state.solidType) ? state.solidType : 'box',
    unit: UNITS.includes(state.unit) ? state.unit : 'cm',
    dims: {
      width: clampDim(state.dims.width, UNIT_CONFIG.cm.defaultDims.width),
      height: clampDim(state.dims.height, UNIT_CONFIG.cm.defaultDims.height),
      depth: clampDim(state.dims.depth, UNIT_CONFIG.cm.defaultDims.depth),
      diameter: clampDim(state.dims.diameter, UNIT_CONFIG.cm.defaultDims.diameter),
    },
    allColors: serializeAllColors(state.allColors),
    customPalette: serializePalette(state.customPalette),
    settings: sanitizeSettings(state.settings),
  };

  try {
    if (docExists) {
      await updateDoc(ref, {
        ...safePayload,
        updatedAt: serverTimestamp(),
      });
      return true;
    }

    await setDoc(ref, {
      ownerId: userId,
      ...safePayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    // If document was deleted remotely before updateDoc, retry once with setDoc
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (docExists && code === 'not-found') {
      try {
        await setDoc(ref, {
          ownerId: userId,
          ...safePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (retryError) {
        handleFirestoreError(retryError, OperationType.CREATE, path);
      }
    }
    handleFirestoreError(
      error,
      docExists ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}
