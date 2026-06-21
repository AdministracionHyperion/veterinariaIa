/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react';
import { currentFixture } from '../fixtures';

export const AuthProvider = ({ children }: { children: ReactNode }) => children;

export const useAuth = () => {
  const fixture = currentFixture();
  const firebaseUser = {
    uid: fixture.authUser.uid,
    email: fixture.authUser.email,
    displayName: fixture.authUser.nombre,
    getIdToken: async () => 'visual-harness-token',
  };

  return {
    user: fixture.authUser,
    firebaseUser,
    loading: false,
    accessDeniedMessage: null,
    loginWithGoogle: async () => undefined,
    loginWithEmail: async () => undefined,
    registerWithEmail: async () => undefined,
    resetPassword: async () => undefined,
    logout: async () => undefined,
  };
};
