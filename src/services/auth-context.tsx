import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getSetting, setSetting } from '@/database';
import { createLocalAccount, getLocalAccount, restoreLocalSession, signInLocalAccount, signOutLocalAccount, updateLocalProfile } from './local-auth';
import { LocalUser } from './auth-types';

type AuthContextValue = {
  account: LocalUser | null;
  isLoading: boolean;
  isSignedIn: boolean;
  setupComplete: boolean;
  createAccount: (name: string, identifier: string, password: string, remember: boolean) => Promise<void>;
  signIn: (identifier: string, password: string, remember: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  completeSetup: () => Promise<void>;
  updateProfile: (profile: { name: string; avatarUri: string | null }) => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);
const SETUP_KEY = 'local_profile_setup_complete';

export function AuthProvider({ children }: PropsWithChildren) {
  const [account, setAccount] = useState<LocalUser | null>(null);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [setupComplete, setSetupComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([restoreLocalSession(), getSetting(SETUP_KEY, 'false')]).then(([restored, complete]) => {
      if (!mounted) return;
      setAccount(restored);
      setIsSignedIn(!!restored);
      setSetupComplete(complete === 'true');
    }).catch(() => {
      if (mounted) {
        setAccount(null);
        setIsSignedIn(false);
      }
    }).finally(() => { if (mounted) setIsLoading(false); });
    return () => { mounted = false; };
  }, []);

  const createAccount = useCallback(async (name: string, identifier: string, password: string, remember: boolean) => {
    const next = await createLocalAccount(name, identifier, password, remember);
    setAccount(next);
    setIsSignedIn(true);
    setSetupComplete(false);
  }, []);
  const signIn = useCallback(async (identifier: string, password: string, remember: boolean) => {
    const next = await signInLocalAccount(identifier, password, remember);
    const complete = await getSetting(SETUP_KEY, 'false');
    setAccount(next);
    setIsSignedIn(true);
    setSetupComplete(complete === 'true');
  }, []);
  const signOut = useCallback(async () => {
    await signOutLocalAccount();
    setAccount(null);
    setIsSignedIn(false);
  }, []);
  const completeSetup = useCallback(async () => {
    await setSetting(SETUP_KEY, 'true');
    setSetupComplete(true);
  }, []);

  const updateProfile = useCallback(async (profile: { name: string; avatarUri: string | null }) => {
    const updated = await updateLocalProfile(profile);
    setAccount(updated);
  }, []);

  const value = useMemo(() => ({ account, isLoading, isSignedIn, setupComplete, createAccount, signIn, signOut, completeSetup, updateProfile }), [account, completeSetup, createAccount, isLoading, isSignedIn, setupComplete, signIn, signOut, updateProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth debe usarse dentro de AuthProvider.');
  return value;
}

export async function hasLocalAccount() {
  return !!await getLocalAccount();
}
