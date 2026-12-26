import { useCallback, useState } from 'react';
import type { AppUser } from '../../../types/tool';
import {
  AllSolidColors,
  AppSettings,
  DEFAULT_APP_SETTINGS,
  PAINT_COLORS,
  PaintColorOption,
  SolidDimensions,
  SolidType,
  UNIT_CONFIG,
  UnitType,
  createEmptyAllSolidColors,
} from '../types/solid';
import { readHomeLanguagePreference } from '../../../utils/homeLanguageStorage';

function cloneDefaultPalette(): PaintColorOption[] {
  return PAINT_COLORS.map((c) => ({ ...c }));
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

export function useRittaiStore(_user: AppUser | null, _authReady: boolean): RittaiStore {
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

  const flushCloudSave = useCallback(async () => {}, []);
  const hasPendingCloudSave = useCallback(() => false, []);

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
    isSignedIn: false,
    cloudLoading: false,
    saveError: null,
    flushCloudSave,
    hasPendingCloudSave,
  };
}
