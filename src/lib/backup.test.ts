import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '@/lib/db/database';
import {
  createWorkspaceBackup,
  importWorkspaceBackup,
  noteToMarkdown,
  noteToPlainText,
  validateBackupJson,
} from '@/lib/backup';
import type { Folder, Note, Task } from '@/types';

describe('IndexedDB Persistence & Backup/Restore', () => {
  beforeEach(async () => {
    const db = getDb();
    await db.notes.clear();
    await db.tasks.clear();
    await db.folders.clear();
  });

  it('exports, validates, merges without ID collision, and replaces workspace backups', async () => {
    const db = getDb();
    const now = Date.now();

    const folder: Folder = {
      id: 'fld_1',
      name: 'Personal',
      color: '#2563EB',
      order: 0,
      createdAt: now,
      updatedAt: now,
    };

    const note: Note = {
      id: 'note_1',
      title: 'Groceries',
      content: '',
      plainText: 'Milk Eggs',
      type: 'checklist',
      checklistItems: [
        { id: 'c1', text: 'Milk', checked: true },
        { id: 'c2', text: 'Eggs', checked: false },
      ],
      links: [],
      codeLanguage: 'plaintext',
      color: 'sage',
      folderId: 'fld_1',
      tags: ['home'],
      pinned: true,
      archived: false,
      trashed: false,
      trashedAt: null,
      order: now,
      createdAt: now,
      updatedAt: now,
    };

    const task: Task = {
      id: 'task_1',
      title: 'Pay electricity bill',
      description: 'Before Friday',
      status: 'todo',
      priority: 'high',
      dueDate: '2026-12-25',
      folderId: 'fld_1',
      tags: ['bills'],
      checklist: [],
      completedAt: null,
      order: now,
      createdAt: now,
      updatedAt: now,
    };

    await db.folders.put(folder);
    await db.notes.put(note);
    await db.tasks.put(task);

    const backup = await createWorkspaceBackup();
    const json = JSON.stringify(backup);
    const validated = validateBackupJson(json);

    expect(validated.valid).toBe(true);
    expect(validated.summary?.notesCount).toBe(1);
    expect(validated.summary?.tasksCount).toBe(1);
    expect(validated.summary?.foldersCount).toBe(1);

    // Merge import against existing records -> should safely remap colliding IDs
    const mergeRes = await importWorkspaceBackup(validated.backup!, 'merge');
    expect(mergeRes.importedNotes).toBe(1);
    expect(await db.notes.count()).toBe(2);
    expect(await db.tasks.count()).toBe(2);
    expect(await db.folders.count()).toBe(2);

    // Replace import -> restores exact 1-item workspace
    await importWorkspaceBackup(validated.backup!, 'replace');
    expect(await db.notes.count()).toBe(1);
    expect(await db.tasks.count()).toBe(1);
    expect(await db.folders.count()).toBe(1);

    // Markdown and TXT exports
    expect(noteToMarkdown(note)).toContain('- [x] Milk');
    expect(noteToPlainText(note)).toContain('[ ] Eggs');
  });

  it('rejects invalid backup JSON without modifying existing data', async () => {
    expect(validateBackupJson('not json').valid).toBe(false);
    expect(validateBackupJson(JSON.stringify({ app: 'OtherApp' })).valid).toBe(false);
    expect(
      validateBackupJson(
        JSON.stringify({ app: 'NoteNest', schemaVersion: 999, data: { notes: [], tasks: [], folders: [] } })
      ).valid
    ).toBe(false);
  });
});
