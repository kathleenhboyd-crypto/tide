import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { BackupFile, Entry, Medication, MRSCheckin, Profile, SavedAnswer, Settings } from './types';

interface TideDB extends DBSchema {
  entries: { key: string; value: Entry; indexes: { byDate: string } };
  meds: { key: string; value: Medication };
  mrs: { key: string; value: MRSCheckin };
  answers: { key: string; value: SavedAnswer };
  kv: { key: string; value: unknown };
}

export const DEFAULT_PROFILE: Profile = { units: 'lb', lifeEvents: [], onboarded: false };
export const DEFAULT_SETTINGS: Settings = { theme: 'system', model: 'claude-opus-5-5', customChips: {} };

let dbp: Promise<IDBPDatabase<TideDB>> | null = null;

function db() {
  if (!dbp) {
    dbp = openDB<TideDB>('tide', 1, {
      upgrade(d) {
        const e = d.createObjectStore('entries', { keyPath: 'id' });
        e.createIndex('byDate', 'date');
        d.createObjectStore('meds', { keyPath: 'id' });
        d.createObjectStore('mrs', { keyPath: 'id' });
        d.createObjectStore('answers', { keyPath: 'id' });
        d.createObjectStore('kv');
      },
    });
  }
  return dbp;
}

/** Ask the browser to keep this data even under storage pressure (granted automatically for installed apps on Android). */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) {
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    }
  } catch {
    /* ignore */
  }
  return false;
}

export interface AllData {
  entries: Entry[];
  meds: Medication[];
  mrs: MRSCheckin[];
  answers: SavedAnswer[];
  profile: Profile;
  settings: Settings;
}

export async function loadAll(): Promise<AllData> {
  const d = await db();
  const [entries, meds, mrs, answers, profile, settings] = await Promise.all([
    d.getAll('entries'),
    d.getAll('meds'),
    d.getAll('mrs'),
    d.getAll('answers'),
    d.get('kv', 'profile') as Promise<Profile | undefined>,
    d.get('kv', 'settings') as Promise<Settings | undefined>,
  ]);
  entries.sort((a, b) => (a.date === b.date ? a.at.localeCompare(b.at) : a.date.localeCompare(b.date)));
  return {
    entries,
    meds,
    mrs: mrs.sort((a, b) => a.date.localeCompare(b.date)),
    answers: answers.sort((a, b) => b.at.localeCompare(a.at)),
    profile: { ...DEFAULT_PROFILE, ...(profile ?? {}) },
    settings: { ...DEFAULT_SETTINGS, ...(settings ?? {}) },
  };
}

export async function putEntries(list: Entry[]) {
  const d = await db();
  const tx = d.transaction('entries', 'readwrite');
  await Promise.all([...list.map((e) => tx.store.put(e)), tx.done]);
}
export async function deleteEntries(ids: string[]) {
  const d = await db();
  const tx = d.transaction('entries', 'readwrite');
  await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done]);
}
export async function putMed(m: Medication) {
  await (await db()).put('meds', m);
}
export async function deleteMed(id: string) {
  await (await db()).delete('meds', id);
}
export async function putMRS(m: MRSCheckin) {
  await (await db()).put('mrs', m);
}
export async function putAnswer(a: SavedAnswer) {
  await (await db()).put('answers', a);
}
export async function deleteAnswer(id: string) {
  await (await db()).delete('answers', id);
}
export async function saveProfile(p: Profile) {
  await (await db()).put('kv', p, 'profile');
}
export async function saveSettings(s: Settings) {
  await (await db()).put('kv', s, 'settings');
}

export function makeBackup(data: AllData): BackupFile {
  const { apiKey: _omit, ...settings } = data.settings;
  return {
    app: 'tide',
    version: 1,
    exportedAt: new Date().toISOString(),
    entries: data.entries,
    meds: data.meds,
    profile: data.profile,
    mrs: data.mrs,
    answers: data.answers,
    settings,
  };
}

export function isBackup(x: unknown): x is BackupFile {
  return !!x && typeof x === 'object' && (x as BackupFile).app === 'tide' && Array.isArray((x as BackupFile).entries);
}

/** Replace everything with the contents of a backup file. The API key on this phone is kept. */
export async function restoreBackup(b: BackupFile) {
  const d = await db();
  const current = (await d.get('kv', 'settings')) as Settings | undefined;
  const tx = d.transaction(['entries', 'meds', 'mrs', 'answers', 'kv'], 'readwrite');
  await Promise.all([
    tx.objectStore('entries').clear(),
    tx.objectStore('meds').clear(),
    tx.objectStore('mrs').clear(),
    tx.objectStore('answers').clear(),
  ]);
  await Promise.all([
    ...b.entries.map((e) => tx.objectStore('entries').put(e)),
    ...b.meds.map((m) => tx.objectStore('meds').put(m)),
    ...b.mrs.map((m) => tx.objectStore('mrs').put(m)),
    ...b.answers.map((a) => tx.objectStore('answers').put(a)),
    tx.objectStore('kv').put(b.profile, 'profile'),
    tx.objectStore('kv').put({ ...DEFAULT_SETTINGS, ...b.settings, apiKey: current?.apiKey }, 'settings'),
    tx.done,
  ]);
}

export async function wipeAll() {
  const d = await db();
  const tx = d.transaction(['entries', 'meds', 'mrs', 'answers', 'kv'], 'readwrite');
  await Promise.all([
    tx.objectStore('entries').clear(),
    tx.objectStore('meds').clear(),
    tx.objectStore('mrs').clear(),
    tx.objectStore('answers').clear(),
    tx.objectStore('kv').clear(),
    tx.done,
  ]);
}
