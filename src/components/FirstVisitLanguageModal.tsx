import React, { useEffect } from 'react';
import { Check, Globe } from 'lucide-react';
import type { JaScriptMode, SupportedLanguage } from '../utils/homeLanguageStorage';

interface FirstVisitLanguageModalProps {
  open: boolean;
  darkMode: boolean;
  language: SupportedLanguage;
  jaScriptMode: JaScriptMode;
  onChangeLanguage: (language: SupportedLanguage) => void;
  onChangeJaScriptMode: (mode: JaScriptMode) => void;
  onConfirm: () => void;
}

function getCopy(language: SupportedLanguage, jaScriptMode: JaScriptMode) {
  if (language === 'en') {
    return {
      title: 'Is this language setting OK?',
      body: 'You can change this anytime in Settings.',
      scriptLabel: 'Japanese display',
      kanji: 'Kanji',
      hiragana: 'Hiragana',
      confirm: 'Looks good!',
    };
  }
  if (language === 'zh') {
    return {
      title: '这个语言设置可以吗？',
      body: '之后随时可以在“设置”中修改。',
      scriptLabel: '日语显示',
      kanji: '汉字',
      hiragana: '平假名',
      confirm: '这样就好！',
    };
  }
  if (jaScriptMode === 'hiragana') {
    return {
      title: 'ことばの せっていは これで だいじょうぶですか？',
      body: 'あとから「せってい」で いつでも かえられます。',
      scriptLabel: 'にほんごの ひょうじ',
      kanji: '漢字',
      hiragana: 'ひらがな',
      confirm: 'これでOK！',
    };
  }
  return {
    title: '言語の設定はこれで大丈夫ですか？',
    body: 'あとから「設定」でいつでも変えられます。',
    scriptLabel: '日本語の表示',
    kanji: '漢字',
    hiragana: 'ひらがな',
    confirm: 'これでOK！',
  };
}

const LANG_OPTIONS: Array<{
  id: SupportedLanguage;
  label: string;
  activeClass: string;
  inactiveLight: string;
  inactiveDark: string;
}> = [
  {
    id: 'ja',
    label: '日本語',
    activeClass:
      'bg-[#ff4d6d] text-white shadow-[0_5px_0_#d62e4d] hover:bg-[#ff5e7b]',
    inactiveLight:
      'bg-[#ffe5ea] text-[#8f1630] shadow-[0_4px_0_#f7c0cb] hover:bg-[#ffd6de]',
    inactiveDark:
      'bg-[#4a2230] text-[#ffb8c6] shadow-[0_4px_0_#31141e] hover:bg-[#5c2a3c]',
  },
  {
    id: 'en',
    label: 'English',
    activeClass:
      'bg-[#2b7fff] text-white shadow-[0_5px_0_#1a5fd0] hover:bg-[#3f8bff]',
    inactiveLight:
      'bg-[#e0efff] text-[#14438a] shadow-[0_4px_0_#b9d8ff] hover:bg-[#cfe5ff]',
    inactiveDark:
      'bg-[#1c3252] text-[#a6ccff] shadow-[0_4px_0_#112138] hover:bg-[#243f66]',
  },
  {
    id: 'zh',
    label: '中文',
    activeClass:
      'bg-[#00b87c] text-white shadow-[0_5px_0_#008c5e] hover:bg-[#10c98d]',
    inactiveLight:
      'bg-[#d7f7eb] text-[#065f46] shadow-[0_4px_0_#a6ebd1] hover:bg-[#c5f2e1]',
    inactiveDark:
      'bg-[#133b2e] text-[#90eccb] shadow-[0_4px_0_#0a241c] hover:bg-[#1a4d3c]',
  },
];

export function FirstVisitLanguageModal({
  open,
  darkMode,
  language,
  jaScriptMode,
  onChangeLanguage,
  onChangeJaScriptMode,
  onConfirm,
}: FirstVisitLanguageModalProps) {
  const copy = getCopy(language, jaScriptMode);
  const isJa = language === 'ja';
  const isHiragana = isJa && jaScriptMode === 'hiragana';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onConfirm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onConfirm]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#162133]/45 backdrop-blur-[3px]"
      onClick={(e) => {
        e.stopPropagation();
        onConfirm();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-visit-lang-title"
        className={`relative w-full ${
          isJa ? 'max-w-lg' : 'max-w-md'
        } rounded-[2rem] p-7 sm:p-8 shadow-[0_18px_40px_-10px_rgba(15,23,42,0.35)] space-y-6 ${
          darkMode
            ? 'bg-[#1f2c44] text-slate-50'
            : 'bg-white text-[#1e2d45]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-3 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#ffd166] text-[#4a2e00] shadow-[0_5px_0_#e5b038] inline-flex items-center justify-center">
            <Globe className="w-7 h-7 stroke-[2.5]" aria-hidden="true" />
          </div>

          <h2
            id="first-visit-lang-title"
            className={`font-extrabold leading-snug tracking-tight ${
              isHiragana
                ? 'text-[15px] sm:text-[17px]'
                : isJa
                  ? 'text-[17px] sm:text-[20px]'
                  : 'text-xl sm:text-2xl'
            }`}
            style={{ textWrap: 'balance' }}
          >
            {copy.title}
          </h2>
          <p
            className={`font-bold ${
              isJa ? 'text-xs sm:text-[13px]' : 'text-sm'
            } ${darkMode ? 'text-slate-300' : 'text-slate-500'}`}
          >
            {copy.body}
          </p>
        </div>

        {/* Language buttons — instant live switch, zero borders */}
        <div className="grid grid-cols-3 gap-3">
          {LANG_OPTIONS.map((opt) => {
            const active = language === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeLanguage(opt.id)}
                className={`pop-press h-14 rounded-2xl px-2 text-sm sm:text-base font-extrabold whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b7fff] ${
                  active
                    ? opt.activeClass
                    : darkMode
                      ? opt.inactiveDark
                      : opt.inactiveLight
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Japanese script toggle (kanji / hiragana) */}
        {language === 'ja' && (
          <div className="space-y-2.5">
            <p
              className={`text-xs font-extrabold text-center ${
                darkMode ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              {copy.scriptLabel}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={jaScriptMode === 'kanji'}
                onClick={() => onChangeJaScriptMode('kanji')}
                className={`pop-press h-12 rounded-2xl ${
                  isHiragana ? 'text-[13px] sm:text-sm' : 'text-sm sm:text-base'
                } font-extrabold whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffbe0b] ${
                  jaScriptMode === 'kanji'
                    ? 'bg-[#ffbe0b] text-[#3d2800] shadow-[0_5px_0_#d99e00]'
                    : darkMode
                      ? 'bg-[#3d3216] text-[#ffe18c] shadow-[0_4px_0_#261e0c] hover:bg-[#4d3f1d]'
                      : 'bg-[#fff3c4] text-[#6b4900] shadow-[0_4px_0_#f2dc8f] hover:bg-[#ffebb0]'
                }`}
              >
                {copy.kanji}
              </button>
              <button
                type="button"
                aria-pressed={jaScriptMode === 'hiragana'}
                onClick={() => onChangeJaScriptMode('hiragana')}
                className={`pop-press h-12 rounded-2xl ${
                  isHiragana ? 'text-[13px] sm:text-sm' : 'text-sm sm:text-base'
                } font-extrabold whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b5cf6] ${
                  jaScriptMode === 'hiragana'
                    ? 'bg-[#8b5cf6] text-white shadow-[0_5px_0_#6d3fd6]'
                    : darkMode
                      ? 'bg-[#30244d] text-[#cbb6ff] shadow-[0_4px_0_#1e1633] hover:bg-[#3d2e61]'
                      : 'bg-[#efe8ff] text-[#4c249f] shadow-[0_4px_0_#d4c2ff] hover:bg-[#e5daff]'
                }`}
              >
                {copy.hiragana}
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onConfirm}
          className={`pop-press w-full h-14 rounded-2xl bg-[#00b87c] hover:bg-[#0cc78a] text-white ${
            isHiragana ? 'text-sm sm:text-[15px]' : 'text-base'
          } font-extrabold shadow-[0_5px_0_#008c5e] inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00b87c]`}
        >
          <Check className="w-5 h-5 stroke-[3]" aria-hidden="true" />
          <span>{copy.confirm}</span>
        </button>
      </div>
    </div>
  );
}
