import { LocalUser } from './auth-types';

const PROFILE_KEY = 'mibolsillo.local-profile.v1';
const SESSION_KEY = 'mibolsillo.local-session.v1';
let temporarySession = false;
type WebCredential = LocalUser & { salt: string; digest: string };

function readCredentials(): WebCredential | null {
  const value = localStorage.getItem(PROFILE_KEY);
  return value ? JSON.parse(value) as WebCredential : null;
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
}

async function passwordDigest(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const digest = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new Uint8Array(salt).buffer, iterations: 120_000, hash: 'SHA-256' }, key, 256);
  return hex(new Uint8Array(digest));
}

function saltBytes(value: string) {
  return new Uint8Array(value.match(/.{2}/g)?.map(pair => parseInt(pair, 16)) ?? []);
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
  const updated = { ...credentials, name: profile.name.trim(), avatarUri: profile.avatarUri };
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
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const credential: WebCredential = {
    name: name.trim(),
    identifier: identifier.trim().toLowerCase(),
    salt: hex(salt),
    digest: await passwordDigest(password, salt),
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(credential));
  storeSession(remember);
  return { name: credential.name, identifier: credential.identifier, avatarUri: null };
}

export async function signInLocalAccount(identifier: string, password: string, remember: boolean) {
  const credentials = readCredentials();
  if (!credentials || credentials.identifier !== identifier.trim().toLowerCase()
    || credentials.digest !== await passwordDigest(password, saltBytes(credentials.salt))) {
    throw new Error('Usuario o contraseña incorrectos.');
  }
  storeSession(remember);
  return { name: credentials.name, identifier: credentials.identifier, avatarUri: credentials.avatarUri ?? null };
}

export async function signOutLocalAccount() {
  temporarySession = false;
  localStorage.removeItem(SESSION_KEY);
}
