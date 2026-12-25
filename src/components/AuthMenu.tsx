import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, User as UserIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { GoogleMark } from './GoogleMark';

interface AuthMenuProps {
  darkMode: boolean;
  language?: 'ja' | 'en' | 'zh';
  jaScriptMode?: 'hiragana' | 'kanji';
}

function getAuthLabels(language: 'ja' | 'en' | 'zh', jaScriptMode: 'hiragana' | 'kanji') {
  if (language === 'en') {
    return {
      login: 'Sign in',
      logout: 'Sign out',
      account: 'Account',
      autoSave: 'Changes save automatically',
    };
  }
  if (language === 'zh') {
    return {
      login: '登录',
      logout: '退出登录',
      account: '账号',
      autoSave: '数据会自动保存',
    };
  }
  if (jaScriptMode === 'hiragana') {
    return {
      login: 'ログイン',
      logout: 'ログアウト',
      account: 'アカウント',
      autoSave: 'データは じどうで ほぞんされます',
    };
  }
  return {
    login: 'ログイン',
    logout: 'ログアウト',
    account: 'アカウント',
    autoSave: 'データは自動で保存されます',
  };
}

export function AuthMenu({
  darkMode,
  language = 'ja',
  jaScriptMode = 'hiragana',
}: AuthMenuProps) {
  const { user, authReady, authBusy, authError, clearAuthError, signInWithGoogle, signOutUser } =
    useAuth();
  const [open, setOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const labels = getAuthLabels(language, jaScriptMode);

  useEffect(() => {
    setImgFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!authReady) {
    return (
      <div
        className={`h-10 w-24 rounded-2xl ${
          darkMode ? 'bg-[#263552]' : 'bg-white/70'
        }`}
        aria-hidden="true"
      />
    );
  }

  if (!user) {
    return (
      <div className="relative">
        <button
          type="button"
          disabled={authBusy}
          onClick={() => {
            clearAuthError();
            void signInWithGoogle();
          }}
          className={`pop-press inline-flex items-center gap-2 px-4 h-10 rounded-2xl text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b7fff] ${
            darkMode
              ? 'bg-white text-[#1e2d45] shadow-[0_4px_0_#94a3b8] hover:bg-slate-100'
              : 'bg-white text-[#1e2d45] shadow-[0_4px_0_#cbdcf2] hover:bg-[#f8fbff]'
          }`}
        >
          <GoogleMark className="w-4 h-4 shrink-0" />
          <span>{labels.login}</span>
        </button>

        {authError && (
          <div
            role="alert"
            className="absolute right-0 mt-3 w-64 rounded-2xl bg-[#ffe3e8] px-3.5 py-2.5 text-xs font-bold text-[#9f1239] shadow-[0_10px_24px_-6px_rgba(159,18,57,0.25)] z-40"
          >
            {authError}
          </div>
        )}
      </div>
    );
  }

  const label = user.displayName || user.email || labels.account;

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`pop-press inline-flex items-center gap-2 pl-2 pr-3 h-10 rounded-2xl text-sm font-extrabold whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b7fff] ${
          darkMode
            ? 'bg-[#283856] text-slate-50 shadow-[0_4px_0_#152033] hover:bg-[#314568]'
            : 'bg-white text-[#1e2d45] shadow-[0_4px_0_#cbdcf2] hover:bg-[#f8fbff]'
        }`}
      >
        {user.photoURL && !imgFailed ? (
          <img
            src={user.photoURL}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-6 h-6 rounded-full object-cover shrink-0"
          />
        ) : (
          <span className="w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0 bg-[#ffbe0b] text-[#3d2800]">
            <UserIcon className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
          </span>
        )}
        <span className="max-w-[120px] truncate">{label}</span>
        <ChevronDown
          className={`w-4 h-4 stroke-[2.5] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute right-0 mt-3 w-64 rounded-3xl p-2.5 shadow-[0_18px_36px_-10px_rgba(15,23,42,0.28)] z-40 space-y-2 ${
            darkMode
              ? 'bg-[#23324d] text-slate-100'
              : 'bg-white text-[#1e2d45]'
          }`}
        >
          <div
            className={`rounded-2xl px-3 py-2.5 ${
              darkMode ? 'bg-[#1a263b]' : 'bg-[#f0f7ff]'
            }`}
          >
            <p className="text-xs font-extrabold truncate">{label}</p>
            {user.email && (
              <p
                className={`text-[11px] font-medium truncate mt-0.5 ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {user.email}
              </p>
            )}
            <p
              className={`text-[11px] font-extrabold mt-1.5 ${
                darkMode ? 'text-[#5ce3b3]' : 'text-[#059669]'
              }`}
            >
              {labels.autoSave}
            </p>
          </div>

          <button
            type="button"
            role="menuitem"
            disabled={authBusy}
            onClick={() => {
              setOpen(false);
              void signOutUser();
            }}
            className={`pop-press w-full flex items-center gap-2 px-3 py-2.5 rounded-2xl text-sm font-extrabold text-left cursor-pointer disabled:opacity-60 ${
              darkMode
                ? 'bg-[#4a2030] text-[#ffb8c6] hover:bg-[#5e293d]'
                : 'bg-[#ffe8ec] text-[#be123c] hover:bg-[#ffd6de]'
            }`}
          >
            <LogOut className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{labels.logout}</span>
          </button>
        </div>
      )}
    </div>
  );
}
