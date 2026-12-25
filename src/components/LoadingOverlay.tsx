import React from 'react';
import type { JaScriptMode, SupportedLanguage } from '../utils/homeLanguageStorage';

interface LoadingOverlayProps {
  open: boolean;
  darkMode: boolean;
  language?: SupportedLanguage;
  jaScriptMode?: JaScriptMode;
}

function getLoadingLabel(language: SupportedLanguage, jaScriptMode: JaScriptMode): string {
  if (language === 'en') return 'Loading...';
  if (language === 'zh') return '加载中...';
  if (jaScriptMode === 'hiragana') return 'よみこみちゅう...';
  return '読み込み中...';
}

export function LoadingOverlay({
  open,
  darkMode,
  language = 'ja',
  jaScriptMode = 'hiragana',
}: LoadingOverlayProps) {
  if (!open) return null;

  const label = getLoadingLabel(language, jaScriptMode);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 backdrop-blur-sm transition-opacity duration-200 ${
        darkMode
          ? 'bg-[#162133]/92 text-slate-50'
          : 'bg-[#edf6ff]/92 text-[#1e2d45]'
      }`}
    >
      <div className="relative w-16 h-16">
        <div
          aria-hidden="true"
          className={`absolute inset-0 rounded-full ${
            darkMode ? 'bg-[#23324d]/70' : 'bg-white/80'
          }`}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-[6px] border-t-[#ff4d6d] border-r-[#ffbe0b] border-b-[#00b87c] border-l-[#2b7fff] animate-spin"
        />
      </div>

      <p className="text-sm sm:text-base font-extrabold tracking-wide">
        {label}
      </p>
    </div>
  );
}
