import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, User } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import type { AppUser } from '../types';

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  authError: string | null;
  firebaseReady: boolean;
  signInWithGoogle: () => Promise<void>;
  signInDemo: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_USER_STORAGE_KEY = 'mumble_ai_demo_user_active';

const DEMO_USER: AppUser = {
  uid: 'demo-student',
  displayName: 'Demo Student',
  email: 'student@mumble.ai',
  photoURL: null,
  isDemo: true,
};

function mapFirebaseUser(u: User): AppUser {
  return {
    uid: u.uid,
    displayName: u.displayName || 'Mumble Student',
    email: u.email || '',
    photoURL: u.photoURL,
    isDemo: false,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          const mapped = mapFirebaseUser(fbUser);
          setUser(mapped);
          localStorage.removeItem(DEMO_USER_STORAGE_KEY);
          if (db) {
            try {
              await setDoc(
                doc(db, 'users', fbUser.uid),
                {
                  name: mapped.displayName,
                  email: mapped.email,
                  createdAt: serverTimestamp(),
                },
                { merge: true }
              );
            } catch {
              // Non-blocking profile sync
            }
          }
        } else if (localStorage.getItem(DEMO_USER_STORAGE_KEY) === 'true') {
          setUser(DEMO_USER);
        } else {
          setUser(null);
        }
        setLoading(false);
      });
      return unsub;
    }

    // Without Firebase env configured, auto-resume demo session if active
    if (localStorage.getItem(DEMO_USER_STORAGE_KEY) === 'true') {
      setUser(DEMO_USER);
    }
    setLoading(false);
    return undefined;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setAuthError(
        'Firebase config is not set in web/.env. Use Demo Mode below or add your VITE_FIREBASE_* keys.'
      );
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError((err as Error).message || 'Google Sign-In failed.');
    }
  };

  const signInDemo = () => {
    setAuthError(null);
    localStorage.setItem(DEMO_USER_STORAGE_KEY, 'true');
    setUser(DEMO_USER);
  };

  const signOut = async () => {
    localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    if (auth?.currentUser) {
      await fbSignOut(auth);
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        firebaseReady: isFirebaseConfigured,
        signInWithGoogle,
        signInDemo,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
