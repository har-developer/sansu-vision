import React, { useEffect, useState } from 'react';
import {
  Globe,
  LogOut,
  Moon,
  RotateCcw,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { GoogleMark } from './GoogleMark';
import type { JaScriptMode, SupportedLanguage } from '../utils/homeLanguageStorage';

interface HomeSettingsModalProps {
  open: boolean;
  onClose: () => void;
  darkMode: boolean;
  language: SupportedLanguage;
  jaScriptMode: JaScriptMode;
  onToggleDarkMode: () => void;
  onChangeLanguage: (language: SupportedLanguage) => void;
  onChangeJaScriptMode: (mode: JaScriptMode) => void;
  onResetAll: () => void;
}

function getCopy(language: SupportedLanguage, jaScriptMode: JaScriptMode) {
  if (language === 'en') {
    return {
      title: 'Home Settings',
      close: 'Close',
      basicHeading: 'General',
      darkMode: 'Dark mode',
      on: 'ON',
      off: 'OFF',
      language: 'Language',
      scriptLabel: 'Japanese display',
      kanji: 'Kanji',
      hiragana: 'Hiragana',
      accountHeading: 'Account',
      signedOutNote: 'Sign in with Google to automatically save your colors and settings.',
      login: 'Sign in with Google',
      signedInAutoSave: 'Changes save automatically to your account.',
      logout: 'Sign out',
      accountFallback: 'Account',
      resetHeading: 'Reset',
      resetButton: 'Reset all settings',
      resetConfirm: 'Reset now',
      cancel: 'Cancel',
      toolNote: 'Tool options (like shapes, colors, and shadows) can be changed inside each tool.',
    };
  }
  if (language === 'zh') {
    return {
      title: '首页设置',
      close: '关闭',
      basicHeading: '基本设置',
      darkMode: '深色模式',
      on: '开',
      off: '关',
      language: '语言',
      scriptLabel: '日语显示',
      kanji: '汉字',
      hiragana: '平假名',
      accountHeading: '账号',
      signedOutNote: '使用 Google 登录后，颜色和设置会自动保存。',
      login: '使用 Google 登录',
      signedInAutoSave: '修改会自动保存到你的账号。',
      logout: '退出登录',
      accountFallback: '账号',
      resetHeading: '初始化',
      resetButton: '恢复所有默认设置',
      resetConfirm: '确认恢复',
      cancel: '取消',
      toolNote: '图形的颜色、影子等工具专属设置请在各工具内调整。',
    };
  }
  if (jaScriptMode === 'hiragana') {
    return {
      title: 'ホームの せってい',
      close: 'とじる',
      basicHeading: 'きほん せってい',
      darkMode: 'ダークモード',
      on: 'オン',
      off: 'オフ',
      language: 'ことば',
      scriptLabel: 'にほんごの ひょうじ',
      kanji: '漢字',
      hiragana: 'ひらがな',
      accountHeading: 'アカウント',
      signedOutNote: 'Google で ログインすると、いろや せっていが じどうで ほぞんされます。',
      login: 'Google で ログイン',
      signedInAutoSave: 'かえた せっていは じどうで アカウントに ほぞんされます。',
      logout: 'ログアウト',
      accountFallback: 'アカウント',
      resetHeading: 'りせっと',
      resetButton: 'すべての せっていを もどす',
      resetConfirm: 'もどす',
      cancel: 'やめる',
      toolNote: 'かげ・いろ・パレットなどの せっていは、それぞれの ツールの なかで かえられます。',
    };
  }
  return {
    title: 'ホームの設定',
    close: '閉じる',
    basicHeading: '基本設定',
    darkMode: 'ダークモード',
    on: 'ON',
    off: 'OFF',
    language: '言語',
    scriptLabel: '日本語の表示',
    kanji: '漢字',
    hiragana: 'ひらがな',
    accountHeading: 'アカウント',
    signedOutNote: 'Google でログインすると、色や設定が自動で保存されます。',
    login: 'Google でログイン',
    signedInAutoSave: '変更した設定は自動でアカウントに保存されます。',
    logout: 'ログアウト',
    accountFallback: 'アカウント',
    resetHeading: 'リセット',
    resetButton: 'すべての設定を初期状態に戻す',
    resetConfirm: '初期化する',
    cancel: 'キャンセル',
    toolNote: '影や長さ線・パレットなどツール専用の設定は、各ツール内で変更できます。',
  };
}

const LANG_OPTIONS: Array<{ id: SupportedLanguage; label: string }> = [
  { id: 'ja', label: '日本語' },
  { id: 'en', label: 'English' },
  { id: 'zh', label: '中文' },
];

export function HomeSettingsModal({
  open,
  onClose,
  darkMode,
  language,
  jaScriptMode,
  onToggleDarkMode,
  onChangeLanguage,
  onChangeJaScriptMode,
  onResetAll,
}: HomeSettingsModalProps) {
  const { user, authBusy, authError, clearAuthError, signInWithGoogle, signOutUser } =
    useAuth();
  const [confirmReset, setConfirmReset] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const isJa = language === 'ja';
  const copy = getCopy(language, jaScriptMode);

  useEffect(() => {
    if (open) {
      setConfirmReset(false);
    }
  }, [open]);

  useEffect(() => {
    setImgFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const accountLabel = user?.displayName || user?.email || copy.accountFallback;

  const surfaceRow = darkMode ? 'bg-[#263552]' : 'bg-[#f1f6fd]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#162133]/45 backdrop-blur-[3px]"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="home-settings-title"
    >
      <div
        className={`relative w-full ${
          isJa ? 'max-w-lg' : 'max-w-md'
        } max-h-[88vh] flex flex-col rounded-[2rem] shadow-[0_20px_48px_-12px_rgba(15,23,42,0.38)] overflow-hidden ${
          darkMode ? 'bg-[#1f2c44] text-slate-50' : 'bg-white text-[#1e2d45]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 pt-5 pb-3">
          <h2
            id="home-settings-title"
            className={`${isJa ? 'text-lg' : 'text-xl'} font-extrabold tracking-tight`}
          >
            {copy.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className={`pop-press w-9 h-9 rounded-2xl inline-flex items-center justify-center cursor-pointer ${
              darkMode
                ? 'bg-[#2b3c5c] text-slate-200 hover:bg-[#364b73]'
                : 'bg-[#eef4fc] text-slate-600 hover:bg-[#dfe9f7]'
            }`}
          >
            <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-5">
          {/* General settings */}
          <section className="space-y-2.5">
            <h3
              className={`text-xs font-extrabold ${
                darkMode ? 'text-[#ffd166]' : 'text-[#2b7fff]'
              }`}
            >
              {copy.basicHeading}
            </h3>

            {/* Dark mode */}
            <div
              className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 ${surfaceRow}`}
            >
              <div className="flex items-center gap-2.5">
                {darkMode ? (
                  <Moon className="w-4 h-4 text-[#ffd166] stroke-[2.5]" aria-hidden="true" />
                ) : (
                  <Sun className="w-4 h-4 text-[#ea8a00] stroke-[2.5]" aria-hidden="true" />
                )}
                <span className={`${isJa ? 'text-[13px]' : 'text-sm'} font-extrabold`}>
                  {copy.darkMode}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={darkMode}
                onClick={onToggleDarkMode}
                className={`pop-press px-4 h-8 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                  darkMode
                    ? 'bg-[#00b87c] text-white shadow-[0_3px_0_#00875b]'
                    : 'bg-white text-[#4b607d] shadow-[0_3px_0_#cbdcf2]'
                }`}
              >
                {darkMode ? copy.on : copy.off}
              </button>
            </div>

            {/* Language */}
            <div
              className={`flex items-center justify-between gap-3 flex-wrap rounded-2xl px-4 py-3 ${surfaceRow}`}
            >
              <div className="flex items-center gap-2.5">
                <Globe
                  className={`w-4 h-4 stroke-[2.5] ${
                    darkMode ? 'text-[#60b0ff]' : 'text-[#2b7fff]'
                  }`}
                  aria-hidden="true"
                />
                <span className={`${isJa ? 'text-[13px]' : 'text-sm'} font-extrabold`}>
                  {copy.language}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label={copy.language}
                className="inline-flex items-center gap-1.5"
              >
                {LANG_OPTIONS.map((opt) => {
                  const active = language === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onChangeLanguage(opt.id)}
                      className={`pop-press px-3 h-8 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#2b7fff] text-white shadow-[0_3px_0_#1a5fd0]'
                          : darkMode
                            ? 'bg-[#1f2c44] text-slate-200 hover:bg-[#314568]'
                            : 'bg-white text-[#425a7a] hover:bg-[#e5eefb]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Japanese script mode */}
            {language === 'ja' && (
              <div
                className={`flex items-center justify-between gap-3 flex-wrap rounded-2xl px-4 py-3 ${surfaceRow}`}
              >
                <span className={`${isJa ? 'text-[13px]' : 'text-sm'} font-extrabold`}>
                  {copy.scriptLabel}
                </span>

                <div
                  role="radiogroup"
                  aria-label={copy.scriptLabel}
                  className="inline-flex items-center gap-1.5"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={jaScriptMode === 'kanji'}
                    onClick={() => onChangeJaScriptMode('kanji')}
                    className={`pop-press px-3.5 h-8 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                      jaScriptMode === 'kanji'
                        ? 'bg-[#ffbe0b] text-[#3d2800] shadow-[0_3px_0_#d99e00]'
                        : darkMode
                          ? 'bg-[#1f2c44] text-slate-200 hover:bg-[#314568]'
                          : 'bg-white text-[#425a7a] hover:bg-[#fff3c4]'
                    }`}
                  >
                    {copy.kanji}
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={jaScriptMode === 'hiragana'}
                    onClick={() => onChangeJaScriptMode('hiragana')}
                    className={`pop-press px-3.5 h-8 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                      jaScriptMode === 'hiragana'
                        ? 'bg-[#8b5cf6] text-white shadow-[0_3px_0_#6938d6]'
                        : darkMode
                          ? 'bg-[#1f2c44] text-slate-200 hover:bg-[#314568]'
                          : 'bg-white text-[#425a7a] hover:bg-[#efe8ff]'
                    }`}
                  >
                    {copy.hiragana}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Account section */}
          <section className="space-y-2.5">
            <h3
              className={`text-xs font-extrabold ${
                darkMode ? 'text-[#5ce3b3]' : 'text-[#059669]'
              }`}
            >
              {copy.accountHeading}
            </h3>

            {user ? (
              <div className={`rounded-2xl p-4 space-y-3 ${surfaceRow}`}>
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL && !imgFailed ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span className="w-10 h-10 rounded-full bg-[#ffbe0b] text-[#3d2800] inline-flex items-center justify-center shrink-0">
                      <UserIcon className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold truncate">{accountLabel}</p>
                    {user.email && (
                      <p
                        className={`text-xs font-medium truncate ${
                          darkMode ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {user.email}
                      </p>
                    )}
                  </div>
                </div>

                <p
                  className={`text-xs font-bold ${
                    darkMode ? 'text-[#5ce3b3]' : 'text-[#047857]'
                  }`}
                >
                  {copy.signedInAutoSave}
                </p>

                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => {
                    void signOutUser();
                  }}
                  className={`pop-press w-full h-10 rounded-xl text-xs sm:text-[13px] font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
                    darkMode
                      ? 'bg-[#4a2030] text-[#ffb8c6] hover:bg-[#5e293d]'
                      : 'bg-[#ffe5ea] text-[#be123c] hover:bg-[#ffd6de]'
                  }`}
                >
                  <LogOut className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  <span>{copy.logout}</span>
                </button>
              </div>
            ) : (
              <div className={`rounded-2xl p-4 space-y-3 ${surfaceRow}`}>
                <p
                  className={`text-xs font-bold leading-relaxed ${
                    darkMode ? 'text-slate-300' : 'text-[#425a7a]'
                  }`}
                >
                  {copy.signedOutNote}
                </p>

                {authError && (
                  <p
                    role="alert"
                    className="rounded-xl bg-[#ffe3e8] px-3 py-2 text-xs font-bold text-[#9f1239]"
                  >
                    {authError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => {
                    clearAuthError();
                    void signInWithGoogle();
                  }}
                  className="pop-press w-full h-11 rounded-xl bg-[#2b7fff] hover:bg-[#3f8bff] text-white text-xs sm:text-[13px] font-extrabold shadow-[0_4px_0_#1a5fd0] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <span className="w-5 h-5 rounded-full bg-white inline-flex items-center justify-center shrink-0">
                    <GoogleMark className="w-3.5 h-3.5" />
                  </span>
                  <span>{copy.login}</span>
                </button>
              </div>
            )}
          </section>

          {/* Reset section */}
          <section className="space-y-2.5">
            <h3
              className={`text-xs font-extrabold ${
                darkMode ? 'text-[#ff8aa0]' : 'text-[#e11d48]'
              }`}
            >
              {copy.resetHeading}
            </h3>

            {confirmReset ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetAll();
                  }}
                  className="pop-press flex-1 h-10 rounded-xl bg-[#ff4d6d] hover:bg-[#e11d48] text-white text-xs font-extrabold shadow-[0_4px_0_#be123c] cursor-pointer"
                >
                  {copy.resetConfirm}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className={`pop-press px-5 h-10 rounded-xl text-xs font-extrabold cursor-pointer ${
                    darkMode
                      ? 'bg-[#2b3c5c] text-slate-100 hover:bg-[#364b73]'
                      : 'bg-[#eef4fc] text-[#425a7a] hover:bg-[#dfe9f7]'
                  }`}
                >
                  {copy.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className={`pop-press w-full h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  darkMode
                    ? 'bg-[#3d222f] text-[#ffb8c6] hover:bg-[#4d2b3b]'
                    : 'bg-[#ffe8ec] text-[#be123c] hover:bg-[#ffd6de]'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                <span>{copy.resetButton}</span>
              </button>
            )}
          </section>

          <p
            className={`text-[11px] font-bold leading-relaxed text-center pt-1 ${
              darkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {copy.toolNote}
          </p>
        </div>
      </div>
    </div>
  );
}
