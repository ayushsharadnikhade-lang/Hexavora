import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { apiUrl } from '../config/api';

export type AccessRole = 'developer' | 'tester';

export interface AccessSession {
  role: AccessRole;
  label: string;
  exp: number;
}

interface UnlockResult {
  ok: boolean;
  error?: string;
  retryAfterSec?: number;
  attemptsRemaining?: number;
}

interface AccessContextValue {
  ready: boolean;
  configured: boolean;
  envLocked: boolean;
  session: AccessSession | null;
  accessRole: AccessRole | null;
  isDeveloper: boolean;
  isTester: boolean;
  hasDevSectionAccess: boolean;
  /** Bearer token held strictly in JS memory (never written to localStorage/sessionStorage). */
  getAuthHeader: () => Record<string, string>;
  refreshStatus: () => Promise<void>;
  unlock: (key: string) => Promise<UnlockResult>;
  setupKeys: (developerKey: string, testerKey: string) => Promise<UnlockResult>;
  lock: () => Promise<void>;
}

const AccessContext = createContext<AccessContextValue | null>(null);

export function AccessProvider({ children }: { children: ReactNode }) {
  const tokenRef = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [envLocked, setEnvLocked] = useState(false);
  const [session, setSession] = useState<AccessSession | null>(null);

  const getAuthHeader = useCallback((): Record<string, string> => {
    const token = tokenRef.current;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/access/status'), {
        method: 'GET',
        headers: {
          ...getAuthHeader(),
        },
        cache: 'no-store',
      });
      if (!res.ok) {
        setReady(true);
        return;
      }
      const data = (await res.json()) as {
        configured?: boolean;
        envLocked?: boolean;
        session?: AccessSession | null;
      };
      setConfigured(Boolean(data.configured));
      setEnvLocked(Boolean(data.envLocked));
      if (data.session && (data.session.role === 'developer' || data.session.role === 'tester')) {
        setSession(data.session);
      } else {
        tokenRef.current = null;
        setSession(null);
      }
    } catch {
      // Keep locked fail-closed if server cannot be reached.
      tokenRef.current = null;
      setSession(null);
    } finally {
      setReady(true);
    }
  }, [getAuthHeader]);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  // Automatically clear session once token expires.
  useEffect(() => {
    if (!session) return;
    const msRemaining = session.exp * 1000 - Date.now();
    if (msRemaining <= 0) {
      tokenRef.current = null;
      setSession(null);
      return;
    }
    const timer = window.setTimeout(() => {
      tokenRef.current = null;
      setSession(null);
    }, Math.min(msRemaining, 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [session]);

  const unlock = useCallback(async (key: string): Promise<UnlockResult> => {
    try {
      const res = await fetch(apiUrl('/api/access/unlock'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ key }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        session?: AccessSession;
        error?: string;
        code?: string;
        retryAfterSec?: number;
        attemptsRemaining?: number;
      };
      if (res.status === 409 && data.code === 'NOT_CONFIGURED') {
        setConfigured(false);
        return { ok: false, error: data.error || 'Access keys are not configured yet.' };
      }
      if (!res.ok || !data.token || !data.session) {
        return {
          ok: false,
          error: data.error || 'Invalid access key.',
          retryAfterSec: typeof data.retryAfterSec === 'number' ? data.retryAfterSec : undefined,
          attemptsRemaining:
            typeof data.attemptsRemaining === 'number' ? data.attemptsRemaining : undefined,
        };
      }
      tokenRef.current = data.token;
      setSession(data.session);
      setConfigured(true);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not reach the verification server. Please try again.' };
    }
  }, []);

  const setupKeys = useCallback(
    async (developerKey: string, testerKey: string): Promise<UnlockResult> => {
      try {
        const res = await fetch(apiUrl('/api/access/setup'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({ developerKey, testerKey }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          session?: AccessSession;
          configured?: boolean;
          envLocked?: boolean;
          error?: string;
          retryAfterSec?: number;
        };
        if (!res.ok || !data.token || !data.session) {
          return {
            ok: false,
            error: data.error || 'Could not save access keys.',
            retryAfterSec: typeof data.retryAfterSec === 'number' ? data.retryAfterSec : undefined,
          };
        }
        tokenRef.current = data.token;
        setSession(data.session);
        setConfigured(true);
        setEnvLocked(Boolean(data.envLocked));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not reach the verification server. Please try again.' };
      }
    },
    []
  );

  const lock = useCallback(async () => {
    const authHeaders = getAuthHeader();
    tokenRef.current = null;
    setSession(null);
    try {
      await fetch(apiUrl('/api/access/logout'), {
        method: 'POST',
        headers: authHeaders,
        cache: 'no-store',
      });
    } catch {
      // Local memory session is already cleared.
    }
  }, [getAuthHeader]);

  const accessRole = session?.role ?? null;
  const isDeveloper = accessRole === 'developer';
  const isTester = accessRole === 'tester';
  const hasDevSectionAccess = isDeveloper || isTester;

  return (
    <AccessContext.Provider
      value={{
        ready,
        configured,
        envLocked,
        session,
        accessRole,
        isDeveloper,
        isTester,
        hasDevSectionAccess,
        getAuthHeader,
        refreshStatus,
        unlock,
        setupKeys,
        lock,
      }}
    >
      {children}
    </AccessContext.Provider>
  );
}

export function useAccess() {
  const ctx = useContext(AccessContext);
  if (!ctx) {
    throw new Error('useAccess must be used inside AccessProvider');
  }
  return ctx;
}
