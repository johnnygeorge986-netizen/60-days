import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, getFirebaseAuthErrorMessage, testConnection } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signInWithGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (displayName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  changeDisplayName: (name: string) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      throw new Error(getFirebaseAuthErrorMessage(err));
    }
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      throw new Error(getFirebaseAuthErrorMessage(err));
    }
  }, []);

  const registerEmail = useCallback(async (displayName: string, email: string, password: string) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 80) });
      }
      sendEmailVerification(cred.user).catch(() => undefined);
    } catch (err) {
      throw new Error(getFirebaseAuthErrorMessage(err));
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const changePassword = useCallback(async (newPassword: string) => {
    if (!auth.currentUser) throw new Error('Utilisateur non connecté.');
    try {
      await updatePassword(auth.currentUser, newPassword);
    } catch (err) {
      throw new Error(getFirebaseAuthErrorMessage(err));
    }
  }, []);

  const changeDisplayName = useCallback(async (name: string) => {
    if (!auth.currentUser) throw new Error('Utilisateur non connecté.');
    try {
      await updateProfile(auth.currentUser, { displayName: name.trim().slice(0, 80) });
      setUser({ ...auth.currentUser } as User);
    } catch (err) {
      throw new Error(getFirebaseAuthErrorMessage(err));
    }
  }, []);

  const sendResetEmail = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(getFirebaseAuthErrorMessage(err));
    }
  }, []);

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      throw new Error(getFirebaseAuthErrorMessage(err));
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        signInWithGoogle,
        signInEmail,
        registerEmail,
        logout,
        changePassword,
        changeDisplayName,
        sendResetEmail,
        resendVerification,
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
