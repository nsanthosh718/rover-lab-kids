import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Attempt, Profile, SessionRecord } from '../types';
import { newProfile } from './profile';
import { resumeIfNewContent } from '../engine/story';
import { story } from '../content';

interface RoverDB extends DBSchema {
  kv: { key: string; value: unknown };
  attempts: { key: number; value: Attempt; indexes: { byItem: string; byDay: string } };
  sessions: { key: string; value: SessionRecord; indexes: { byDay: string } };
}

const DB_NAME = 'rover-lab';
let dbp: Promise<IDBPDatabase<RoverDB>> | null = null;

function db() {
  dbp ??= openDB<RoverDB>(DB_NAME, 1, {
    upgrade(d) {
      d.createObjectStore('kv');
      const a = d.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true });
      a.createIndex('byItem', 'itemId');
      a.createIndex('byDay', 'day');
      const s = d.createObjectStore('sessions', { keyPath: 'id' });
      s.createIndex('byDay', 'day');
    },
  });
  return dbp;
}

/** For tests: forget the cached connection. */
export function _resetDbHandle() {
  dbp = null;
}

export async function loadProfile(): Promise<Profile> {
  const p = (await (await db()).get('kv', 'profile')) as Profile | undefined;
  if (!p) return newProfile();
  // Fill any fields added since this profile was saved.
  const base = newProfile();
  return {
    ...base,
    ...p,
    settings: { ...base.settings, ...p.settings },
    levels: { ...base.levels, ...p.levels },
    story: resumeIfNewContent(story, p.story),
  };
}

export async function saveProfile(p: Profile): Promise<void> {
  await (await db()).put('kv', p, 'profile');
}

/** Saves the whole end-of-session result in one transaction so a crash can't half-save it. */
export async function commitSession(p: Profile, session: SessionRecord, attempts: Attempt[]): Promise<void> {
  const tx = (await db()).transaction(['kv', 'attempts', 'sessions'], 'readwrite');
  await Promise.all([
    tx.objectStore('kv').put(p, 'profile'),
    tx.objectStore('sessions').put(session),
    ...attempts.map((a) => tx.objectStore('attempts').add(a)),
    tx.done,
  ]);
}

export async function listSessions(): Promise<SessionRecord[]> {
  const all = await (await db()).getAll('sessions');
  return all.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}

export async function listAttempts(): Promise<Attempt[]> {
  return (await db()).getAll('attempts');
}

export interface BackupFile {
  app: 'rover-lab';
  exportedAt: string;
  profile: Profile;
  sessions: SessionRecord[];
  attempts: Attempt[];
  customItems: unknown[];
}

export async function getCustomItems(): Promise<unknown[]> {
  return ((await (await db()).get('kv', 'customItems')) as unknown[] | undefined) ?? [];
}

export async function setCustomItems(items: unknown[]): Promise<void> {
  await (await db()).put('kv', items, 'customItems');
}

export async function exportAll(): Promise<BackupFile> {
  return {
    app: 'rover-lab',
    exportedAt: new Date().toISOString(),
    profile: await loadProfile(),
    sessions: await listSessions(),
    attempts: await listAttempts(),
    customItems: await getCustomItems(),
  };
}

export async function importAll(data: BackupFile): Promise<void> {
  if (data?.app !== 'rover-lab' || !data.profile) throw new Error('This is not a Rover Lab backup file.');
  const tx = (await db()).transaction(['kv', 'attempts', 'sessions'], 'readwrite');
  await Promise.all([tx.objectStore('attempts').clear(), tx.objectStore('sessions').clear()]);
  await Promise.all([
    tx.objectStore('kv').put(data.profile, 'profile'),
    tx.objectStore('kv').put(data.customItems ?? [], 'customItems'),
    ...data.sessions.map((s) => tx.objectStore('sessions').put(s)),
    ...data.attempts.map(({ id: _id, ...a }) => tx.objectStore('attempts').add(a as Attempt)),
    tx.done,
  ]);
}

export async function wipeAll(): Promise<void> {
  const tx = (await db()).transaction(['kv', 'attempts', 'sessions'], 'readwrite');
  await Promise.all([
    tx.objectStore('kv').clear(),
    tx.objectStore('attempts').clear(),
    tx.objectStore('sessions').clear(),
    tx.done,
  ]);
}
