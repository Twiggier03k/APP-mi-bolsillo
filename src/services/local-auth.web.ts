import { LocalUser } from './auth-types';
import { derivePasswordDigest, fromHex, randomSalt, toHex } from './password-hash';

const PROFILE_KEY = 'mibolsillo.local-profile.v1';
const SESSION_KEY = 'mibolsillo.local-session.v1';
const ITERATIONS = 120_000;
let temporarySession = false;
type WebCredential = LocalUser & { salt: string; digest: string };

function readCredentials(): WebCredential | null {
  const value = localStorage.getItem(PROFILE_KEY);
  return value ? JSON.parse(value) as WebCredential : null;
}

function storeSession(remember: boolean) {
  temporarySession = true;
  if (remember) localStorage.setItem(SESSION_KEY, '1');
  else localStorage.removeItem(SESSION_KEY);
}

export async function getLocalAccount() {
  const credentials = readCredentials();
  return credentials ? { name: credentials.name, identifier: credentials.identifier, avatarUri: credentials.avatarUri ?? null } : null;
}

export async function updateLocalProfile(profile: { name: string; avatarUri: string | null }) {
  const credentials = readCredentials();
  if (!credentials) throw new Error('No se encontró el perfil de este dispositivo.');
  const updated: WebCredential = { ...credentials, name: profile.name.trim(), avatarUri: profile.avatarUri };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
  return { name: updated.name, identifier: updated.identifier, avatarUri: updated.avatarUri ?? null };
}

export async function restoreLocalSession() {
  const credentials = readCredentials();
  if (!credentials) return null;
  if (temporarySession || localStorage.getItem(SESSION_KEY) === '1') return { name: credentials.name, identifier: credentials.identifier, avatarUri: credentials.avatarUri ?? null };
  return null;
}

export async function createLocalAccount(name: string, identifier: string, password: string, remember: boolean) {
  if (readCredentials()) throw new Error('Ya existe un perfil local en este navegador. Inicia sesión.');
  const salt = randomSalt();
  const credential: WebCredential = {
    name: name.trim(),
    identifier: identifier.trim().toLowerCase(),
    salt: toHex(salt),
    digest: derivePasswordDigest(password, salt, ITERATIONS),
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(credential));
  storeSession(remember);
  return { name: credential.name, identifier: credential.identifier, avatarUri: null };
}

export async function signInLocalAccount(identifier: string, password: string, remember: boolean) {
  const credentials = readCredentials();
  if (!credentials || credentials.identifier !== identifier.trim().toLowerCase()
    || derivePasswordDigest(password, fromHex(credentials.salt), ITERATIONS) !== credentials.digest) {
    throw new Error('Usuario o contraseña incorrectos.');
  }
  storeSession(remember);
  return { name: credentials.name, identifier: credentials.identifier, avatarUri: credentials.avatarUri ?? null };
}

export async function signOutLocalAccount() {
  temporarySession = false;
  localStorage.removeItem(SESSION_KEY);
}
