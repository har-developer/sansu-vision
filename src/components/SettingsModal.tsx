import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Globe,
  Lock,
  Moon,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppSettings,
  EdgeThickness,
  Language,
  PaintColorOption,
  VertexSize,
  deriveBorderHex,
} from '../types/solid';
import { AppStrings, LANGUAGE_OPTIONS } from '../i18n/translations';
import { ColorPickerPopover } from './ColorPickerPopover';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  palette: PaintColorOption[];
  onChangePalette: (next: PaintColorOption[]) => void;
  onResetPalette: () => void;
  onClearAllSolids: () => void;
  onResetAllSettings: () => void;
  t: AppStrings;
}

interface ToggleRowProps {
  label: string;
  checked: boolean;
  onToggle: () => void;
  onLabel: string;
  offLabel: string;
  darkMode: boolean;
  icon?: React.ReactNode;
}

function ToggleRow({
  label,
  checked,
  onToggle,
  onLabel,
  offLabel,
  darkMode,
  icon,
}: ToggleRowProps) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 border ${
        darkMode
          ? 'bg-[#253447] border-slate-600/80'
          : 'bg-white border-slate-200'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {icon && <span className="shrink-0">{icon}</span>}
        <span
          className={`text-sm font-extrabold truncate ${
            darkMode ? 'text-slate-100' : 'text-slate-800'
          }`}
        >
          {label}
        </span>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`pop-press inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 border-b-2 transition-colors ${
          checked
            ? 'bg-[#2f9e66] border-[#1f754a] text-white'
            : darkMode
              ? 'bg-slate-600 border-slate-700 text-slate-200 hover:bg-slate-500'
              : 'bg-slate-200 border-slate-300 text-slate-600 hover:bg-slate-300'
        }`}
      >
        <span>{checked ? onLabel : offLabel}</span>
      </button>
    </div>
  );
}

export function SettingsModal({
  open,
  onClose,
  settings,
  onUpdateSettings,
  palette,
  onChangePalette,
  onResetPalette,
  onClearAllSolids,
  onResetAllSettings,
  t,
}: SettingsModalProps) {
  const [view, setView] = useState<'easy' | 'advanced'>('easy');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const dark = settings.darkMode;
  const s = t.settings;

  useEffect(() => {
    if (open) {
      setView('easy');
      setEditingIndex(null);
      setConfirmResetAll(false);
      setFeedback(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && editingIndex === null) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, editingIndex, onClose]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 2200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  if (!open) return null;

  const swapPalette = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= palette.length) return;
    const next = [...palette];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    onChangePalette(next);
    if (editingIndex === idx) setEditingIndex(target);
    else if (editingIndex === target) setEditingIndex(idx);
  };

  const updatePaletteHex = (idx: number, hex: string) => {
    const next = palette.map((item, i) =>
      i === idx
        ? { ...item, hex: hex.toLowerCase(), borderHex: deriveBorderHex(hex) }
        : item,
    );
    onChangePalette(next);
  };

  const handleClose = () => {
    setEditingIndex(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget && editingIndex === null) {
          handleClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label={view === 'easy' ? s.title : s.advancedTitle}
    >
      <div
        className={`relative w-full max-w-[540px] max-h-[88vh] flex flex-col rounded-3xl border-2 shadow-[0_18px_48px_rgba(0,0,0,0.28)] overflow-hidden ${
          dark
            ? 'bg-[#1b2738] border-slate-600 text-slate-100'
            : 'bg-[#f4f7fb] border-slate-300 text-slate-800'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-3 px-5 py-3.5 border-b ${
            dark ? 'border-slate-700 bg-[#1f2e42]' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {view === 'advanced' && (
              <button
                type="button"
                onClick={() => {
                  setEditingIndex(null);
                  setConfirmResetAll(false);
                  setView('easy');
                }}
                aria-label={s.backToEasy}
                className={`pop-press inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold cursor-pointer ${
                  dark
                    ? 'bg-slate-700 text-slate-100 hover:bg-slate-600'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                <span>{s.backToEasy}</span>
              </button>
            )}
            <h2 className="text-base sm:text-lg font-extrabold truncate">
              {view === 'easy' ? s.title : s.advancedTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={s.close}
            className={`pop-press inline-flex items-center justify-center w-9 h-9 rounded-2xl cursor-pointer ${
              dark
                ? 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          {view === 'easy' ? (
            <>
              <div className="flex flex-col gap-2.5">
                <div
                  className={`text-xs font-extrabold tracking-wide ${
                    dark ? 'text-sky-300' : 'text-sky-700'
                  }`}
                >
                  {s.easyTitle}
                </div>

                {/* Dark mode */}
                <ToggleRow
                  label={s.darkMode}
                  checked={settings.darkMode}
                  onToggle={() =>
                    onUpdateSettings({ darkMode: !settings.darkMode })
                  }
                  onLabel={s.on}
                  offLabel={s.off}
                  darkMode={dark}
                  icon={
                    settings.darkMode ? (
                      <Moon
                        className="w-4 h-4 text-amber-300 stroke-[2.5]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Sun
                        className="w-4 h-4 text-amber-500 stroke-[2.5]"
                        aria-hidden="true"
                      />
                    )
                  }
                />

                {/* Language selector */}
                <div
                  className={`flex items-center justify-between gap-3 flex-wrap rounded-2xl px-3.5 py-2.5 border ${
                    dark
                      ? 'bg-[#253447] border-slate-600/80'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Globe
                      className={`w-4 h-4 stroke-[2.5] ${
                        dark ? 'text-sky-300' : 'text-sky-600'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-extrabold">{s.language}</span>
                  </div>

                  <div
                    className={`inline-flex items-center rounded-xl p-0.5 gap-0.5 ${
                      dark ? 'bg-[#192433]' : 'bg-slate-100'
                    }`}
                    role="radiogroup"
                    aria-label={s.language}
                  >
                    {LANGUAGE_OPTIONS.map((opt) => {
                      const active = settings.language === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() =>
                            onUpdateSettings({ language: opt.id as Language })
                          }
                          className={`px-2.5 py-1 text-xs font-extrabold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#3b6fd4] text-white shadow-xs'
                              : dark
                                ? 'text-slate-300 hover:bg-slate-700'
                                : 'text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Simple display toggles */}
                <ToggleRow
                  label={s.showDimensions}
                  checked={settings.showDimensionLines}
                  onToggle={() =>
                    onUpdateSettings({
                      showDimensionLines: !settings.showDimensionLines,
                    })
                  }
                  onLabel={s.on}
                  offLabel={s.off}
                  darkMode={dark}
                />

                <ToggleRow
                  label={s.showFloor}
                  checked={settings.showFloor}
                  onToggle={() =>
                    onUpdateSettings({ showFloor: !settings.showFloor })
                  }
                  onLabel={s.on}
                  offLabel={s.off}
                  darkMode={dark}
                />

                <ToggleRow
                  label={s.showShadow}
                  checked={settings.showShadow}
                  onToggle={() =>
                    onUpdateSettings({ showShadow: !settings.showShadow })
                  }
                  onLabel={s.on}
                  offLabel={s.off}
                  darkMode={dark}
                />
              </div>

              {/* Advanced settings entry with parent/teacher notice */}
              <div
                className={`mt-1 rounded-2xl border-2 p-3.5 flex flex-col gap-2.5 ${
                  dark
                    ? 'bg-[#2a2538] border-amber-500/40'
                    : 'bg-[#fef6e7] border-amber-300/90'
                }`}
              >
                <div className="flex items-start gap-2">
                  <ShieldAlert
                    className={`w-4 h-4 mt-0.5 shrink-0 stroke-[2.5] ${
                      dark ? 'text-amber-300' : 'text-amber-600'
                    }`}
                    aria-hidden="true"
                  />
                  <p
                    className={`text-xs font-extrabold leading-relaxed ${
                      dark ? 'text-amber-200' : 'text-amber-900'
                    }`}
                  >
                    {s.advancedNotice}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setView('advanced')}
                  className={`pop-press w-full flex items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold border-b-[3px] cursor-pointer ${
                    dark
                      ? 'bg-[#d98a2b] border-[#9e6118] text-white'
                      : 'bg-[#f0b454] border-[#c48829] text-[#4c2e05]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <SlidersHorizontal
                      className="w-4 h-4 stroke-[2.5]"
                      aria-hidden="true"
                    />
                    <span>{s.advancedEntry}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Advanced Section 1: Default palette editor & reorder */}
              <section className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3
                      className={`text-sm font-extrabold ${
                        dark ? 'text-sky-300' : 'text-sky-800'
                      }`}
                    >
                      {s.paletteTitle}
                    </h3>
                    <p
                      className={`text-xs font-medium mt-0.5 ${
                        dark ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {s.paletteHint}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingIndex(null);
                      onResetPalette();
                      setFeedback(s.paletteResetDone);
                    }}
                    className={`pop-press inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold border-b-2 cursor-pointer whitespace-nowrap ${
                      dark
                        ? 'bg-slate-700 border-slate-800 text-slate-100 hover:bg-slate-600'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                    <span>{s.resetPalette}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {palette.map((color, idx) => {
                    const isEditing = editingIndex === idx;
                    return (
                      <div
                        key={color.id}
                        className={`rounded-2xl p-2 border flex flex-col items-center gap-2 ${
                          isEditing
                            ? dark
                              ? 'bg-[#2c3f59] border-sky-400'
                              : 'bg-sky-50 border-sky-400'
                            : dark
                              ? 'bg-[#253447] border-slate-600/80'
                              : 'bg-white border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          data-custom-color-trigger="true"
                          onClick={() =>
                            setEditingIndex((prev) => (prev === idx ? null : idx))
                          }
                          aria-label={s.editColorLabel(idx)}
                          className="pop-press w-10 h-10 rounded-full border-2 cursor-pointer shadow-xs"
                          style={{
                            backgroundColor: color.hex,
                            borderColor: color.borderHex,
                          }}
                        />

                        <span
                          className={`text-[11px] font-bold tabular-nums ${
                            dark ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {s.editColorLabel(idx)}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => swapPalette(idx, -1)}
                            aria-label={s.moveLeft}
                            className={`pop-press w-7 h-7 rounded-lg inline-flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:pointer-events-none ${
                              dark
                                ? 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === palette.length - 1}
                            onClick={() => swapPalette(idx, 1)}
                            aria-label={s.moveRight}
                            className={`pop-press w-7 h-7 rounded-lg inline-flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:pointer-events-none ${
                              dark
                                ? 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {editingIndex !== null && palette[editingIndex] && (
                <div className="flex justify-center py-1">
                  <ColorPickerPopover
                    key={editingIndex}
                    initialHex={palette[editingIndex].hex}
                    onCommitColor={(hex) => updatePaletteHex(editingIndex, hex)}
                    onClose={() => setEditingIndex(null)}
                    darkMode={dark}
                    confirmLabel={t.customColorConfirm}
                    dialogAria={s.editColorLabel(editingIndex)}
                    className="!mb-0"
                  />
                </div>
              )}

              {/* Advanced Section 2: Classroom / Parent feature locks */}
              <section className="flex flex-col gap-2 pt-2 border-t border-slate-500/20">
                <h3
                  className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                    dark ? 'text-amber-300' : 'text-amber-800'
                  }`}
                >
                  <Lock className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  <span>{s.restrictionsTitle}</span>
                </h3>

                <ToggleRow
                  label={s.allowMetrics}
                  checked={settings.allowMetrics}
                  onToggle={() =>
                    onUpdateSettings({ allowMetrics: !settings.allowMetrics })
                  }
                  onLabel={s.on}
                  offLabel={s.off}
                  darkMode={dark}
                />

                <ToggleRow
                  label={s.allowResize}
                  checked={settings.allowResize}
                  onToggle={() =>
                    onUpdateSettings({ allowResize: !settings.allowResize })
                  }
                  onLabel={s.on}
                  offLabel={s.off}
                  darkMode={dark}
                />

                <ToggleRow
                  label={s.allowCustomColor}
                  checked={settings.allowCustomColor}
                  onToggle={() =>
                    onUpdateSettings({
                      allowCustomColor: !settings.allowCustomColor,
                    })
                  }
                  onLabel={s.on}
                  offLabel={s.off}
                  darkMode={dark}
                />
              </section>

              {/* Advanced Section 3: Visibility tuning (projector / tablet sizing) */}
              <section className="flex flex-col gap-2 pt-2 border-t border-slate-500/20">
                <h3
                  className={`text-sm font-extrabold ${
                    dark ? 'text-sky-300' : 'text-sky-800'
                  }`}
                >
                  {s.visibilityTitle}
                </h3>

                <div
                  className={`flex items-center justify-between gap-3 flex-wrap rounded-2xl px-3.5 py-2.5 border ${
                    dark
                      ? 'bg-[#253447] border-slate-600/80'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <span className="text-sm font-extrabold">
                    {s.edgeThicknessLabel}
                  </span>
                  <div
                    className={`inline-flex items-center rounded-xl p-0.5 gap-0.5 ${
                      dark ? 'bg-[#192433]' : 'bg-slate-100'
                    }`}
                    role="radiogroup"
                    aria-label={s.edgeThicknessLabel}
                  >
                    {(['thin', 'normal', 'thick'] as EdgeThickness[]).map(
                      (opt) => (
                        <button
                          key={opt}
                          type="button"
                          role="radio"
                          aria-checked={settings.edgeThickness === opt}
                          onClick={() =>
                            onUpdateSettings({ edgeThickness: opt })
                          }
                          className={`px-2.5 py-1 text-xs font-extrabold rounded-lg cursor-pointer whitespace-nowrap ${
                            settings.edgeThickness === opt
                              ? 'bg-[#3b6fd4] text-white'
                              : dark
                                ? 'text-slate-300 hover:bg-slate-700'
                                : 'text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {s.edgeThicknessOptions[opt]}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <div
                  className={`flex items-center justify-between gap-3 flex-wrap rounded-2xl px-3.5 py-2.5 border ${
                    dark
                      ? 'bg-[#253447] border-slate-600/80'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <span className="text-sm font-extrabold">
                    {s.vertexSizeLabel}
                  </span>
                  <div
                    className={`inline-flex items-center rounded-xl p-0.5 gap-0.5 ${
                      dark ? 'bg-[#192433]' : 'bg-slate-100'
                    }`}
                    role="radiogroup"
                    aria-label={s.vertexSizeLabel}
                  >
                    {(['small', 'normal', 'large'] as VertexSize[]).map(
                      (opt) => (
                        <button
                          key={opt}
                          type="button"
                          role="radio"
                          aria-checked={settings.vertexSize === opt}
                          onClick={() => onUpdateSettings({ vertexSize: opt })}
                          className={`px-2.5 py-1 text-xs font-extrabold rounded-lg cursor-pointer whitespace-nowrap ${
                            settings.vertexSize === opt
                              ? 'bg-[#3b6fd4] text-white'
                              : dark
                                ? 'text-slate-300 hover:bg-slate-700'
                                : 'text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {s.vertexSizeOptions[opt]}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              </section>

              {/* Advanced Section 4: Data reset */}
              <section className="flex flex-col gap-2 pt-2 border-t border-slate-500/20">
                <h3
                  className={`text-sm font-extrabold ${
                    dark ? 'text-rose-300' : 'text-rose-700'
                  }`}
                >
                  {s.dataTitle}
                </h3>

                <button
                  type="button"
                  onClick={() => {
                    onClearAllSolids();
                    setFeedback(s.allSolidsCleared);
                  }}
                  className={`pop-press w-full inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-extrabold border-b-2 cursor-pointer ${
                    dark
                      ? 'bg-rose-900/60 border-rose-950 text-rose-100 hover:bg-rose-800/70'
                      : 'bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                  <span>{s.clearAllSolids}</span>
                </button>

                {confirmResetAll ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmResetAll(false);
                        setEditingIndex(null);
                        onResetAllSettings();
                      }}
                      className="pop-press flex-1 rounded-2xl px-3 py-2.5 text-xs font-extrabold bg-[#c84b58] border-b-2 border-[#8e2d37] text-white cursor-pointer"
                    >
                      {s.confirmResetAll}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetAll(false)}
                      className={`pop-press rounded-2xl px-4 py-2.5 text-xs font-extrabold border-b-2 cursor-pointer ${
                        dark
                          ? 'bg-slate-700 border-slate-800 text-slate-100'
                          : 'bg-slate-200 border-slate-300 text-slate-700'
                      }`}
                    >
                      {s.cancel}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(true)}
                    className={`pop-press w-full inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-extrabold border-b-2 cursor-pointer ${
                      dark
                        ? 'bg-[#35232b] border-rose-900/70 text-rose-200 hover:bg-[#442934]'
                        : 'bg-white border-rose-200 text-rose-700 hover:bg-rose-50'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                    <span>{s.resetAllSettings}</span>
                  </button>
                )}

                {feedback && (
                  <p
                    role="status"
                    aria-live="polite"
                    className={`text-center text-xs font-extrabold pt-1 ${
                      dark ? 'text-emerald-300' : 'text-emerald-700'
                    }`}
                  >
                    {feedback}
                  </p>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
