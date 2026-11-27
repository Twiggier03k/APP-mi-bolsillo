import * as SecureStore from 'expo-secure-store';
import { LocalUser } from './auth-types';
import { derivePasswordDigest, fromHex, randomSalt, toHex } from './password-hash';

const PROFILE_KEY = 'mibolsillo.local-profile.v1';
const SESSION_KEY = 'mibolsillo.local-session.v1';
const ITERATIONS = 120_000;
let temporarySession = false;

type StoredCredential = LocalUser & { password?: string; salt?: string; digest?: string };

async function readCredentials(): Promise<StoredCredential | null> {
  const value = await SecureStore.getItemAsync(PROFILE_KEY);
  if (!value) return null;
  const stored = JSON.parse(value) as StoredCredential;
  if (typeof stored.password !== 'string') return stored;

  // Legacy profiles stored the plaintext password. Replace it with the same
  // salted PBKDF2 verifier used on web, preserving the user's password.
  const salt = randomSalt();
  const migrated: StoredCredential = {
    name: stored.name,
    identifier: stored.identifier,
    avatarUri: stored.avatarUri ?? null,
    salt: toHex(salt),
    digest: derivePasswordDigest(stored.password, salt, ITERATIONS),
  };
  await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(migrated));
  return migrated;
}

function publicUser(credentials: LocalUser): LocalUser {
  return { name: credentials.name, identifier: credentials.identifier, avatarUri: credentials.avatarUri ?? null };
}

async function matchesPassword(credentials: StoredCredential, password: string) {
  if (!credentials.salt || !credentials.digest) return false;
  return derivePasswordDigest(password, fromHex(credentials.salt), ITERATIONS) === credentials.digest;
}

export async function updateLocalProfile(profile: { name: string; avatarUri: string | null }) {
  const credentials = await readCredentials();
  if (!credentials) throw new Error('No se encontró el perfil de este dispositivo.');
  const updated = { ...credentials, name: profile.name.trim(), avatarUri: profile.avatarUri };
  await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(updated));
  return publicUser(updated);
}

async function storeSession(remember: boolean) {
  temporarySession = true;
  if (remember) await SecureStore.setItemAsync(SESSION_KEY, '1');
  else await SecureStore.deleteItemAsync(SESSION_KEY);
}

export async function getLocalAccount() {
  const credentials = await readCredentials();
  return credentials ? publicUser(credentials) : null;
}

export async function restoreLocalSession() {
  const credentials = await readCredentials();
  if (!credentials) return null;
  if (temporarySession || await SecureStore.getItemAsync(SESSION_KEY) === '1') return publicUser(credentials);
  return null;
}

export async function createLocalAccount(name: string, identifier: string, password: string, remember: boolean) {
  if (await readCredentials()) throw new Error('Ya existe un perfil local en este dispositivo. Inicia sesión.');
  const salt = randomSalt();
  const credentials: StoredCredential = {
    name: name.trim(),
    identifier: identifier.trim().toLowerCase(),
    salt: toHex(salt),
    digest: derivePasswordDigest(password, salt, ITERATIONS),
  };
  await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(credentials));
  await storeSession(remember);
  return publicUser(credentials);
}

export async function signInLocalAccount(identifier: string, password: string, remember: boolean) {
  const credentials = await readCredentials();
  if (!credentials || credentials.identifier !== identifier.trim().toLowerCase() || !await matchesPassword(credentials, password)) {
    throw new Error('Usuario o contraseña incorrectos.');
  }
  await storeSession(remember);
  return publicUser(credentials);
}

export async function signOutLocalAccount() {
  temporarySession = false;
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
