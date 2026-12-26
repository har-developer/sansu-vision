export type SupportedLanguage = 'ja' | 'en' | 'zh';
export type JaScriptMode = 'hiragana' | 'kanji';

export interface HomeLanguagePreference {
  language: SupportedLanguage;
  jaScriptMode: JaScriptMode;
}

const LEGACY_KEYS = [
  'sansu_vision_home_language_v1',
  'sansu_vision_lang_confirmed_v1',
  'sansu_vision_visited_v1',
  'sansu_vision_home_language_v2',
  'sansu_vision_lang_confirmed_v2',
  'sansu_vision_visited_v2',
  'sansu_vision_home_language_v3',
  'sansu_vision_lang_confirmed_v3',
  'sansu_vision_visited_v3',
  'sansu_vision_home_language_v4',
  'sansu_vision_lang_confirmed_v4',
  'sansu_vision_visited_v4',
  'sansu_vision_visited_v5',
  'sansu_vision_home_language_v5',
  'sansu_vision_lang_confirmed_v5',
];

const HOME_LANGUAGE_KEY = 'sansu_vision_home_language_v6';
const LANG_CONFIRMED_KEY = 'sansu_vision_lang_confirmed_v6';

// Clean up legacy and obsolete visited flags
try {
  for (const key of LEGACY_KEYS) {
    window.localStorage.removeItem(key);
  }
} catch {
  // ignore storage restrictions
}

function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return value === 'ja' || value === 'en' || value === 'zh';
}

function isJaScriptMode(value: unknown): value is JaScriptMode {
  return value === 'hiragana' || value === 'kanji';
}

export function readHomeLanguagePreference(): HomeLanguagePreference | null {
  try {
    const raw = window.localStorage.getItem(HOME_LANGUAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const record = parsed as Record<string, unknown>;
    if (!isSupportedLanguage(record.language) || !isJaScriptMode(record.jaScriptMode)) {
      return null;
    }
    return {
      language: record.language,
      jaScriptMode: record.jaScriptMode,
    };
  } catch {
    return null;
  }
}

export function saveHomeLanguagePreference(pref: HomeLanguagePreference): void {
  try {
    window.localStorage.setItem(
      HOME_LANGUAGE_KEY,
      JSON.stringify({
        language: pref.language,
        jaScriptMode: pref.jaScriptMode,
      }),
    );
  } catch {
    // ignore storage restrictions
  }
}

export function readLanguageConfirmed(): boolean {
  try {
    return window.localStorage.getItem(LANG_CONFIRMED_KEY) === '1';
  } catch {
    return true;
  }
}

export function markLanguageConfirmed(): void {
  try {
    window.localStorage.setItem(LANG_CONFIRMED_KEY, '1');
  } catch {
    // ignore storage restrictions
  }
}
