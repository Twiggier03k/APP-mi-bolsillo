import * as SecureStore from 'expo-secure-store';
import { LocalCredential, LocalUser } from './auth-types';

const PROFILE_KEY = 'mibolsillo.local-profile.v1';
const SESSION_KEY = 'mibolsillo.local-session.v1';
let temporarySession = false;

async function readCredentials() {
  const value = await SecureStore.getItemAsync(PROFILE_KEY);
  return value ? JSON.parse(value) as LocalCredential : null;
}

function publicUser(credentials: LocalCredential): LocalUser {
  return { name: credentials.name, identifier: credentials.identifier, avatarUri: credentials.avatarUri ?? null };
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
  const credentials = { name: name.trim(), identifier: identifier.trim().toLowerCase(), password };
  await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(credentials));
  await storeSession(remember);
  return publicUser(credentials);
}

export async function signInLocalAccount(identifier: string, password: string, remember: boolean) {
  const credentials = await readCredentials();
  if (!credentials || credentials.identifier !== identifier.trim().toLowerCase() || credentials.password !== password) {
    throw new Error('Usuario o contraseña incorrectos.');
  }
  await storeSession(remember);
  return publicUser(credentials);
}

export async function signOutLocalAccount() {
  temporarySession = false;
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
