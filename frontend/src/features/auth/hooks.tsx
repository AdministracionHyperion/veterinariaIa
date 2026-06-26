import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
} from 'firebase/auth';
import { auth, googleProvider } from '../../lib/firebase';
import { setAuthErrorHandler, requestFreshIdToken } from '../../lib/apiClient';
import { isAxiosError } from 'axios';
import { obtenerMe } from '../tenant/api';
import { meQueryKey, meQueryKeyRoot } from '../tenant/queryKeys';
import { displayUserLabel } from '../../lib/displayUser';
import type { Veterinario } from '../../types';

interface AuthContextType {
  user: Veterinario | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  accessDeniedMessage: string | null;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MSG_DENEGADO = 'Tu cuenta no tiene acceso a Vethos AI. Contacta al administrador.';
const MSG_NO_VERIFICABLE =
  'No pudimos verificar tu acceso en este momento. Intenta de nuevo mas tarde o contacta al administrador.';
const MSG_EMAIL_NO_VERIFICADO =
  'Debes verificar tu correo electronico antes de operar en Vethos. Te enviamos un nuevo enlace de verificacion.';
const MSG_INACTIVIDAD = 'Sesion cerrada por inactividad.';
const SESSION_INACTIVITY_MS = (() => {
  const hours = Number(import.meta.env.VITE_SESSION_INACTIVITY_HOURS ?? 8);
  const safeHours = Number.isFinite(hours) && hours > 0 ? hours : 8;
  return safeHours * 60 * 60 * 1000;
})();

const mapMeToVeterinario = (me: Awaited<ReturnType<typeof obtenerMe>>): Veterinario => ({
  uid: me.uid,
  nombre: displayUserLabel({ nombre: me.nombre, email: me.email }),
  email: me.email ?? '',
  foto: me.foto ?? undefined,
  telefono: me.telefono ?? undefined,
  whatsapp: me.whatsapp ?? undefined,
  ciudad: me.ciudad ?? undefined,
  sede: me.sede ?? undefined,
  veterinaria: me.veterinaria ?? undefined,
  matriculaProfesional: me.matriculaProfesional ?? undefined,
  firmaProfesional: me.firmaProfesional ?? undefined,
  firmaTexto: me.firmaTexto ?? undefined,
  creadoEn: new Date(),
});

const apiErrorMessage = (error: unknown): string | null => {
  if (!isAxiosError(error)) return null;
  const raw = error.response?.data?.message;
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0];
  return null;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const previousUidRef = useRef<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<Veterinario | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDeniedMessage, setAccessDeniedMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fUser) => {
      setLoading(true);
      setAccessDeniedMessage(null);

      if (!fUser) {
        previousUidRef.current = null;
        queryClient.removeQueries({ queryKey: meQueryKeyRoot });
        setFirebaseUser(null);
        setUser(null);
        setLoading(false);
        return;
      }

      const uidChanged = previousUidRef.current !== fUser.uid;
      previousUidRef.current = fUser.uid;

      if (fUser.email && fUser.emailVerified === false) {
        try {
          await sendEmailVerification(fUser);
        } catch {
          /* Firebase puede limitar reenvios; el bloqueo operativo se mantiene. */
        }
        setAccessDeniedMessage(MSG_EMAIL_NO_VERIFICADO);
        await signOut(auth);
        setFirebaseUser(null);
        setUser(null);
        setLoading(false);
        return;
      }

      if (uidChanged) {
        setUser(null);
        requestFreshIdToken();
        await fUser.getIdToken(true);
        queryClient.removeQueries({ queryKey: meQueryKeyRoot });
      }

      setFirebaseUser(fUser);

      try {
        const me = await obtenerMe();
        queryClient.setQueryData(meQueryKey(me.uid), me);
        setUser(mapMeToVeterinario(me));
        setLoading(false);
      } catch (error) {
        console.error('Error cargando perfil via /v1/me:', error);
        const status = isAxiosError(error) ? error.response?.status : undefined;
        setAccessDeniedMessage(
          status === 403
            ? apiErrorMessage(error) ?? MSG_DENEGADO
            : apiErrorMessage(error) ?? MSG_NO_VERIFICABLE,
        );
        await signOut(auth);
        setFirebaseUser(null);
        setUser(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [queryClient]);

  useEffect(() => {
    setAuthErrorHandler((detail) => {
      if (detail.status === 401) {
        void signOut(auth);
      }
    });
    return () => setAuthErrorHandler(null);
  }, []);

  const refreshMeAfterSignIn = async (fUser: FirebaseUser) => {
    requestFreshIdToken();
    await fUser.getIdToken(true);
    await queryClient.invalidateQueries({ queryKey: meQueryKeyRoot });
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    setAccessDeniedMessage(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await refreshMeAfterSignIn(cred.user);
    } catch (error) {
      console.error('Error logging in with Google:', error);
      setLoading(false);
      throw error;
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setLoading(true);
    setAccessDeniedMessage(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await refreshMeAfterSignIn(cred.user);
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const registerWithEmail = async (email: string, password: string) => {
    setLoading(true);
    setAccessDeniedMessage(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (cred.user && !cred.user.emailVerified) {
        await sendEmailVerification(cred.user);
      }
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      queryClient.removeQueries({ queryKey: meQueryKeyRoot });
      setUser(null);
      setFirebaseUser(null);
      await signOut(auth);
    } catch (error) {
      console.error('Error logging out:', error);
      setLoading(false);
      throw error;
    }
  }, [queryClient]);

  useEffect(() => {
    if (!firebaseUser || !user) return undefined;
    let timer: ReturnType<typeof window.setTimeout>;
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setAccessDeniedMessage(MSG_INACTIVIDAD);
        void logout();
      }, SESSION_INACTIVITY_MS);
    };
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'] as const;
    events.forEach((event) => window.addEventListener(event, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      window.clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [firebaseUser, logout, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        loading,
        accessDeniedMessage,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
};
