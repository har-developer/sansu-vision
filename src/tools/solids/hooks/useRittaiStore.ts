import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppUser } from '../../../types/tool';
import { supabase } from '../../../lib/supabase';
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
import {
  readHomeLanguagePreference,
  saveHomeLanguagePreference,
} from '../../../utils/languageStorage';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const SOLID_TYPES: SolidType[] = ['box', 'cylinder', 'prism', 'cone', 'sphere'];
const UNITS: UnitType[] = ['mm', 'cm', 'm'];
const LANGUAGES: Language[] = ['ja', 'en', 'zh'];
const JA_SCRIPTS: JaScriptMode[] = ['hiragana', 'kanji'];
const EDGE_THICKNESSES: EdgeThickness[] = ['thin', 'normal', 'thick'];
const VERTEX_SIZES: VertexSize[] = ['small', 'normal', 'large'];

interface PersistedRittaiState {
  solidType: SolidType;
  unit: UnitType;
  dims: SolidDimensions;
  allColors: AllSolidColors;
  customPalette: PaintColorOption[];
  settings: AppSettings;
}

function cloneDefaultPalette(): PaintColorOption[] {
  return PAINT_COLORS.map((c) => ({ ...c }));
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
    const val = obj[String(i)];
    if (typeof val === 'string' && HEX_COLOR_RE.test(val)) {
      out[i] = val.toLowerCase();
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

function sanitizePalette(raw: unknown): PaintColorOption[] {
  const fallback = cloneDefaultPalette();
  if (!Array.isArray(raw) || raw.length !== 8) return fallback;
  return raw.map((entry, idx) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      return fallback[idx];
    }
    const obj = entry as Record<string, unknown>;
    const id =
      typeof obj.id === 'string' &&
      obj.id.length >= 1 &&
      obj.id.length <= 128 &&
      VALID_ID_RE.test(obj.id)
        ? obj.id
        : fallback[idx].id;
    const label =
      typeof obj.label === 'string' &&
      obj.label.trim().length >= 1 &&
      obj.label.length <= 32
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
      typeof obj.jaScriptMode === 'string' &&
      JA_SCRIPTS.includes(obj.jaScriptMode as JaScriptMode)
        ? (obj.jaScriptMode as JaScriptMode)
        : d.jaScriptMode,
    showDimensionLines:
      typeof obj.showDimensionLines === 'boolean'
        ? obj.showDimensionLines
        : d.showDimensionLines,
    showFloor: typeof obj.showFloor === 'boolean' ? obj.showFloor : d.showFloor,
    showShadow: typeof obj.showShadow === 'boolean' ? obj.showShadow : d.showShadow,
    allowMetrics:
      typeof obj.allowMetrics === 'boolean' ? obj.allowMetrics : d.allowMetrics,
    allowResize:
      typeof obj.allowResize === 'boolean' ? obj.allowResize : d.allowResize,
    allowCustomColor:
      typeof obj.allowCustomColor === 'boolean'
        ? obj.allowCustomColor
        : d.allowCustomColor,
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

function sanitizePersistedState(raw: unknown): PersistedRittaiState {
  const obj =
    typeof raw === 'object' && raw !== null && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const solidType: SolidType =
    typeof obj.solidType === 'string' && SOLID_TYPES.includes(obj.solidType as SolidType)
      ? (obj.solidType as SolidType)
      : 'box';
  const unit: UnitType =
    typeof obj.unit === 'string' && UNITS.includes(obj.unit as UnitType)
      ? (obj.unit as UnitType)
      : 'cm';
  const defaults = UNIT_CONFIG[unit].defaultDims;
  const rawDims =
    typeof obj.dims === 'object' && obj.dims !== null && !Array.isArray(obj.dims)
      ? (obj.dims as Record<string, unknown>)
      : {};
  const dims: SolidDimensions = {
    width: clampDim(rawDims.width, defaults.width),
    height: clampDim(rawDims.height, defaults.height),
    depth: clampDim(rawDims.depth, defaults.depth),
    diameter: clampDim(rawDims.diameter, defaults.diameter),
  };
  const rawColors =
    typeof obj.allColors === 'object' &&
    obj.allColors !== null &&
    !Array.isArray(obj.allColors)
      ? (obj.allColors as Record<string, unknown>)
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
    solidType,
    unit,
    dims,
    allColors,
    customPalette: sanitizePalette(obj.customPalette),
    settings: sanitizeSettings(obj.settings),
  };
}

export function hasAnyColorsInAllSolids(all: AllSolidColors): boolean {
  return (Object.keys(all) as SolidType[]).some((k) => {
    const s = all[k];
    return (
      Object.keys(s.faces).length > 0 ||
      Object.keys(s.edges).length > 0 ||
      Object.keys(s.vertices).length > 0
    );
  });
}

export interface RittaiStore {
  solidType: SolidType;
  setSolidType: React.Dispatch<React.SetStateAction<SolidType>>;
  unit: UnitType;
  setUnit: React.Dispatch<React.SetStateAction<UnitType>>;
  dims: SolidDimensions;
  setDims: React.Dispatch<React.SetStateAction<SolidDimensions>>;
  allColors: AllSolidColors;
  setAllColors: React.Dispatch<React.SetStateAction<AllSolidColors>>;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  customPalette: PaintColorOption[];
  setCustomPalette: React.Dispatch<React.SetStateAction<PaintColorOption[]>>;
  resetPalette: () => void;
  clearAllSolids: () => void;
  resetToolSettings: () => void;
  resetAllSettings: () => void;
  isSignedIn: boolean;
  cloudLoading: boolean;
  saveError: string | null;
  flushCloudSave: () => Promise<void>;
  hasPendingCloudSave: () => boolean;
}

export function useRittaiStore(user: AppUser | null, authReady: boolean): RittaiStore {
  const [solidType, setSolidType] = useState<SolidType>('box');
  const [unit, setUnit] = useState<UnitType>('cm');
  const [dims, setDims] = useState<SolidDimensions>(() => ({
    ...UNIT_CONFIG.cm.defaultDims,
  }));
  const [allColors, setAllColors] = useState<AllSolidColors>(() =>
    createEmptyAllSolidColors(),
  );
  const [settings, setSettings] = useState<AppSettings>(() => {
    const savedLang = readHomeLanguagePreference();
    return {
      ...DEFAULT_APP_SETTINGS,
      ...(savedLang ?? {}),
    };
  });
  const [customPalette, setCustomPalette] = useState<PaintColorOption[]>(() =>
    cloneDefaultPalette(),
  );

  const [cloudLoading, setCloudLoading] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const hydratedUserIdRef = useRef<string | null>(null);
  const lastSavedSigRef = useRef<string>('');
  const pendingSaveRef = useRef<boolean>(false);
  const saveTimerRef = useRef<number | null>(null);

  const snapshotRef = useRef<PersistedRittaiState>({
    solidType,
    unit,
    dims,
    allColors,
    customPalette,
    settings,
  });
  snapshotRef.current = {
    solidType,
    unit,
    dims,
    allColors,
    customPalette,
    settings,
  };

  const userIdRef = useRef<string | null>(user?.id ?? null);
  userIdRef.current = user?.id ?? null;

  const persistToSupabase = useCallback(async (uid: string, data: PersistedRittaiState) => {
    if (!supabase) return;
    const sig = JSON.stringify(data);
    if (sig === lastSavedSigRef.current) {
      pendingSaveRef.current = false;
      return;
    }

    const { error } = await supabase.from('rittai_states').upsert(
      {
        user_id: uid,
        data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );

    if (error) {
      setSaveError('データの保存に失敗しました。通信状況を確認してください。');
      return;
    }
    lastSavedSigRef.current = sig;
    pendingSaveRef.current = false;
    setSaveError(null);
  }, []);

  // Load saved state when user signs in
  useEffect(() => {
    if (!authReady) return;
    const uid = user?.id ?? null;

    if (!uid || !supabase) {
      hydratedUserIdRef.current = null;
      lastSavedSigRef.current = '';
      pendingSaveRef.current = false;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      setCloudLoading(false);
      setSaveError(null);
      return;
    }

    if (hydratedUserIdRef.current === uid) return;

    let cancelled = false;
    setCloudLoading(true);
    setSaveError(null);

    void (async () => {
      try {
        const { data: row, error } = await supabase
          .from('rittai_states')
          .select('data')
          .eq('user_id', uid)
          .maybeSingle();

        if (cancelled) return;
        if (error) {
          setSaveError('データの読み込みに失敗しました。');
          hydratedUserIdRef.current = uid;
          return;
        }

        if (row && row.data) {
          const loaded = sanitizePersistedState(row.data);
          lastSavedSigRef.current = JSON.stringify(loaded);
          setSolidType(loaded.solidType);
          setUnit(loaded.unit);
          setDims(loaded.dims);
          setAllColors(loaded.allColors);
          setCustomPalette(loaded.customPalette);
          setSettings(loaded.settings);
          saveHomeLanguagePreference({
            language: loaded.settings.language,
            jaScriptMode: loaded.settings.jaScriptMode,
          });
        } else {
          // First-time sign in: save initial/guest edits right away
          const initial = snapshotRef.current;
          await persistToSupabase(uid, initial);
        }
        if (!cancelled) {
          hydratedUserIdRef.current = uid;
        }
      } finally {
        if (!cancelled) {
          setCloudLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user?.id, persistToSupabase]);

  // Debounced auto-save on state changes while signed in
  useEffect(() => {
    const uid = user?.id ?? null;
    if (!uid || !supabase || hydratedUserIdRef.current !== uid) return;

    const current: PersistedRittaiState = {
      solidType,
      unit,
      dims,
      allColors,
      customPalette,
      settings,
    };
    const sig = JSON.stringify(current);
    if (sig === lastSavedSigRef.current) return;

    pendingSaveRef.current = true;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void persistToSupabase(uid, snapshotRef.current);
    }, 600);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [user?.id, solidType, unit, dims, allColors, customPalette, settings, persistToSupabase]);

  const flushCloudSave = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid || !supabase || hydratedUserIdRef.current !== uid) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    await persistToSupabase(uid, snapshotRef.current);
  }, [persistToSupabase]);

  const hasPendingCloudSave = useCallback(() => pendingSaveRef.current, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetPalette = useCallback(() => {
    setCustomPalette(cloneDefaultPalette());
  }, []);

  const clearAllSolids = useCallback(() => {
    setAllColors(createEmptyAllSolidColors());
  }, []);

  const resetToolSettings = useCallback(() => {
    setSolidType('box');
    setUnit('cm');
    setDims({ ...UNIT_CONFIG.cm.defaultDims });
    setAllColors(createEmptyAllSolidColors());
    setSettings((prev) => ({
      ...DEFAULT_APP_SETTINGS,
      darkMode: prev.darkMode,
      language: prev.language,
      jaScriptMode: prev.jaScriptMode,
    }));
    setCustomPalette(cloneDefaultPalette());
  }, []);

  const resetAllSettings = useCallback(() => {
    setSolidType('box');
    setUnit('cm');
    setDims({ ...UNIT_CONFIG.cm.defaultDims });
    setAllColors(createEmptyAllSolidColors());
    setSettings({ ...DEFAULT_APP_SETTINGS });
    setCustomPalette(cloneDefaultPalette());
  }, []);

  return {
    solidType,
    setSolidType,
    unit,
    setUnit,
    dims,
    setDims,
    allColors,
    setAllColors,
    settings,
    updateSettings,
    customPalette,
    setCustomPalette,
    resetPalette,
    clearAllSolids,
    resetToolSettings,
    resetAllSettings,
    isSignedIn: Boolean(user && supabase),
    cloudLoading,
    saveError,
    flushCloudSave,
    hasPendingCloudSave,
  };
}
