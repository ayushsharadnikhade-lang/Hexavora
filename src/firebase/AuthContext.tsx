import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, PRIMARY_ADMIN_EMAIL } from './config';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  roleChecking: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [roleChecking, setRoleChecking] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    let authSeq = 0;

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      const seq = ++authSeq;
      if (!mounted) return;

      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setIsAdmin(false);
        setRoleChecking(false);
        setAuthReady(true);
        return;
      }

      const emailLower = nextUser.email?.toLowerCase() ?? '';
      if (nextUser.emailVerified && emailLower === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
        setIsAdmin(true);
        setRoleChecking(false);
        setAuthReady(true);
        return;
      }

      if (!nextUser.emailVerified) {
        setIsAdmin(false);
        setRoleChecking(false);
        setAuthReady(true);
        return;
      }

      setRoleChecking(true);
      const path = `admins/${nextUser.uid}`;
      try {
        const snap = await getDoc(doc(db, 'admins', nextUser.uid));
        if (!mounted || seq !== authSeq) return;
        setIsAdmin(snap.exists());
      } catch (err) {
        if (!mounted || seq !== authSeq) return;
        // Non-admins querying their own missing doc return false cleanly
        try {
          handleFirestoreError(err, OperationType.GET, path);
        } catch {
          if (!mounted || seq !== authSeq) return;
          setIsAdmin(false);
        }
      } finally {
        if (mounted && seq === authSeq) {
          setRoleChecking(false);
          setAuthReady(true);
        }
      }
    });

    return () => {
      mounted = false;
      authSeq += 1;
      unsub();
    };
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      if (/popup-closed-by-user/i.test(msg)) return;
      setAuthError('Could not complete Google Sign-In. Please allow popups and try again.');
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch {
      setAuthError('Could not sign out right now.');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        roleChecking,
        authError,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
