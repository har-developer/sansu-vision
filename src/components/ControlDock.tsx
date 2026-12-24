import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  DEFAULT_FACE_HEX,
  PAINT_TARGETS,
  PaintColorOption,
  PaintTarget,
  SOLID_SPECS,
  SolidDimensions,
  SolidType,
  UNIT_CONFIG,
  UnitType,
  clampDimension,
} from '../types/solid';
import { AppStrings } from '../i18n/translations';
import { ColorPickerPopover } from './ColorPickerPopover';

interface NumberStepperProps {
  id: string;
  label: string;
  chipClass: string;
  value: number;
  unit: UnitType;
  darkMode: boolean;
  decreaseLabel: string;
  increaseLabel: string;
  onChange: (next: number) => void;
}

function NumberStepper({
  id,
  label,
  chipClass,
  value,
  unit,
  darkMode,
  decreaseLabel,
  increaseLabel,
  onChange,
}: NumberStepperProps) {
  const cfg = UNIT_CONFIG[unit];
  const [draft, setDraft] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(Number(value.toFixed(2))));
    }
  }, [value, focused]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDraft(raw);
    const parsed = parseFloat(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      onChange(clampDimension(parsed, unit));
    }
  };

  const handleBlur = () => {
    setFocused(false);
    const parsed = parseFloat(draft);
    const clamped =
      Number.isFinite(parsed) && parsed > 0 ? clampDimension(parsed, unit) : value;
    onChange(clamped);
    setDraft(String(Number(clamped.toFixed(2))));
  };

  const nudge = (delta: number) => {
    const next = clampDimension(Number((value + delta).toFixed(2)), unit);
    onChange(next);
  };

  return (
    <div
      className={`inline-flex items-center gap-1 p-1 rounded-2xl border-2 shadow-sm ${
        darkMode ? 'bg-[#253447]' : 'bg-white'
      } ${chipClass}`}
    >
      <label
        htmlFor={id}
        className="pl-2 pr-1 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
      >
        {label}
      </label>

      <button
        type="button"
        onClick={() => nudge(-cfg.step)}
        aria-label={decreaseLabel}
        className={`pop-press w-7 h-7 rounded-xl inline-flex items-center justify-center shrink-0 cursor-pointer ${
          darkMode
            ? 'bg-slate-700 hover:bg-slate-600 text-slate-100'
            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
        }`}
      >
        <Minus className="w-3.5 h-3.5 stroke-[2.75]" aria-hidden="true" />
      </button>

      <div className="inline-flex items-baseline gap-0.5 px-1">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={cfg.step}
          min={cfg.min}
          value={draft}
          onFocus={() => setFocused(true)}
          onBlur={handleBlur}
          onChange={handleTextChange}
          className={`studio-number w-11 text-center text-sm font-bold tabular-nums bg-transparent outline-none ${
            darkMode ? 'text-slate-100' : 'text-slate-900'
          }`}
        />
        <span
          className={`text-[11px] font-bold select-none shrink-0 ${
            darkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {unit}
        </span>
      </div>

      <button
        type="button"
        onClick={() => nudge(cfg.step)}
        aria-label={increaseLabel}
        className={`pop-press w-7 h-7 rounded-xl inline-flex items-center justify-center shrink-0 cursor-pointer ${
          darkMode
            ? 'bg-slate-700 hover:bg-slate-600 text-slate-100'
            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
        }`}
      >
        <Plus className="w-3.5 h-3.5 stroke-[2.75]" aria-hidden="true" />
      </button>
    </div>
  );
}

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  solidType: SolidType;
  onChangeSolidType: (type: SolidType) => void;
  dims: SolidDimensions;
  onChangeDim: (key: keyof SolidDimensions, val: number) => void;
  unit: UnitType;
  onChangeUnit: (unit: UnitType) => void;
  paintTarget: PaintTarget;
  onChangePaintTarget: (target: PaintTarget) => void;
  paintColor: string;
  onChangePaintColor: (hex: string) => void;
  palette: PaintColorOption[];
  hasAnyPainted: boolean;
  orientMode: boolean;
  darkMode: boolean;
  allowResize: boolean;
  allowCustomColor: boolean;
  t: AppStrings;
  onPaintAll: () => void;
  onClearColors: () => void;
}

export function ControlDock({
  collapsed,
  onToggleCollapse,
  solidType,
  onChangeSolidType,
  dims,
  onChangeDim,
  unit,
  onChangeUnit,
  paintTarget,
  onChangePaintTarget,
  paintColor,
  onChangePaintColor,
  palette,
  hasAnyPainted,
  orientMode,
  darkMode,
  allowResize,
  allowCustomColor,
  t,
  onPaintAll,
  onClearColors,
}: ControlDockProps) {
  const activeSpec = SOLID_SPECS.find((s) => s.type === solidType) ?? SOLID_SPECS[0];
  const [pickerOpen, setPickerOpen] = useState(false);

  const isCustomActive = !palette.some(
    (c) => c.hex.toLowerCase() === paintColor.toLowerCase(),
  );

  useEffect(() => {
    if (collapsed || !allowCustomColor) setPickerOpen(false);
  }, [collapsed, allowCustomColor]);

  const widthLabel = solidType === 'prism' ? t.dimLabels.base : t.dimLabels.width;

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[min(780px,92vw)] w-full pointer-events-none"
      role="region"
      aria-label={t.controlsRegion}
    >
      {pickerOpen && !collapsed && (
        <ColorPickerPopover
          initialHex={paintColor}
          onCommitColor={onChangePaintColor}
          onClose={() => setPickerOpen(false)}
          darkMode={darkMode}
          confirmLabel={t.customColorConfirm}
          dialogAria={t.customColorTitle}
        />
      )}

      <button
        type="button"
        onClick={onToggleCollapse}
        className={`pop-press pointer-events-auto mb-1.5 inline-flex items-center gap-1 px-4 py-1.5 rounded-full border-2 border-b-[3px] shadow-sm text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
          darkMode
            ? 'bg-[#312570] border-[#818cf8] text-cyan-200 hover:bg-[#3c2d85]'
            : 'bg-[#0ea5e9] border-[#0369a1] text-white hover:bg-[#0284c7]'
        }`}
        aria-expanded={!collapsed}
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
            <span>{t.showControls}</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
            <span>{t.hideControls}</span>
          </>
        )}
      </button>

      <div
        className={`pointer-events-auto w-full rounded-3xl border-2 overflow-hidden transition-[transform,opacity] duration-200 ease-out origin-bottom ${
          darkMode
            ? 'bg-[#241c52]/95 border-[#818cf8]/80 shadow-[0_10px_28px_rgba(0,0,0,0.38)]'
            : 'bg-white/95 border-[#38bdf8] shadow-[0_10px_28px_rgba(2,132,199,0.20)]'
        } ${
          collapsed
            ? 'opacity-0 translate-y-4 pointer-events-none h-0 border-0 shadow-none'
            : 'opacity-100 translate-y-0'
        }`}
      >
        <div className="px-4 py-3.5 flex flex-col gap-3">
          {/* Row 1: Shape buttons + Unit */}
          <div className="flex items-center justify-between gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {SOLID_SPECS.map((spec) => {
                const selected = solidType === spec.type;
                return (
                  <button
                    key={spec.type}
                    type="button"
                    onClick={() => onChangeSolidType(spec.type)}
                    className={`pop-press inline-flex items-center px-3.5 py-2 text-xs sm:text-sm font-extrabold rounded-2xl border-b-[3px] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                      selected
                        ? 'bg-[#2563eb] border-[#1e40af] text-white'
                        : darkMode
                          ? 'bg-[#332770] border-[#1d1545] text-indigo-100 hover:bg-[#41328a]'
                          : 'bg-[#e0f2fe] border-[#7dd3fc] text-[#0369a1] hover:bg-[#bae6fd]'
                    }`}
                  >
                    <span>{t.solidNames[spec.type]}</span>
                  </button>
                );
              })}
            </div>

            <div
              className={`inline-flex items-center rounded-2xl border-2 p-0.5 shrink-0 ${
                darkMode
                  ? 'bg-[#1b1440] border-[#6366f1]/70'
                  : 'bg-[#fff3bf] border-[#ffd43b]'
              }`}
            >
              {(['mm', 'cm', 'm'] as UnitType[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onChangeUnit(u)}
                  className={`px-2.5 py-1 text-xs font-extrabold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    unit === u
                      ? darkMode
                        ? 'bg-[#facc15] text-[#2e2000] shadow-xs'
                        : 'bg-[#ff922b] text-white shadow-xs'
                      : darkMode
                        ? 'text-indigo-200 hover:text-white'
                        : 'text-[#8c5200] hover:text-[#5c3600]'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          {/* Row 2: Kid-friendly big +/- length steppers (locked when allowResize is false) */}
          {allowResize && (
          <div className="flex flex-wrap items-center gap-2">
            {(solidType === 'box' || solidType === 'prism') && (
              <>
                <NumberStepper
                  id="dim-width"
                  label={widthLabel}
                  decreaseLabel={t.dimDecrease(widthLabel)}
                  increaseLabel={t.dimIncrease(widthLabel)}
                  chipClass={
                    darkMode
                      ? 'border-rose-400/50 text-rose-300'
                      : 'border-rose-200 text-rose-600'
                  }
                  value={dims.width}
                  unit={unit}
                  darkMode={darkMode}
                  onChange={(v) => onChangeDim('width', v)}
                />
                <NumberStepper
                  id="dim-height"
                  label={t.dimLabels.height}
                  decreaseLabel={t.dimDecrease(t.dimLabels.height)}
                  increaseLabel={t.dimIncrease(t.dimLabels.height)}
                  chipClass={
                    darkMode
                      ? 'border-emerald-400/50 text-emerald-300'
                      : 'border-emerald-200 text-emerald-600'
                  }
                  value={dims.height}
                  unit={unit}
                  darkMode={darkMode}
                  onChange={(v) => onChangeDim('height', v)}
                />
                <NumberStepper
                  id="dim-depth"
                  label={t.dimLabels.depth}
                  decreaseLabel={t.dimDecrease(t.dimLabels.depth)}
                  increaseLabel={t.dimIncrease(t.dimLabels.depth)}
                  chipClass={
                    darkMode
                      ? 'border-blue-400/50 text-blue-300'
                      : 'border-blue-200 text-blue-600'
                  }
                  value={dims.depth}
                  unit={unit}
                  darkMode={darkMode}
                  onChange={(v) => onChangeDim('depth', v)}
                />
              </>
            )}

            {(solidType === 'cylinder' || solidType === 'cone') && (
              <>
                <NumberStepper
                  id="dim-diameter"
                  label={t.dimLabels.diameter}
                  decreaseLabel={t.dimDecrease(t.dimLabels.diameter)}
                  increaseLabel={t.dimIncrease(t.dimLabels.diameter)}
                  chipClass={
                    darkMode
                      ? 'border-blue-400/50 text-blue-300'
                      : 'border-blue-200 text-blue-600'
                  }
                  value={dims.diameter}
                  unit={unit}
                  darkMode={darkMode}
                  onChange={(v) => onChangeDim('diameter', v)}
                />
                <NumberStepper
                  id="dim-height"
                  label={t.dimLabels.height}
                  decreaseLabel={t.dimDecrease(t.dimLabels.height)}
                  increaseLabel={t.dimIncrease(t.dimLabels.height)}
                  chipClass={
                    darkMode
                      ? 'border-emerald-400/50 text-emerald-300'
                      : 'border-emerald-200 text-emerald-600'
                  }
                  value={dims.height}
                  unit={unit}
                  darkMode={darkMode}
                  onChange={(v) => onChangeDim('height', v)}
                />
              </>
            )}

            {solidType === 'sphere' && (
              <NumberStepper
                id="dim-diameter"
                label={t.dimLabels.diameter}
                decreaseLabel={t.dimDecrease(t.dimLabels.diameter)}
                increaseLabel={t.dimIncrease(t.dimLabels.diameter)}
                chipClass={
                  darkMode
                    ? 'border-blue-400/50 text-blue-300'
                    : 'border-blue-200 text-blue-600'
                }
                value={dims.diameter}
                unit={unit}
                darkMode={darkMode}
                onChange={(v) => onChangeDim('diameter', v)}
              />
            )}
          </div>
          )}

          {/* Row 3: Paint target selector + pop paint swatches + clear */}
          <div
            className={`flex items-center justify-between gap-3 pt-2.5 border-t-2 border-dashed flex-wrap transition-opacity duration-200 ${
              orientMode
                ? 'border-amber-400/70 opacity-60'
                : darkMode
                  ? 'border-[#6366f1]/60 opacity-100'
                  : 'border-[#7dd3fc] opacity-100'
            }`}
          >
            <div className="flex items-center gap-3 flex-wrap">
              {/* Target selector */}
              <div
                className={`inline-flex items-center rounded-2xl border-2 p-0.5 shrink-0 ${
                  darkMode
                    ? 'bg-[#1b1440] border-[#6366f1]/70'
                    : 'bg-[#d3f9d8] border-[#51cf66]'
                }`}
                role="radiogroup"
                aria-label={t.paintTargetAria}
              >
                {PAINT_TARGETS.map((targetItem) => {
                  const disabled =
                    targetItem.id === 'vertex' && !activeSpec.hasVertices;
                  const active = paintTarget === targetItem.id;
                  return (
                    <button
                      key={targetItem.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={disabled}
                      onClick={() => onChangePaintTarget(targetItem.id)}
                      className={`px-3 py-1 text-xs font-extrabold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-35 disabled:pointer-events-none ${
                        active
                          ? 'bg-[#12b886] text-white shadow-xs'
                          : darkMode
                            ? 'text-indigo-200 hover:text-white'
                            : 'text-[#087f5b] hover:text-[#044d37]'
                      }`}
                    >
                      {t.paintTargets[targetItem.id]}
                    </button>
                  );
                })}
              </div>

              {/* Paint color swatches */}
              <div
                className="flex items-center gap-2 flex-wrap"
                role="radiogroup"
                aria-label={t.paintColorAria}
              >
                {palette.map((c) => {
                  const active = paintColor.toLowerCase() === c.hex.toLowerCase();
                  const isBase = c.hex === DEFAULT_FACE_HEX;
                  const colorName = t.defaultColorLabels[c.id] ?? c.label;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={colorName}
                      title={colorName}
                      onClick={() => {
                        setPickerOpen(false);
                        onChangePaintColor(c.hex);
                      }}
                      className={`pop-press w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                        active
                          ? darkMode
                            ? 'ring-3 ring-slate-100 ring-offset-2 ring-offset-[#1d2a3b] scale-110'
                            : 'ring-3 ring-slate-800 ring-offset-2 scale-110'
                          : isBase
                            ? 'hover:scale-105'
                            : 'hover:scale-105'
                      }`}
                      style={{
                        backgroundColor: c.hex,
                        borderColor: c.borderHex,
                      }}
                    />
                  );
                })}

                {allowCustomColor && (
                  <button
                    type="button"
                    data-custom-color-trigger="true"
                    title={t.customColorTitle}
                    aria-label={t.customColorTitle}
                    aria-expanded={pickerOpen}
                    onClick={() => setPickerOpen((prev) => !prev)}
                    className={`pop-press relative inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                      isCustomActive || pickerOpen
                        ? darkMode
                          ? 'border-[5px] ring-3 ring-slate-100 ring-offset-2 ring-offset-[#1d2a3b] scale-110'
                          : 'border-[5px] ring-3 ring-slate-800 ring-offset-2 scale-110'
                        : 'border-2 border-dashed border-slate-400 hover:scale-105'
                    }`}
                    style={
                      isCustomActive || pickerOpen
                        ? { borderColor: paintColor }
                        : undefined
                    }
                  >
                    <span
                      className="text-[11px] sm:text-xs leading-none pointer-events-none"
                      aria-hidden="true"
                    >
                      ➕
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onPaintAll}
                className={`pop-press inline-flex items-center px-3 py-1.5 text-xs font-extrabold rounded-xl border-b-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                  darkMode
                    ? 'bg-[#0ea5e9] border-[#0369a1] text-white hover:bg-[#0284c7]'
                    : 'bg-[#74c0fc] border-[#1c7ed6] text-[#0b3954] hover:bg-[#4dabf7]'
                }`}
              >
                {t.paintAll}
              </button>

              <button
                type="button"
                onClick={onClearColors}
                disabled={!hasAnyPainted}
                className={`pop-press inline-flex items-center gap-1 px-3 py-1.5 text-xs font-extrabold rounded-xl border-b-2 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer ${
                  darkMode
                    ? 'bg-[#4c2459] border-[#2d1236] text-pink-200 hover:bg-[#5e2d6e]'
                    : 'bg-[#ffe3ec] border-[#f783ac] text-[#a61e4d] hover:bg-[#fcc2d7]'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                <span>{t.clear}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
