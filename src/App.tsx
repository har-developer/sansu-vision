import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './components/HomePage';
import { HomeSettingsModal } from './components/HomeSettingsModal';
import { FirstVisitLanguageModal } from './components/FirstVisitLanguageModal';
import { FirstVisitLoginModal } from './components/FirstVisitLoginModal';
import { LoadingOverlay } from './components/LoadingOverlay';
import { TOOL_REGISTRY, getToolById } from './tools/registry';
import { useRittaiStore } from './tools/rittai/hooks/useRittaiStore';
import { RittaiApp } from './tools/rittai/RittaiApp';
import type { AppSettings } from './tools/rittai/types/solid';
import {
  type JaScriptMode,
  type SupportedLanguage,
  markLanguageConfirmed,
  readLanguageConfirmed,
  saveHomeLanguagePreference,
} from './utils/homeLanguageStorage';

type FirstVisitStep = 'none' | 'language' | 'login';

function readToolIdFromHash(): string | null {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return null;
  return getToolById(raw) ? raw : null;
}

function AppShell() {
  const { user, authReady, authBusy } = useAuth();
  const rittaiStore = useRittaiStore(user, authReady);
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [homeSettingsOpen, setHomeSettingsOpen] = useState<boolean>(false);
  const [firstVisitStep, setFirstVisitStep] = useState<FirstVisitStep>('none');
  const [openingTool, setOpeningTool] = useState<boolean>(false);
  const openTimerRef = useRef<number | null>(null);
  const firstVisitCheckedRef = useRef(false);

  const { settings } = rittaiStore;
  const darkMode = settings.darkMode;
  const isGlobalLoading =
    !authReady || authBusy || rittaiStore.cloudLoading || openingTool;

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  // Keep body color and language synced when on Home screen
  useEffect(() => {
    document.documentElement.lang =
      settings.language === 'zh' ? 'zh-CN' : settings.language;
    if (!activeToolId) {
      document.body.style.backgroundColor = darkMode ? '#162133' : '#edf6ff';
    }
  }, [settings.language, darkMode, activeToolId]);

  // Always start on Home on fresh load, then keep URL hash <-> active tool synced for Back/Forward
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const syncFromHash = () => setActiveToolId(readToolIdFromHash());
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  // Visit popup sequence when signed out: language setup (once) -> login prompt (every visit)
  useEffect(() => {
    if (!authReady || firstVisitCheckedRef.current) return;
    firstVisitCheckedRef.current = true;
    if (user) {
      markLanguageConfirmed();
      return;
    }
    if (!readLanguageConfirmed()) {
      setFirstVisitStep('language');
    } else {
      setFirstVisitStep('login');
    }
  }, [authReady, user]);

  // Persist language changes made on Home screen in localStorage
  const handleHomeUpdateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      rittaiStore.updateSettings(patch);
      if (patch.language !== undefined || patch.jaScriptMode !== undefined) {
        saveHomeLanguagePreference({
          language: patch.language ?? settings.language,
          jaScriptMode: patch.jaScriptMode ?? settings.jaScriptMode,
        });
      }
    },
    [rittaiStore, settings.language, settings.jaScriptMode],
  );

  const handleQuickLanguageChange = useCallback(
    (language: SupportedLanguage) => {
      handleHomeUpdateSettings({ language });
    },
    [handleHomeUpdateSettings],
  );

  const handleQuickJaScriptChange = useCallback(
    (jaScriptMode: JaScriptMode) => {
      handleHomeUpdateSettings({ jaScriptMode });
    },
    [handleHomeUpdateSettings],
  );

  const handleConfirmLanguage = useCallback(() => {
    saveHomeLanguagePreference({
      language: settings.language,
      jaScriptMode: settings.jaScriptMode,
    });
    markLanguageConfirmed();
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setActiveToolId(null);
    if (!user) {
      setFirstVisitStep('login');
    } else {
      setFirstVisitStep('none');
    }
  }, [settings.language, settings.jaScriptMode, user]);

  const handleDismissFirstVisitLogin = useCallback(() => {
    setFirstVisitStep('none');
  }, []);

  const handleOpenTool = useCallback((toolId: string) => {
    if (!getToolById(toolId)) return;
    setHomeSettingsOpen(false);
    setOpeningTool(true);
    window.location.hash = `#/${toolId}`;
    setActiveToolId(toolId);
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
    }
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      setOpeningTool(false);
    }, 320);
  }, []);

  const handleExitToHome = useCallback(() => {
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    setActiveToolId(null);
  }, []);

  const loadingOverlay = (
    <LoadingOverlay
      open={isGlobalLoading}
      darkMode={darkMode}
      language={settings.language}
      jaScriptMode={settings.jaScriptMode}
    />
  );

  const firstVisitModals = !isGlobalLoading ? (
    <>
      <FirstVisitLanguageModal
        open={firstVisitStep === 'language'}
        darkMode={darkMode}
        language={settings.language}
        jaScriptMode={settings.jaScriptMode}
        onChangeLanguage={handleQuickLanguageChange}
        onChangeJaScriptMode={handleQuickJaScriptChange}
        onConfirm={handleConfirmLanguage}
      />

      <FirstVisitLoginModal
        open={firstVisitStep === 'login'}
        darkMode={darkMode}
        language={settings.language}
        jaScriptMode={settings.jaScriptMode}
        onDismiss={handleDismissFirstVisitLogin}
      />
    </>
  ) : null;

  const activeTool = activeToolId ? getToolById(activeToolId) : undefined;

  if (activeTool) {
    const toolContent =
      activeTool.id === 'rittai' ? (
        <RittaiApp
          onExitToHome={handleExitToHome}
          user={user}
          authReady={authReady}
          darkMode={darkMode}
          store={rittaiStore}
        />
      ) : (
        <activeTool.Component
          onExitToHome={handleExitToHome}
          user={user}
          authReady={authReady}
          darkMode={darkMode}
          onDarkModeChange={(nextDark) => rittaiStore.updateSettings({ darkMode: nextDark })}
        />
      );

    return (
      <>
        {toolContent}
        {firstVisitModals}
        {loadingOverlay}
      </>
    );
  }

  return (
    <>
      <HomePage
        tools={TOOL_REGISTRY}
        darkMode={darkMode}
        language={settings.language}
        jaScriptMode={settings.jaScriptMode}
        onOpenSettings={() => setHomeSettingsOpen(true)}
        onOpenTool={handleOpenTool}
      />

      <HomeSettingsModal
        open={homeSettingsOpen}
        onClose={() => setHomeSettingsOpen(false)}
        darkMode={darkMode}
        language={settings.language}
        jaScriptMode={settings.jaScriptMode}
        onToggleDarkMode={() => handleHomeUpdateSettings({ darkMode: !darkMode })}
        onChangeLanguage={handleQuickLanguageChange}
        onChangeJaScriptMode={handleQuickJaScriptChange}
        onResetAll={() => {
          rittaiStore.resetAllSettings();
          saveHomeLanguagePreference({ language: 'ja', jaScriptMode: 'hiragana' });
          setHomeSettingsOpen(false);
        }}
      />

      {firstVisitModals}
      {loadingOverlay}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
