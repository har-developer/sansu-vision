import type { ComponentType } from 'react';
import type { User } from 'firebase/auth';

export interface ToolRuntimeProps {
  /** Called when the user finishes using the tool and wants to return Home. */
  onExitToHome: () => void;
  /** Currently authenticated user, or null for guest mode. */
  user: User | null;
  /** True once Firebase Auth initial session resolution completes. */
  authReady: boolean;
  /** Shared dark mode state controlled by the site or tool settings. */
  darkMode: boolean;
  onDarkModeChange?: (dark: boolean) => void;
}

export interface ToolLocalizedCopy {
  title: string;
  description: string;
  category: string;
  metaSummary: string;
  openLabel: string;
}

export interface ToolDefinition {
  /** Unique route/registry identifier, e.g. 'rittai' */
  id: string;
  /** Default display name shown on Home card */
  title: string;
  /** Short 1-line description */
  description: string;
  /** Quiet category text label (no pill badge) */
  category: string;
  /** Short list of key features separated by middots */
  metaSummary: string;
  /** Accent hex color used solely for subtle card interaction */
  accentHex: string;
  /** Optional localized text lookup keyed by language and Japanese script mode */
  getCopy?: (language: 'ja' | 'en' | 'zh', jaScriptMode: 'hiragana' | 'kanji') => ToolLocalizedCopy;
  /** Main React component mounted when the tool is opened */
  Component: ComponentType<ToolRuntimeProps>;
}
