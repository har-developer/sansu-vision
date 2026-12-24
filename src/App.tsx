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
import {
  AllSolidColors,
  AppSettings,
  DEFAULT_APP_SETTINGS,
  DimensionLegendItem,
  PAINT_COLORS,
  PaintColorOption,
  PaintTarget,
  SOLID_SPECS,
  SolidDimensions,
  SolidType,
  UNIT_CONFIG,
  UnitType,
  ViewMode,
  computeSolidMetrics,
  createEmptyAllSolidColors,
  createEmptySolidColorState,
  formatAreaOrVolume,
  getDimensionLegend,
  getSolidPartCounts,
} from './types/solid';
import { TRANSLATIONS } from './i18n/translations';
import { SolidViewport, SolidViewportHandle } from './components/SolidViewport';
import { ControlDock } from './components/ControlDock';
import { SettingsModal } from './components/SettingsModal';
import { SolidDataMenu } from './components/SolidDataMenu';
import { ParsedSolidData } from './utils/solidDataFile';

const LEGEND_LINE_COLOR: Record<DimensionLegendItem['axis'], string> = {
  x: '#ff4d6d',
  y: '#16b877',
  z: '#2d8cff',
  d: '#2d8cff',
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

function cloneDefaultPalette(): PaintColorOption[] {
  return PAINT_COLORS.map((c) => ({ ...c }));
}

export default function App() {
  const viewportRef = useRef<SolidViewportHandle | null>(null);

  const [solidType, setSolidType] = useState<SolidType>('box');
  const [unit, setUnit] = useState<UnitType>('cm');
  const [dims, setDims] = useState<SolidDimensions>(() => ({
    ...UNIT_CONFIG.cm.defaultDims,
  }));
  const [paintColor, setPaintColor] = useState<string>(PAINT_COLORS[4].hex);
  const [paintTarget, setPaintTarget] = useState<PaintTarget>('face');
  const [viewMode, setViewMode] = useState<ViewMode>('solid');
  const [allColors, setAllColors] = useState<AllSolidColors>(() =>
    createEmptyAllSolidColors(),
  );
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_APP_SETTINGS,
  }));
  const [customPalette, setCustomPalette] = useState<PaintColorOption[]>(() =>
    cloneDefaultPalette(),
  );
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [showingBack, setShowingBack] = useState<boolean>(false);
  const [showMetrics, setShowMetrics] = useState<boolean>(false);
  const [orientMode, setOrientMode] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [dataModalOpen, setDataModalOpen] = useState<boolean>(false);
  const [exitPromptOpen, setExitPromptOpen] = useState<boolean>(false);
  const [saveRequestId, setSaveRequestId] = useState<number>(0);

  const t = TRANSLATIONS[settings.language];
  const dark = settings.darkMode;

  useEffect(() => {
    document.documentElement.lang =
      settings.language === 'zh' ? 'zh-CN' : settings.language;
    document.body.style.backgroundColor = dark ? '#1b1440' : '#a9e0ff';
  }, [settings.language, dark]);

  // Auto-hide the controls panel when save/load or exit confirmation dialogs appear
  useEffect(() => {
    if (dataModalOpen || exitPromptOpen) {
      setDockCollapsed(true);
    }
  }, [dataModalOpen, exitPromptOpen]);

  // Warn before browser reload / tab close
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // Intercept browser Back button and show the "ほぞんしませんか？" dialog
  useEffect(() => {
    if (!window.history.state?.rittaiGuard) {
      window.history.pushState({ rittaiGuard: true }, '');
    }
    const onPopState = () => {
      window.history.pushState({ rittaiGuard: true }, '');
      setExitPromptOpen(true);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    if (patch.allowMetrics === false) {
      setShowMetrics(false);
    }
  }, []);

  const handleResetPalette = useCallback(() => {
    setCustomPalette(cloneDefaultPalette());
  }, []);

  const handleClearAllSolids = useCallback(() => {
    setAllColors(createEmptyAllSolidColors());
  }, []);

  const handleResetAllSettings = useCallback(() => {
    setSolidType('box');
    setUnit('cm');
    setDims({ ...UNIT_CONFIG.cm.defaultDims });
    setPaintColor(PAINT_COLORS[4].hex);
    setPaintTarget('face');
    setViewMode('solid');
    setAllColors(createEmptyAllSolidColors());
    setSettings({ ...DEFAULT_APP_SETTINGS });
    setCustomPalette(cloneDefaultPalette());
    setOrientMode(false);
    setShowingBack(false);
    setShowMetrics(false);
    setSettingsOpen(false);
    viewportRef.current?.resetView();
  }, []);

  const handleChangeSolidType = useCallback((nextType: SolidType) => {
    setSolidType(nextType);
    const spec = SOLID_SPECS.find((s) => s.type === nextType);
    if (spec && !spec.hasVertices) {
      setPaintTarget((prev) => (prev === 'vertex' ? 'edge' : prev));
    }
  }, []);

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
      setPaintTarget((t) => (t === 'face' ? 'edge' : t));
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

  const handleChangeDim = useCallback((key: keyof SolidDimensions, val: number) => {
    setDims((prev) => ({ ...prev, [key]: val }));
  }, []);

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
    [unit],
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
    [solidType, paintColor],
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
  }, [solidType, paintTarget, paintColor]);

  const handleClearColors = useCallback(() => {
    setAllColors((prev) => ({ ...prev, [solidType]: createEmptySolidColorState() }));
  }, [solidType]);

  const handleImportSolidData = useCallback((data: ParsedSolidData) => {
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
  }, []);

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
        dark ? 'bg-[#1b1440] text-slate-100' : 'bg-[#a9e0ff] text-[#172b4d]'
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
              className={`text-2xl sm:text-3xl font-extrabold tracking-tight leading-none whitespace-nowrap drop-shadow-[0_2px_0_rgba(255,255,255,0.65)] ${
                dark
                  ? 'text-[#fde047] drop-shadow-[0_2px_0_rgba(0,0,0,0.45)]'
                  : 'text-[#1d4ed8]'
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
                    ? 'bg-[#ff7b00] border-[#c2410c] text-white'
                    : dark
                      ? 'bg-[#facc15] border-[#a16207] text-[#3b2800]'
                      : 'bg-[#ffd43b] border-[#f08c00] text-[#5c3c00]'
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
              className={`inline-flex flex-wrap items-center gap-x-3.5 gap-y-1 px-3.5 py-1.5 rounded-2xl border-2 shadow-sm ${
                dark
                  ? 'bg-[#241c52]/95 border-[#818cf8]/80'
                  : 'bg-white/95 border-[#38bdf8]'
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
        </div>

        {/* Right: View mode + Orient + Flip + Zoom + Reset + Settings */}
        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end shrink-0">
          <div
            className={`inline-flex items-center rounded-2xl border-2 border-b-[3px] p-0.5 gap-0.5 ${
              dark
                ? 'bg-[#241c52] border-[#818cf8]/80'
                : 'bg-white border-[#38bdf8]'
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
                      ? 'bg-[#12b886] text-white shadow-xs'
                      : dark
                        ? 'text-indigo-200 hover:text-white hover:bg-[#332770]'
                        : 'text-[#0c6b58] hover:text-[#064e3b] hover:bg-emerald-50'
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
            className={`pop-press inline-flex items-center gap-1 px-3 py-2 text-xs sm:text-sm font-extrabold rounded-2xl border-2 border-b-[3px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
              orientMode
                ? 'bg-[#ff7b00] border-[#c2410c] text-white'
                : dark
                  ? 'bg-[#241c52] border-[#fbbf24] text-[#fde047] hover:bg-[#332770]'
                  : 'bg-[#fff3bf] border-[#ff922b] text-[#b45309] hover:bg-[#ffe066]'
            }`}
          >
            <ArrowDownToLine className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{t.orientButton}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleBack}
            aria-label={showingBack ? t.frontButton : t.backButton}
            className={`pop-press inline-flex items-center gap-1 px-3 py-2 text-xs sm:text-sm font-extrabold rounded-2xl border-2 border-b-[3px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
              showingBack
                ? 'bg-[#8b5cf6] border-[#6d28d9] text-white'
                : dark
                  ? 'bg-[#241c52] border-[#c084fc] text-[#e9d5ff] hover:bg-[#332770]'
                  : 'bg-[#f3e8ff] border-[#a855f7] text-[#7e22ce] hover:bg-[#e9d5ff]'
            }`}
          >
            <FlipVertical2 className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{showingBack ? t.frontButton : t.backButton}</span>
          </button>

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

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={t.settingsButton}
            className={`pop-press inline-flex items-center gap-1 px-3.5 h-11 text-xs sm:text-sm font-extrabold rounded-2xl border-2 border-b-[3px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#312570] border-[#818cf8] text-indigo-100 hover:bg-[#3f308c]'
                : 'bg-white border-[#94a3b8] text-[#1e293b] hover:bg-slate-50'
            }`}
          >
            <Settings className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{t.settingsButton}</span>
          </button>
        </div>
      </header>

      {/* Easy tap-to-rotate directional pad + zoom buttons for mouse/touch beginners */}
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
            className={`pointer-events-auto pop-press w-11 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#241c52]/95 border-[#818cf8] text-cyan-200 hover:bg-[#332770]'
                : 'bg-white/95 border-[#38bdf8] text-[#0284c7] hover:bg-sky-50'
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
            className={`pointer-events-auto pop-press w-11 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#241c52]/95 border-[#818cf8] text-cyan-200 hover:bg-[#332770]'
                : 'bg-white/95 border-[#38bdf8] text-[#0284c7] hover:bg-sky-50'
            }`}
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleResetView}
            aria-label={t.resetView}
            title={t.resetView}
            className={`pointer-events-auto pop-press w-11 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
              dark
                ? 'bg-[#facc15] border-[#a16207] text-[#3b2800] hover:bg-[#fde047]'
                : 'bg-[#ffd43b] border-[#f08c00] text-[#5c3c00] hover:bg-[#fcc419]'
            }`}
          >
            <RotateCcw className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => viewportRef.current?.rotateBy(Math.PI / 6, 0)}
            aria-label={t.rotateRight}
            title={t.rotateRight}
            className={`pointer-events-auto pop-press w-11 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#241c52]/95 border-[#818cf8] text-cyan-200 hover:bg-[#332770]'
                : 'bg-white/95 border-[#38bdf8] text-[#0284c7] hover:bg-sky-50'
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
            className={`pointer-events-auto pop-press w-11 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              dark
                ? 'bg-[#241c52]/95 border-[#818cf8] text-cyan-200 hover:bg-[#332770]'
                : 'bg-white/95 border-[#38bdf8] text-[#0284c7] hover:bg-sky-50'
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
            className={`pointer-events-auto pop-press flex-1 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 ${
              dark
                ? 'bg-[#241c52]/95 border-[#34d399] text-emerald-200 hover:bg-[#332770]'
                : 'bg-white/95 border-[#20c997] text-[#099268] hover:bg-emerald-50'
            }`}
          >
            <Minus className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => viewportRef.current?.zoomIn()}
            aria-label={t.zoomIn}
            title={t.zoomIn}
            className={`pointer-events-auto pop-press flex-1 h-11 inline-flex items-center justify-center rounded-2xl border-2 border-b-[3px] shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 ${
              dark
                ? 'bg-[#241c52]/95 border-[#34d399] text-emerald-200 hover:bg-[#332770]'
                : 'bg-white/95 border-[#20c997] text-[#099268] hover:bg-emerald-50'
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
        onResetPalette={handleResetPalette}
        onClearAllSolids={handleClearAllSolids}
        onResetAllSettings={handleResetAllSettings}
        t={t}
      />

      {/* Bottom-right red Exit button */}
      <button
        type="button"
        onClick={() => setExitPromptOpen(true)}
        aria-label={t.exit.button}
        className="pop-press fixed bottom-4 right-4 z-30 inline-flex items-center gap-1.5 px-4 h-11 rounded-2xl bg-[#ef4444] border-b-[3px] border-[#b91c1c] hover:bg-[#dc2626] text-white text-sm font-extrabold shadow-md whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
      >
        <LogOut className="w-4 h-4 stroke-[2.6]" aria-hidden="true" />
        <span>{t.exit.button}</span>
      </button>

      {/* Exit / Back confirmation dialog */}
      {exitPromptOpen && (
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
                  onClick={() => setExitPromptOpen(false)}
                  className="pop-press flex-1 h-11 rounded-2xl border-b-[3px] bg-[#ef4444] border-[#b91c1c] text-white text-sm font-extrabold cursor-pointer"
                >
                  {t.exit.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
