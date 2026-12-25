import React, { useEffect } from 'react';
import { Cloud, Palette, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { GoogleMark } from './GoogleMark';

interface FirstVisitLoginModalProps {
  open: boolean;
  darkMode: boolean;
  language?: 'ja' | 'en' | 'zh';
  jaScriptMode?: 'hiragana' | 'kanji';
  onDismiss: () => void;
}

function getModalCopy(language: 'ja' | 'en' | 'zh', jaScriptMode: 'hiragana' | 'kanji') {
  if (language === 'en') {
    return {
      kicker: 'Welcome to Sansu Vision',
      title: 'Sign in to save automatically',
      body: 'You can use everything right away without signing in, or sign in with Google for automatic saving.',
      item1: 'Automatically saves solid colors and sizes',
      item2: 'Keeps your custom colors and display settings',
      login: 'Sign in with Google',
      skip: 'Continue without signing in',
      close: 'Close',
    };
  }
  if (language === 'zh') {
    return {
      kicker: '欢迎来到 さんすうビジョン',
      title: '登录后可自动保存',
      body: '不登录也能直接使用。使用 Google 登录后，系统会自动保存你的设置。',
      item1: '自动保存立体的颜色和大小',
      item2: '保留自定义颜色和显示设置',
      login: '使用 Google 登录',
      skip: '不登录直接使用',
      close: '关闭',
    };
  }
  if (jaScriptMode === 'hiragana') {
    return {
      kicker: 'さんすうビジョン へ ようこそ',
      title: 'ログインすると もっと べんりに つかえます',
      body: 'ログインなしでも すぐに つかえますが、Google で ログインすると つぎの ことが じどうに なります。',
      item1: 'りったいの いろや おおきさを じどうで ほぞん',
      item2: 'カスタムカラーや せっていを つぎも そのまま つかえる',
      login: 'Google で ログイン',
      skip: 'ログインしないで つかう',
      close: 'とじる',
    };
  }
  return {
    kicker: 'さんすうビジョン へようこそ',
    title: 'ログインするともっと便利に使えます',
    body: 'ログインなしでもすぐに使えますが、Google でログインすると次のことが自動になります。',
    item1: '立体の色や大きさを自動で保存',
    item2: 'カスタムカラーや設定を次もそのまま使える',
    login: 'Google でログイン',
    skip: 'ログインしないで使う',
    close: '閉じる',
  };
}

export function FirstVisitLoginModal({
  open,
  darkMode,
  language = 'ja',
  jaScriptMode = 'hiragana',
  onDismiss,
}: FirstVisitLoginModalProps) {
  const { signInWithGoogle, authBusy, authError, clearAuthError } = useAuth();
  const copy = getModalCopy(language, jaScriptMode);
  const isJa = language === 'ja';
  const isHiragana = isJa && jaScriptMode === 'hiragana';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onDismiss]);

  if (!open) return null;

  const handleLogin = async () => {
    clearAuthError();
    const ok = await signInWithGoogle();
    if (ok) {
      onDismiss();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#162133]/45 backdrop-blur-[3px]"
      onClick={(e) => {
        e.stopPropagation();
        onDismiss();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-visit-login-title"
        className={`relative w-full ${
          isJa ? 'max-w-lg' : 'max-w-md'
        } rounded-[2rem] p-7 shadow-[0_18px_40px_-10px_rgba(15,23,42,0.35)] space-y-5 ${
          darkMode
            ? 'bg-[#1f2c44] text-slate-50'
            : 'bg-white text-[#1e2d45]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onDismiss}
          aria-label={copy.close}
          className={`pop-press absolute top-4 right-4 w-9 h-9 rounded-2xl inline-flex items-center justify-center cursor-pointer ${
            darkMode
              ? 'bg-[#2c3d5c] text-slate-200 hover:bg-[#384e75]'
              : 'bg-[#f0f4fa] text-slate-600 hover:bg-[#e1e9f5]'
          }`}
        >
          <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
        </button>

        <div className="space-y-2 pr-8">
          <p
            className={`${isJa ? 'text-[11px]' : 'text-xs'} font-extrabold ${
              darkMode ? 'text-[#ffd166]' : 'text-[#d946ef]'
            }`}
          >
            {copy.kicker}
          </p>
          <h2
            id="first-visit-login-title"
            className={`font-extrabold leading-snug tracking-tight ${
              isHiragana
                ? 'text-[15.5px] sm:text-[18px]'
                : isJa
                  ? 'text-[17px] sm:text-[19px]'
                  : 'text-xl'
            }`}
            style={{ textWrap: 'balance' }}
          >
            {copy.title}
          </h2>
          <p
            className={`${
              isJa ? 'text-xs sm:text-[13px]' : 'text-sm'
            } font-medium leading-relaxed ${
              darkMode ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {copy.body}
          </p>
        </div>

        <ul
          className={`space-y-2.5 font-extrabold ${
            isJa ? 'text-xs sm:text-[13px]' : 'text-sm'
          }`}
        >
          <li
            className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 ${
              darkMode
                ? 'bg-[#1c3457] text-[#bfe0ff]'
                : 'bg-[#e3f1ff] text-[#15458f]'
            }`}
          >
            <span className="w-8 h-8 rounded-xl bg-[#2b7fff] text-white inline-flex items-center justify-center shrink-0">
              <Cloud className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            </span>
            <span>{copy.item1}</span>
          </li>
          <li
            className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 ${
              darkMode
                ? 'bg-[#143d2f] text-[#a7f3d0]'
                : 'bg-[#dcf8ec] text-[#065f46]'
            }`}
          >
            <span className="w-8 h-8 rounded-xl bg-[#00b87c] text-white inline-flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            </span>
            <span>{copy.item2}</span>
          </li>
        </ul>

        {authError && (
          <p
            role="alert"
            className="rounded-2xl bg-[#ffe3e8] px-3.5 py-2.5 text-xs font-bold text-[#9f1239]"
          >
            {authError}
          </p>
        )}

        <div className="flex flex-col gap-3 pt-1">
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void handleLogin()}
            className={`pop-press w-full h-12 rounded-2xl bg-[#2b7fff] hover:bg-[#3f8bff] text-white ${
              isHiragana ? 'text-[13px]' : 'text-sm'
            } font-extrabold shadow-[0_5px_0_#1a5fd0] inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60`}
          >
            <span className="w-6 h-6 rounded-full bg-white inline-flex items-center justify-center shrink-0">
              <GoogleMark className="w-4 h-4" />
            </span>
            <span>{copy.login}</span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className={`pop-press w-full h-11 rounded-2xl ${
              isHiragana ? 'text-[13px]' : 'text-sm'
            } font-extrabold cursor-pointer ${
              darkMode
                ? 'bg-[#3d3216] text-[#ffe18c] shadow-[0_4px_0_#261e0c] hover:bg-[#4f401b]'
                : 'bg-[#fff3c4] text-[#6b4900] shadow-[0_4px_0_#f2dc8f] hover:bg-[#ffebb0]'
            }`}
          >
            {copy.skip}
          </button>
        </div>
      </div>
    </div>
  );
}
