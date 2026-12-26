import React, {
  createContext,
  useCallback,
  useContext,
} from 'react';
import type { AppUser } from '../types/tool';

interface AuthContextValue {
  user: AppUser | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Auth connection is currently detached while login UI remains visible.
 * Clicking sign-in/sign-out buttons is intentionally a no-op.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const clearAuthError = useCallback(() => {}, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    return false;
  }, []);

  const signOutUser = useCallback(async (): Promise<void> => {}, []);

  return (
    <AuthContext.Provider
      value={{
        user: null,
        authReady: true,
        authBusy: false,
        authError: null,
        clearAuthError,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
