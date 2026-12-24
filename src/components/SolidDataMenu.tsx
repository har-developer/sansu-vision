import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Download,
  FolderOpen,
  Upload,
} from 'lucide-react';
import {
  SolidColorState,
  SolidDimensions,
  SolidType,
  UnitType,
  formatLength,
} from '../types/solid';
import { AppStrings } from '../i18n/translations';
import {
  ParsedSolidData,
  SolidDataParseError,
  buildSolidDataFilename,
  createSolidDataPayload,
  downloadSolidDataJson,
  parseSolidDataJson,
} from '../utils/solidDataFile';

type DialogState =
  | null
  | { kind: 'confirmSave' }
  | { kind: 'confirmLoad' }
  | { kind: 'error'; error: SolidDataParseError };

interface SolidDataMenuProps {
  solidType: SolidType;
  dims: SolidDimensions;
  unit: UnitType;
  colors: SolidColorState;
  darkMode: boolean;
  t: AppStrings;
  onImportData: (data: ParsedSolidData) => void;
  onModalOpenChange?: (open: boolean) => void;
  openSaveSignal?: number;
}

export function SolidDataMenu({
  solidType,
  dims,
  unit,
  colors,
  darkMode,
  t,
  onImportData,
  onModalOpenChange,
  openSaveSignal = 0,
}: SolidDataMenuProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const dark = darkMode;
  const sd = t.solidData;

  const lastSaveSignalRef = useRef(openSaveSignal);

  useEffect(() => {
    onModalOpenChange?.(dialog !== null);
  }, [dialog, onModalOpenChange]);

  useEffect(() => {
    if (openSaveSignal !== lastSaveSignalRef.current) {
      lastSaveSignalRef.current = openSaveSignal;
      setMenuOpen(false);
      setDialog({ kind: 'confirmSave' });
    }
  }, [openSaveSignal]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  // Close modal on Escape
  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDialog(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, 2400);
  };

  const paintedCount = useMemo(
    () =>
      Object.keys(colors.faces).length +
      Object.keys(colors.edges).length +
      Object.keys(colors.vertices).length,
    [colors],
  );

  const previewFilename = useMemo(
    () => buildSolidDataFilename(t.solidNames[solidType], solidType, dims, unit),
    [t.solidNames, solidType, dims, unit],
  );

  const previewSize = useMemo(() => {
    if (solidType === 'box' || solidType === 'prism') {
      return `${formatLength(dims.width, unit)} × ${formatLength(dims.height, unit)} × ${formatLength(dims.depth, unit)}`;
    }
    if (solidType === 'cylinder' || solidType === 'cone') {
      return `${formatLength(dims.diameter, unit)} × ${formatLength(dims.height, unit)}`;
    }
    return formatLength(dims.diameter, unit);
  }, [solidType, dims, unit]);

  const handleConfirmSave = () => {
    const filename = buildSolidDataFilename(
      t.solidNames[solidType],
      solidType,
      dims,
      unit,
    );
    const payload = createSolidDataPayload(solidType, unit, dims, colors);
    downloadSolidDataJson(payload, filename);
    setDialog(null);
    showNotice(sd.savedNotice);
  };

  const handleConfirmLoadOpenPicker = () => {
    setDialog(null);
    const input = fileInputRef.current;
    if (input) {
      input.value = '';
      input.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 1024 * 1024) {
      setDialog({ kind: 'error', error: 'file_too_large' });
      return;
    }

    let text: string;
    try {
      text = await file.text();
    } catch {
      setDialog({ kind: 'error', error: 'invalid_json' });
      return;
    }

    const result = parseSolidDataJson(text);
    if (!result.ok) {
      setDialog({ kind: 'error', error: result.error });
      return;
    }

    onImportData(result.data);
    showNotice(sd.loadedNotice);
  };

  const errorMessage =
    dialog?.kind === 'error'
      ? dialog.error === 'file_too_large'
        ? sd.errorFileTooLarge
        : dialog.error === 'invalid_json'
          ? sd.errorInvalidJson
          : sd.errorInvalidFormat
      : '';

  return (
    <>
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          className={`pop-press inline-flex items-center gap-1.5 px-3.5 h-11 text-xs sm:text-sm font-extrabold rounded-2xl border-2 border-b-[3px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
            menuOpen
              ? 'bg-[#0ea5e9] border-[#0369a1] text-white'
              : dark
                ? 'bg-[#241c52] border-[#38bdf8] text-cyan-200 hover:bg-[#332770]'
                : 'bg-[#e0f2fe] border-[#38bdf8] text-[#0369a1] hover:bg-[#bae6fd]'
          }`}
        >
          <FolderOpen className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span>{sd.button}</span>
          <ChevronDown
            className={`w-4 h-4 stroke-[2.5] transition-transform duration-150 ${
              menuOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className={`absolute right-0 mt-2 w-48 rounded-2xl border-2 p-1.5 shadow-lg z-40 flex flex-col gap-1 ${
              dark
                ? 'bg-[#241c52] border-[#818cf8] text-slate-100'
                : 'bg-white border-[#38bdf8] text-slate-800'
            }`}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setDialog({ kind: 'confirmSave' });
              }}
              className={`pop-press w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-extrabold text-left cursor-pointer ${
                dark
                  ? 'hover:bg-[#2c3f59] text-emerald-300'
                  : 'hover:bg-emerald-50 text-emerald-700'
              }`}
            >
              <Download className="w-4 h-4 stroke-[2.6] shrink-0" aria-hidden="true" />
              <span>{sd.save}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setDialog({ kind: 'confirmLoad' });
              }}
              className={`pop-press w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-extrabold text-left cursor-pointer ${
                dark
                  ? 'hover:bg-[#2c3f59] text-sky-300'
                  : 'hover:bg-sky-50 text-sky-700'
              }`}
            >
              <Upload className="w-4 h-4 stroke-[2.6] shrink-0" aria-hidden="true" />
              <span>{sd.load}</span>
            </button>
          </div>
        )}
      </div>

      {/* Hidden file picker for JSON import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      {/* Brief success toast */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-extrabold shadow-md whitespace-nowrap ${
            dark
              ? 'bg-[#1f3b2e] border-emerald-400/70 text-emerald-200'
              : 'bg-emerald-50 border-emerald-400 text-emerald-800'
          }`}
        >
          <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* Confirmation & Error Modal */}
      {dialog && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
          onClick={() => setDialog(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className={`w-full max-w-sm rounded-3xl border-2 p-5 shadow-2xl ${
              dark
                ? 'bg-[#1b2738] border-slate-600 text-slate-100'
                : 'bg-[#f8fafc] border-slate-200 text-slate-800'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {dialog.kind === 'confirmSave' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-10 h-10 rounded-2xl inline-flex items-center justify-center shrink-0 ${
                      dark
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    <Download className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                  </span>
                  <h2 className="text-lg font-extrabold">{sd.confirmSaveTitle}</h2>
                </div>

                <p className={`text-sm font-bold leading-relaxed ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {sd.confirmSaveBody}
                </p>

                <div
                  className={`rounded-2xl border p-3.5 space-y-2 text-xs font-bold ${
                    dark
                      ? 'bg-[#253447] border-slate-600/80 text-slate-200'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={dark ? 'text-slate-400' : 'text-slate-500'}>
                      {sd.confirmSaveSizeLabel}
                    </span>
                    <span className="text-right tabular-nums">{previewSize}</span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <span className={dark ? 'text-slate-400' : 'text-slate-500'}>
                      {sd.confirmSaveColorsLabel}
                    </span>
                    <span className="text-right tabular-nums">
                      {sd.paintedCount(paintedCount)}
                    </span>
                  </div>
                  <div className="pt-1 border-t border-slate-300/40">
                    <div className={`text-[11px] mb-0.5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {sd.confirmSaveFileLabel}
                    </div>
                    <div className="break-all font-extrabold text-[11px] leading-snug">
                      {previewFilename}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setDialog(null)}
                    className={`pop-press flex-1 h-11 rounded-2xl border-b-[3px] text-sm font-extrabold cursor-pointer ${
                      dark
                        ? 'bg-[#2a3b52] border-slate-700 text-slate-200 hover:bg-[#344864]'
                        : 'bg-slate-200 border-slate-300 text-slate-700 hover:bg-slate-300/80'
                    }`}
                  >
                    {sd.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmSave}
                    className="pop-press flex-1 h-11 rounded-2xl border-b-[3px] bg-[#22a964] border-[#167d48] text-white text-sm font-extrabold cursor-pointer"
                  >
                    {sd.confirmSaveAction}
                  </button>
                </div>
              </div>
            )}

            {dialog.kind === 'confirmLoad' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-10 h-10 rounded-2xl inline-flex items-center justify-center shrink-0 ${
                      dark
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-sky-100 text-sky-700'
                    }`}
                  >
                    <Upload className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                  </span>
                  <h2 className="text-lg font-extrabold">{sd.confirmLoadTitle}</h2>
                </div>

                <p className={`text-sm font-bold leading-relaxed ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {sd.confirmLoadBody}
                </p>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setDialog(null)}
                    className={`pop-press flex-1 h-11 rounded-2xl border-b-[3px] text-sm font-extrabold cursor-pointer ${
                      dark
                        ? 'bg-[#2a3b52] border-slate-700 text-slate-200 hover:bg-[#344864]'
                        : 'bg-slate-200 border-slate-300 text-slate-700 hover:bg-slate-300/80'
                    }`}
                  >
                    {sd.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmLoadOpenPicker}
                    className="pop-press flex-1 h-11 rounded-2xl border-b-[3px] bg-[#2a73d9] border-[#1d529e] text-white text-sm font-extrabold cursor-pointer"
                  >
                    {sd.confirmLoadAction}
                  </button>
                </div>
              </div>
            )}

            {dialog.kind === 'error' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-10 h-10 rounded-2xl inline-flex items-center justify-center shrink-0 ${
                      dark
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    <AlertTriangle className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                  </span>
                  <h2 className={`text-lg font-extrabold ${dark ? 'text-rose-200' : 'text-rose-700'}`}>
                    {sd.errorTitle}
                  </h2>
                </div>

                <p className={`text-sm font-bold leading-relaxed ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                  {errorMessage}
                </p>

                <button
                  type="button"
                  onClick={() => setDialog(null)}
                  className={`pop-press w-full h-11 rounded-2xl border-b-[3px] text-sm font-extrabold cursor-pointer ${
                    dark
                      ? 'bg-[#2a3b52] border-slate-700 text-slate-100 hover:bg-[#344864]'
                      : 'bg-slate-200 border-slate-300 text-slate-800 hover:bg-slate-300/80'
                  }`}
                >
                  {sd.close}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
