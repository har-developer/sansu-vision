import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  FlipVertical2,
  LogOut,
  Minus,
  Plus,
  RotateCcw,
  Settings,
} from 'lucide-react';
import type { ToolRuntimeProps } from '../../types/tool';
import {
  AppSettings,
  DimensionLegendItem,
  PAINT_COLORS,
  PaintTarget,
  SOLID_SPECS,
  SolidDimensions,
  SolidType,
  UnitType,
  ViewMode,
  computeSolidMetrics,
  createEmptySolidColorState,
  formatAreaOrVolume,
  getDimensionLegend,
  getSolidPartCounts,
} from './types/solid';
import { getTranslations } from './i18n/translations';
import { SolidViewport, SolidViewportHandle } from './components/SolidViewport';
import { ControlDock } from './components/ControlDock';
import { SettingsModal } from './components/SettingsModal';
import { SolidDataMenu } from './components/SolidDataMenu';
import { LoadingOverlay } from '../../components/LoadingOverlay';
import { ParsedSolidData } from './utils/solidDataFile';
import {
  RittaiStore,
  hasAnyColorsInAllSolids,
  useRittaiStore,
} from './hooks/useRittaiStore';

const LEGEND_LINE_COLOR: Record<DimensionLegendItem['axis'], string> = {
  x: '#df8290',
  y: '#62b895',
  z: '#6c97d6',
  d: '#6c97d6',
};

const LEGEND_TEXT_LIGHT: Record<DimensionLegendItem['axis'], string> = {
  x: 'text-rose-700',
  y: 'text-emerald-700',
  z: 'text-blue-700',
  d: 'text-blue-700',
};

const LEGEND_TEXT_DARK: Record<DimensionLegendItem['axis'], string> = {
  x: 'text-rose-300',
  y: 'text-emerald-300',
  z: 'text-blue-300',
  d: 'text-blue-300',
};

export interface RittaiAppProps extends ToolRuntimeProps {
  store?: RittaiStore;
}

export function RittaiApp({
  onExitToHome,
  user,
  authReady,
  onDarkModeChange,
  store: externalStore,
}: RittaiAppProps) {
  const internalStore = useRittaiStore(externalStore ? null : user, externalStore ? false : authReady);
  const store = externalStore ?? internalStore;

  const {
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
    isSignedIn,
    saveError,
    flushCloudSave,
    hasPendingCloudSave,
  } = store;

  const viewportRef = useRef<SolidViewportHandle | null>(null);

  const [paintColor, setPaintColor] = useState<string>(
    () => customPalette[4]?.hex ?? PAINT_COLORS[4].hex,
  );
  const [paintTarget, setPaintTarget] = useState<PaintTarget>('face');
  const [viewMode, setViewMode] = useState<ViewMode>('solid');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [showingBack, setShowingBack] = useState<boolean>(false);
  const [showMetrics, setShowMetrics] = useState<boolean>(false);
  const [orientMode, setOrientMode] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [dataModalOpen, setDataModalOpen] = useState<boolean>(false);
  const [exitPromptOpen, setExitPromptOpen] = useState<boolean>(false);
  const [exitingSave, setExitingSave] = useState<boolean>(false);
  const [saveRequestId, setSaveRequestId] = useState<number>(0);

  const t = getTranslations(settings.language, settings.jaScriptMode);
  const dark = settings.darkMode;

  useEffect(() => {
    document.documentElement.lang =
      settings.language === 'zh' ? 'zh-CN' : settings.language;
    document.body.style.backgroundColor = dark ? '#182230' : '#e1e7ef';
  }, [settings.language, dark]);

  useEffect(() => {
    onDarkModeChange?.(dark);
  }, [dark, onDarkModeChange]);

  useEffect(() => {
    if (!settings.allowMetrics) setShowMetrics(false);
  }, [settings.allowMetrics]);

  // Keep paint target valid if solidType changes externally (e.g. cloud load)
  useEffect(() => {
    const spec = SOLID_SPECS.find((s) => s.type === solidType);
    if (spec && !spec.hasVertices) {
      setPaintTarget((prev) => (prev === 'vertex' ? 'edge' : prev));
    }
  }, [solidType]);

  // Auto-hide the controls panel when save/load or exit confirmation dialogs appear
  useEffect(() => {
    if (dataModalOpen || exitPromptOpen) {
      setDockCollapsed(true);
    }
  }, [dataModalOpen, exitPromptOpen]);

  // Warn before browser reload/close only when there are unsaved guest edits or pending cloud save
  const allColorsRef = useRef(allColors);
  allColorsRef.current = allColors;
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isSignedIn) {
        if (hasPendingCloudSave()) {
          e.preventDefault();
          e.returnValue = '';
        }
        return;
      }
      if (hasAnyColorsInAllSolids(allColorsRef.current)) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isSignedIn, hasPendingCloudSave]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (exitPromptOpen) {
        if (e.key === 'Escape') setExitPromptOpen(false);
        return;
      }
      if (settingsOpen || dataModalOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        setShowingBack(false);
        viewportRef.current?.resetView();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, dataModalOpen, exitPromptOpen]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      updateSettings(patch);
      if (patch.allowMetrics === false) {
        setShowMetrics(false);
      }
    },
    [updateSettings],
  );

  const handleResetAllSettings = useCallback(() => {
    resetToolSettings();
    setPaintColor(PAINT_COLORS[4].hex);
    setPaintTarget('face');
    setViewMode('solid');
    setOrientMode(false);
    setShowingBack(false);
    setShowMetrics(false);
    setSettingsOpen(false);
    viewportRef.current?.resetView();
  }, [resetToolSettings]);

  const handleChangeSolidType = useCallback(
    (nextType: SolidType) => {
      setSolidType(nextType);
      const spec = SOLID_SPECS.find((s) => s.type === nextType);
      if (spec && !spec.hasVertices) {
        setPaintTarget((prev) => (prev === 'vertex' ? 'edge' : prev));
      }
    },
    [setSolidType],
  );

  const handleChangePaintTarget = useCallback((next: PaintTarget) => {
    setOrientMode(false);
    setPaintTarget(next);
    if (next === 'face') {
      setViewMode((prev) => (prev === 'frame' ? 'solid' : prev));
    } else {
      setViewMode((prev) => (prev === 'faces' ? 'solid' : prev));
    }
  }, []);

  const handleSelectViewMode = useCallback((next: ViewMode) => {
    setViewMode(next);
    if (next === 'frame') {
      setOrientMode(false);
      setPaintTarget((prev) => (prev === 'face' ? 'edge' : prev));
    } else if (next === 'faces') {
      setPaintTarget('face');
    }
  }, []);

  const handleToggleOrientMode = useCallback(() => {
    setOrientMode((prev) => {
      const next = !prev;
      if (next) {
        setViewMode((vm) => (vm === 'frame' ? 'solid' : vm));
      }
      return next;
    });
  }, []);

  const handleChangePaintColor = useCallback((hex: string) => {
    setOrientMode(false);
    setPaintColor(hex);
  }, []);

  const handleChangeDim = useCallback(
    (key: keyof SolidDimensions, val: number) => {
      setDims((prev) => ({ ...prev, [key]: val }));
    },
    [setDims],
  );

  const handleChangeUnit = useCallback(
    (nextUnit: UnitType) => {
      if (nextUnit === unit) return;
      const factorToMm: Record<UnitType, number> = { mm: 1, cm: 10, m: 1000 };
      const ratio = factorToMm[unit] / factorToMm[nextUnit];
      setDims((prev) => ({
        width: Number((prev.width * ratio).toFixed(2)),
        height: Number((prev.height * ratio).toFixed(2)),
        depth: Number((prev.depth * ratio).toFixed(2)),
        diameter: Number((prev.diameter * ratio).toFixed(2)),
      }));
      setUnit(nextUnit);
    },
    [unit, setDims, setUnit],
  );

  const handlePaintPart = useCallback(
    (target: PaintTarget, index: number) => {
      const mapKey =
        target === 'face' ? 'faces' : target === 'edge' ? 'edges' : 'vertices';
      setAllColors((prev) => {
        const solidState = prev[solidType];
        const currentMap = solidState[mapKey];
        const nextMap = { ...currentMap };
        if (currentMap[index] === paintColor) {
          delete nextMap[index];
        } else {
          nextMap[index] = paintColor;
        }
        return {
          ...prev,
          [solidType]: { ...solidState, [mapKey]: nextMap },
        };
      });
    },
    [solidType, paintColor, setAllColors],
  );

  const handlePaintAll = useCallback(() => {
    setOrientMode(false);
    const mapKey =
      paintTarget === 'face' ? 'faces' : paintTarget === 'edge' ? 'edges' : 'vertices';
    const count = getSolidPartCounts(solidType)[mapKey];
    if (count <= 0) return;

    setAllColors((prev) => {
      const solidState = prev[solidType];
      const nextMap: Partial<Record<number, string>> = {};
      for (let i = 0; i < count; i++) {
        nextMap[i] = paintColor;
      }
      return {
        ...prev,
        [solidType]: { ...solidState, [mapKey]: nextMap },
      };
    });
  }, [solidType, paintTarget, paintColor, setAllColors]);

  const handleClearColors = useCallback(() => {
    setAllColors((prev) => ({ ...prev, [solidType]: createEmptySolidColorState() }));
  }, [solidType, setAllColors]);

  const handleImportSolidData = useCallback(
    (data: ParsedSolidData) => {
      setSolidType(data.solidType);
      setUnit(data.unit);
      setDims(data.dimensions);
      setAllColors((prev) => ({
        ...prev,
        [data.solidType]: data.colors,
      }));
      const spec = SOLID_SPECS.find((s) => s.type === data.solidType);
      if (spec && !spec.hasVertices) {
        setPaintTarget((prev) => (prev === 'vertex' ? 'edge' : prev));
      }
      setOrientMode(false);
      setShowingBack(false);
    },
    [setSolidType, setUnit, setDims, setAllColors],
  );

  const handleToggleBack = useCallback(() => {
    if (showingBack) {
      viewportRef.current?.resetView();
      setShowingBack(false);
    } else {
      viewportRef.current?.viewBackBottom();
      setShowingBack(true);
    }
  }, [showingBack]);

  const handleResetView = useCallback(() => {
    setShowingBack(false);
    viewportRef.current?.resetView();
  }, []);

  const handleExitClick = useCallback(async () => {
    if (isSignedIn) {
      setExitingSave(true);
      try {
        await flushCloudSave();
      } finally {
        setExitingSave(false);
      }
      onExitToHome();
      return;
    }

    setExitPromptOpen(true);
  }, [isSignedIn, flushCloudSave, onExitToHome]);

  const activeColors = allColors[solidType];
  const hasAnyPainted =
    Object.keys(activeColors.faces).length > 0 ||
    Object.keys(activeColors.edges).length > 0 ||
    Object.keys(activeColors.vertices).length > 0;

  const metrics = useMemo(
    () => computeSolidMetrics(solidType, dims),
    [solidType, dims],
  );

  const legend = useMemo(() => {
    const raw = getDimensionLegend(solidType, dims, unit);
    return raw.map((item) => {
      const label =
        item.id === 'width'
          ? solidType === 'prism'
            ? t.dimLabels.base
            : t.dimLabels.width
          : item.id === 'height'
            ? t.dimLabels.height
            : item.id === 'depth'
              ? t.dimLabels.depth
              : t.dimLabels.diameter;
      return { ...item, label };
    });
  }, [solidType, dims, unit, t]);

  const legendTextColors = dark ? LEGEND_TEXT_DARK : LEGEND_TEXT_LIGHT;

  return (
    <main
      className={`relative w-full h-full overflow-hidden transition-colors duration-200 ${
        dark ? 'bg-[#182230] text-slate-100' : 'bg-[#e1e7ef] text-[#243447]'
      }`}
    >
      <SolidViewport
        ref={viewportRef}
        solidType={solidType}
        dims={dims}
        unit={unit}
        colors={activeColors}
        viewMode={viewMode}
        paintTarget={paintTarget}
        orientMode={orientMode}
        darkMode={dark}
        showDimensionLines={settings.showDimensionLines}
        showFloor={settings.showFloor}
        showShadow={settings.showShadow}
        edgeThickness={settings.edgeThickness}
        vertexSize={settings.vertexSize}
        webglErrorText={t.webglError}
        webglLostText={t.webglLost}
        onPaintPart={handlePaintPart}
      />

      {/* Minimal top bar */}
      <header className="pointer-events-none fixed top-4 left-4 right-4 z-20 flex items-start justify-between gap-3">
        {/* Left: Title + Show/Hide Volume & Area + Color Legend */}
        <div className="pointer-events-auto flex flex-col items-start gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1
              className={`text-xl sm:text-2xl font-extrabold tracking-tight leading-none whitespace-nowrap ${
                dark ? 'text-slate-100' : 'text-[#2b425c]'
              }`}
            >
              {t.title}
            </h1>

            {settings.allowMetrics && (
              <button
                type="button"
                onClick={() => setShowMetrics((prev) => !prev)}
                aria-expanded={showMetrics}
                className={`pop-press inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-extrabold rounded-2xl border-b-[3px] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                  showMetrics
                    ? 'bg-[#d97728] border-[#9e5316] text-white'
                    : dark
                      ? 'bg-[#c9a84c] border-[#8f7426] text-[#2b2005]'
                      : 'bg-[#f0d16a] border-[#bfa03a] text-[#5c450d]'
                }`}
              >
                {showMetrics ? (
                  <EyeOff className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                )}
                <span>{t.metricsButton}</span>
              </button>
            )}
          </div>

          {/* Colored line legend matching 3D lines */}
          {settings.showDimensionLines && (
            <div
              className={`inline-flex flex-wrap items-center gap-x-3.5 gap-y-1 px-3 py-1.5 rounded-2xl border shadow-xs ${
                dark
                  ? 'bg-[#1d2a3b]/95 border-slate-600/80'
                  : 'bg-[#f5f8fc]/95 border-slate-300/80'
              }`}
            >
              {legend.map((item) => (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold whitespace-nowrap"
                >
                  <span
                    className="inline-block w-4 h-1 rounded-full shrink-0"
                    style={{ backgroundColor: LEGEND_LINE_COLOR[item.axis] }}
                    aria-hidden="true"
                  />
                  <span className={legendTextColors[item.axis]}>{item.label}</span>
                </div>
              ))}
            </div>
          )}

          {/* Revealed only when button is clicked */}
          {showMetrics && (
            <div
              className={`rounded-2xl border-2 px-4 py-2.5 flex items-center gap-5 tabular-nums ${
                dark
                  ? 'bg-[#1f2c3d]/95 border-amber-400/60 shadow-[0_6px_18px_rgba(0,0,0,0.3)]'
                  : 'bg-white/95 border-amber-300 shadow-[0_6px_18px_rgba(245,158,11,0.18)]'
              }`}
              aria-live="polite"
            >
              <div>
                <div
                  className={`text-[11px] font-extrabold leading-tight ${
                    dark ? 'text-amber-300' : 'text-amber-700'
                  }`}
                >
                  {t.volume}
                </div>
                <div
                  className={`text-lg font-extrabold leading-tight ${
                    dark ? 'text-slate-100' : 'text-slate-900'
                  }`}
                >
                  {formatAreaOrVolume(metrics.volume)}
                  <span
                    className={`ml-1 text-xs font-bold ${
                      dark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {unit}³
                  </span>
                </div>
              </div>
              <div
                className={`w-px h-8 ${dark ? 'bg-slate-600' : 'bg-amber-200'}`}
                aria-hidden="true"
              />
              <div>
                <div
                  className={`text-[11px] font-extrabold leading-tight ${
                    dark ? 'text-emerald-300' : 'text-emerald-700'
                  }`}
                >
                  {t.surfaceArea}
                </div>
                <div
                  className={`text-lg font-extrabold leading-tight ${
                    dark ? 'text-slate-100' : 'text-slate-900'
                  }`}
                >
                  {formatAreaOrVolume(metrics.surfaceArea)}
                  <span
                    className={`ml-1 text-xs font-bold ${
                      dark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {unit}²
                  </span>
                </div>
              </div>
            </div>
          )}

          {orientMode && (
            <div
              className={`inline-flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-xs sm:text-sm font-extrabold shadow-sm whitespace-nowrap ${
                dark
                  ? 'bg-[#3d301e] border-amber-400/70 text-amber-200'
                  : 'bg-[#fdf3e3] border-[#e0a252] text-[#7d4910]'
              }`}
              role="status"
              aria-live="polite"
            >
              <ArrowDownToLine className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
              <span>{t.orientHint}</span>
            </div>
          )}

          {saveError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-800 shadow-sm"
            >
              {saveError}
            </div>
          )}
        </div>

        {/* Right: View mode + Orient + Flip + (Solid Data menu for guests only) + Settings */}
        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end shrink-0">
          <div
            className={`inline-flex items-center rounded-2xl border-b-[3px] p-0.5 gap-0.5 ${
              dark
                ? 'bg-[#1f2c3d] border-slate-700'
                : 'bg-[#f5f8fc] border-slate-300'
            }`}
            role="radiogroup"
            aria-label={t.viewModeAria}
          >
            {(['solid', 'frame', 'faces'] as ViewMode[]).map((modeId) => {
              const active = viewMode === modeId;
              return (
                <button
                  key={modeId}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleSelectViewMode(modeId)}
                  className={`px-2.5 py-1.5 text-xs font-extrabold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-500 ${
                    active
                      ? 'bg-[#2f9e66] text-white shadow-xs'
                      : dark
                        ? 'text-slate-300 hover:text-white hover:bg-slate-700/70'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  {t.viewModes[modeId]}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleToggleOrientMode}
            aria-pressed={orientMode}
            aria-label={t.orientButton}
            className={`pop-press inline-flex items-center gap-1 px-3 py-2 text-xs sm:text-sm font-extrabold rounded-2xl border-b-[3px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
              orientMode
                ? 'bg-[#df8b36] border-[#a8621c] text-white'
                : dark
                  ? 'bg-[#1f2c3d] border-amber-500/50 text-amber-300 hover:bg-[#2a384c]'
                  : 'bg-[#f5f8fc] border-amber-300/90 text-amber-800 hover:bg-amber-50'
            }`}
          >
            <ArrowDownToLine className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{t.orientButton}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleBack}
            aria-label={showingBack ? t.frontButton : t.backButton}
            className={`pop-press inline-flex items-center gap-1 px-3 py-2 text-xs sm:text-sm font-extrabold rounded-2xl border-b-[3px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
              showingBack
                ? 'bg-[#8256c4] border-[#5a3891] text-white'
                : dark
                  ? 'bg-[#1f2c3d] border-violet-400/50 text-violet-300 hover:bg-[#2a384c]'
                  : 'bg-[#f5f8fc] border-violet-300/80 text-violet-800 hover:bg-violet-50'
            }`}
          >
            <FlipVertical2 className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{showingBack ? t.frontButton : t.backButton}</span>
          </button>

          {!isSignedIn && (
            <SolidDataMenu
              solidType={solidType}
              dims={dims}
              unit={unit}
              colors={activeColors}
              darkMode={dark}
              t={t}
              onImportData={handleImportSolidData}
              onModalOpenChange={setDataModalOpen}
              openSaveSignal={saveRequestId}
            />
          )}

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={t.settingsButton}
            className={`pop-press inline-flex items-center gap-1 px-3.5 h-11 text-xs sm:text-sm font-extrabold rounded-2xl border-b-[3px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#2a3b52] border-slate-700 text-slate-100 hover:bg-[#344864]'
                : 'bg-[#f5f8fc] border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Settings className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{t.settingsButton}</span>
          </button>
        </div>
      </header>

      {/* Easy tap-to-rotate directional pad + zoom buttons */}
      <nav
        aria-label={t.rotatePadAria}
        className="pointer-events-none fixed right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col items-stretch gap-2.5"
      >
        <div className="grid grid-cols-3 gap-1.5">
          <div aria-hidden="true" />
          <button
            type="button"
            onClick={() => viewportRef.current?.rotateBy(0, -Math.PI / 8)}
            aria-label={t.rotateUp}
            title={t.rotateUp}
            className={`pointer-events-auto pop-press w-11 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#1f2c3d]/95 border-slate-600 text-sky-200 hover:bg-[#2a3b52]'
                : 'bg-[#f5f8fc]/95 border-slate-300 text-slate-700 hover:bg-white'
            }`}
          >
            <ArrowUp className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
          </button>
          <div aria-hidden="true" />

          <button
            type="button"
            onClick={() => viewportRef.current?.rotateBy(-Math.PI / 6, 0)}
            aria-label={t.rotateLeft}
            title={t.rotateLeft}
            className={`pointer-events-auto pop-press w-11 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#1f2c3d]/95 border-slate-600 text-sky-200 hover:bg-[#2a3b52]'
                : 'bg-[#f5f8fc]/95 border-slate-300 text-slate-700 hover:bg-white'
            }`}
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleResetView}
            aria-label={t.resetView}
            title={t.resetView}
            className={`pointer-events-auto pop-press w-11 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#2a3b52]/95 border-slate-600 text-slate-200 hover:bg-[#344864]'
                : 'bg-sky-50/95 border-sky-200 text-sky-700 hover:bg-sky-100'
            }`}
          >
            <RotateCcw className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => viewportRef.current?.rotateBy(Math.PI / 6, 0)}
            aria-label={t.rotateRight}
            title={t.rotateRight}
            className={`pointer-events-auto pop-press w-11 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#1f2c3d]/95 border-slate-600 text-sky-200 hover:bg-[#2a3b52]'
                : 'bg-[#f5f8fc]/95 border-slate-300 text-slate-700 hover:bg-white'
            }`}
          >
            <ArrowRight className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
          </button>

          <div aria-hidden="true" />
          <button
            type="button"
            onClick={() => viewportRef.current?.rotateBy(0, Math.PI / 8)}
            aria-label={t.rotateDown}
            title={t.rotateDown}
            className={`pointer-events-auto pop-press w-11 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#1f2c3d]/95 border-slate-600 text-sky-200 hover:bg-[#2a3b52]'
                : 'bg-[#f5f8fc]/95 border-slate-300 text-slate-700 hover:bg-white'
            }`}
          >
            <ArrowDown className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
          </button>
          <div aria-hidden="true" />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => viewportRef.current?.zoomOut()}
            aria-label={t.zoomOut}
            title={t.zoomOut}
            className={`pointer-events-auto pop-press flex-1 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#1f2c3d]/95 border-slate-600 text-slate-100 hover:bg-[#2a3b52]'
                : 'bg-[#f5f8fc]/95 border-slate-300 text-slate-700 hover:bg-white'
            }`}
          >
            <Minus className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => viewportRef.current?.zoomIn()}
            aria-label={t.zoomIn}
            title={t.zoomIn}
            className={`pointer-events-auto pop-press flex-1 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#1f2c3d]/95 border-slate-600 text-slate-100 hover:bg-[#2a3b52]'
                : 'bg-[#f5f8fc]/95 border-slate-300 text-slate-700 hover:bg-white'
            }`}
          >
            <Plus className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
          </button>
        </div>
      </nav>

      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
        solidType={solidType}
        onChangeSolidType={handleChangeSolidType}
        dims={dims}
        onChangeDim={handleChangeDim}
        unit={unit}
        onChangeUnit={handleChangeUnit}
        paintTarget={paintTarget}
        onChangePaintTarget={handleChangePaintTarget}
        paintColor={paintColor}
        onChangePaintColor={handleChangePaintColor}
        palette={customPalette}
        hasAnyPainted={hasAnyPainted}
        orientMode={orientMode}
        darkMode={dark}
        allowResize={settings.allowResize}
        allowCustomColor={settings.allowCustomColor}
        t={t}
        onPaintAll={handlePaintAll}
        onClearColors={handleClearColors}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        palette={customPalette}
        onChangePalette={setCustomPalette}
        onResetPalette={resetPalette}
        onClearAllSolids={clearAllSolids}
        onResetAllSettings={handleResetAllSettings}
        t={t}
      />

      {/* Bottom-right red Exit button (returns to Home) */}
      <button
        type="button"
        onClick={() => void handleExitClick()}
        aria-label={t.exit.button}
        className="pop-press fixed bottom-4 right-4 z-30 inline-flex items-center gap-1.5 px-4 h-11 rounded-2xl bg-[#ef4444] border-b-[3px] border-[#b91c1c] hover:bg-[#dc2626] text-white text-sm font-extrabold shadow-md whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
      >
        <LogOut className="w-4 h-4 stroke-[2.6]" aria-hidden="true" />
        <span>{t.exit.button}</span>
      </button>

      {/* Guest-only exit confirmation dialog */}
      {exitPromptOpen && !isSignedIn && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
          onClick={() => setExitPromptOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="exit-prompt-title"
            className={`w-full max-w-sm rounded-3xl border-2 p-5 shadow-2xl space-y-4 ${
              dark
                ? 'bg-[#1b2738] border-slate-600 text-slate-100'
                : 'bg-[#f8fafc] border-slate-200 text-slate-800'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`w-10 h-10 rounded-2xl inline-flex items-center justify-center shrink-0 ${
                  dark
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-rose-100 text-rose-600'
                }`}
              >
                <Download className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
              </span>
              <h2 id="exit-prompt-title" className="text-lg font-extrabold">
                {t.exit.title}
              </h2>
            </div>

            <p
              className={`text-sm font-bold leading-relaxed ${
                dark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {t.exit.body}
            </p>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setExitPromptOpen(false);
                  setSaveRequestId((n) => n + 1);
                }}
                className="pop-press w-full h-11 rounded-2xl border-b-[3px] bg-[#22a964] border-[#167d48] text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4 stroke-[2.6]" aria-hidden="true" />
                <span>{t.exit.save}</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setExitPromptOpen(false)}
                  className={`pop-press flex-1 h-11 rounded-2xl border-b-[3px] text-sm font-extrabold cursor-pointer ${
                    dark
                      ? 'bg-[#2a3b52] border-slate-700 text-slate-200 hover:bg-[#344864]'
                      : 'bg-slate-200 border-slate-300 text-slate-700 hover:bg-slate-300/80'
                  }`}
                >
                  {t.exit.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExitPromptOpen(false);
                    onExitToHome();
                  }}
                  className="pop-press flex-1 h-11 rounded-2xl border-b-[3px] bg-[#ef4444] border-[#b91c1c] text-white text-sm font-extrabold cursor-pointer"
                >
                  {t.exit.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <LoadingOverlay
        open={exitingSave}
        darkMode={dark}
        language={settings.language}
        jaScriptMode={settings.jaScriptMode}
      />
    </main>
  );
}
