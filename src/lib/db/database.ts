import Dexie, { type Table } from 'dexie';
import type { AppSettings, Folder, Note, Task } from '@/types';
import { DB_NAME, DEFAULT_SETTINGS } from '@/lib/constants';

export class NoteNestDatabase extends Dexie {
  notes!: Table<Note, string>;
  tasks!: Table<Task, string>;
  folders!: Table<Folder, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super(DB_NAME);

    // Schema v1: Indexed fields for fast local queries, filtering, and sorting
    this.version(1).stores({
      notes: 'id, folderId, pinned, archived, trashed, type, order, createdAt, updatedAt, *tags',
      tasks: 'id, status, priority, dueDate, folderId, order, createdAt, updatedAt, *tags',
      folders: 'id, order, name, createdAt',
      settings: 'id',
    });
  }
}

let dbInstance: NoteNestDatabase | null = null;

export function getDb(): NoteNestDatabase {
  if (!dbInstance) {
    dbInstance = new NoteNestDatabase();
  }
  return dbInstance;
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function ensureDefaultSettings(): Promise<AppSettings> {
  const db = getDb();
  const existing = await db.settings.get('app-settings');
  if (existing) return existing;
  const initial: AppSettings = { ...DEFAULT_SETTINGS, updatedAt: Date.now() };
  await db.settings.put(initial);
  return initial;
}

export async function isQuotaError(error: unknown): Promise<boolean> {
  if (!error || typeof error !== 'object') return false;
  const err = error as { name?: string; inner?: { name?: string } };
  return (
    err.name === 'QuotaExceededError' ||
    err.inner?.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED'
  );
}
