import type { AppSettings, Folder, Note, NoteColor, NoteType, Task, TaskPriority, TaskStatus, WorkspaceBackup } from '@/types';
import { BACKUP_SCHEMA_VERSION, DEFAULT_SETTINGS } from '@/lib/constants';
import { createId, getDb } from '@/lib/db/database';
import { htmlToPlainText, isSafeUrl, sanitizeHtml } from '@/lib/sanitize';

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  backup?: WorkspaceBackup;
  summary?: {
    schemaVersion: number;
    exportedAt: string;
    notesCount: number;
    tasksCount: number;
    foldersCount: number;
  };
}

const VALID_NOTE_TYPES = new Set<NoteType>([
  'text',
  'rich',
  'checklist',
  'tasklist',
  'link',
  'code',
]);

const VALID_NOTE_COLORS = new Set<NoteColor>([
  'default',
  'sand',
  'sage',
  'sky',
  'lavender',
  'rose',
  'peach',
]);

const VALID_TASK_STATUS = new Set<TaskStatus>(['todo', 'in_progress', 'completed']);
const VALID_TASK_PRIORITY = new Set<TaskPriority>(['low', 'normal', 'high', 'urgent']);

export async function createWorkspaceBackup(): Promise<WorkspaceBackup> {
  const db = getDb();
  const [notes, tasks, folders, settings] = await Promise.all([
    db.notes.toArray(),
    db.tasks.toArray(),
    db.folders.toArray(),
    db.settings.get('app-settings'),
  ]);

  return {
    app: 'NoteNest',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      notes,
      tasks,
      folders,
      settings: settings ?? DEFAULT_SETTINGS,
    },
  };
}

function sanitizeImportedNote(raw: Record<string, unknown>): Note {
  const now = Date.now();
  const type: NoteType =
    typeof raw.type === 'string' && VALID_NOTE_TYPES.has(raw.type as NoteType)
      ? (raw.type as NoteType)
      : 'text';
  const color: NoteColor =
    typeof raw.color === 'string' && VALID_NOTE_COLORS.has(raw.color as NoteColor)
      ? (raw.color as NoteColor)
      : 'default';
  const rawContent = typeof raw.content === 'string' ? raw.content : '';
  const content = type === 'rich' ? sanitizeHtml(rawContent) : rawContent;

  const checklistItems = Array.isArray(raw.checklistItems)
    ? raw.checklistItems
        .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
        .map((item) => ({
          id: typeof item.id === 'string' && item.id ? item.id : createId('chk'),
          text: typeof item.text === 'string' ? item.text : '',
          checked: Boolean(item.checked),
        }))
    : [];

  const links = Array.isArray(raw.links)
    ? raw.links
        .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === 'object'))
        .map((link) => ({
          id: typeof link.id === 'string' && link.id ? link.id : createId('lnk'),
          url: typeof link.url === 'string' ? link.url.trim() : '',
          title: typeof link.title === 'string' ? link.title : '',
        }))
        .filter((l) => isSafeUrl(l.url))
    : [];

  const plainParts = [
    type === 'rich' ? htmlToPlainText(content) : content,
    ...checklistItems.map((c) => c.text),
    ...links.map((l) => `${l.title} ${l.url}`),
  ].filter(Boolean);

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : createId('note'),
    title: typeof raw.title === 'string' ? raw.title.slice(0, 300) : '',
    content,
    plainText: plainParts.join(' ').trim(),
    type,
    checklistItems,
    links,
    codeLanguage: typeof raw.codeLanguage === 'string' ? raw.codeLanguage : 'plaintext',
    color,
    folderId: typeof raw.folderId === 'string' ? raw.folderId : null,
    tags: Array.isArray(raw.tags)
      ? raw.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      : [],
    pinned: Boolean(raw.pinned),
    archived: Boolean(raw.archived),
    trashed: Boolean(raw.trashed),
    trashedAt: typeof raw.trashedAt === 'number' ? raw.trashedAt : null,
    order: typeof raw.order === 'number' ? raw.order : now,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : now,
  };
}

function sanitizeImportedTask(raw: Record<string, unknown>): Task {
  const now = Date.now();
  const status: TaskStatus =
    typeof raw.status === 'string' && VALID_TASK_STATUS.has(raw.status as TaskStatus)
      ? (raw.status as TaskStatus)
      : 'todo';
  const priority: TaskPriority =
    typeof raw.priority === 'string' && VALID_TASK_PRIORITY.has(raw.priority as TaskPriority)
      ? (raw.priority as TaskPriority)
      : 'normal';

  const checklist = Array.isArray(raw.checklist)
    ? raw.checklist
        .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
        .map((item) => ({
          id: typeof item.id === 'string' && item.id ? item.id : createId('tchk'),
          text: typeof item.text === 'string' ? item.text : '',
          checked: Boolean(item.checked),
        }))
    : [];

  const dueDate =
    typeof raw.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dueDate)
      ? raw.dueDate
      : null;

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : createId('task'),
    title: typeof raw.title === 'string' ? raw.title.slice(0, 300) : 'Untitled Task',
    description: typeof raw.description === 'string' ? raw.description : '',
    status,
    priority,
    dueDate,
    folderId: typeof raw.folderId === 'string' ? raw.folderId : null,
    tags: Array.isArray(raw.tags)
      ? raw.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      : [],
    checklist,
    completedAt: typeof raw.completedAt === 'number' ? raw.completedAt : null,
    order: typeof raw.order === 'number' ? raw.order : now,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : now,
  };
}

function sanitizeImportedFolder(raw: Record<string, unknown>, index: number): Folder {
  const now = Date.now();
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : createId('fld'),
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 80) : `Folder ${index + 1}`,
    color: typeof raw.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#2563EB',
    order: typeof raw.order === 'number' ? raw.order : index,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : now,
  };
}

export function validateBackupJson(jsonText: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { valid: false, error: 'File is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'Backup file format is invalid.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'NoteNest') {
    return { valid: false, error: 'This file does not appear to be a NoteNest backup.' };
  }

  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > BACKUP_SCHEMA_VERSION) {
    return {
      valid: false,
      error: `Unsupported backup version (${String(obj.schemaVersion)}). Please update NoteNest first.`,
    };
  }

  if (!obj.data || typeof obj.data !== 'object') {
    return { valid: false, error: 'Backup data section is missing.' };
  }

  const data = obj.data as Record<string, unknown>;
  if (!Array.isArray(data.notes) || !Array.isArray(data.tasks) || !Array.isArray(data.folders)) {
    return { valid: false, error: 'Backup must include notes, tasks, and folders arrays.' };
  }

  const notes = data.notes
    .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === 'object'))
    .map(sanitizeImportedNote);
  const tasks = data.tasks
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
    .map(sanitizeImportedTask);
  const folders = data.folders
    .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === 'object'))
    .map((f, idx) => sanitizeImportedFolder(f, idx));

  const backup: WorkspaceBackup = {
    app: 'NoteNest',
    schemaVersion: obj.schemaVersion,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    data: {
      notes,
      tasks,
      folders,
      settings:
        data.settings && typeof data.settings === 'object'
          ? (data.settings as Partial<AppSettings>)
          : undefined,
    },
  };

  return {
    valid: true,
    backup,
    summary: {
      schemaVersion: backup.schemaVersion,
      exportedAt: backup.exportedAt,
      notesCount: notes.length,
      tasksCount: tasks.length,
      foldersCount: folders.length,
    },
  };
}

export async function importWorkspaceBackup(
  backup: WorkspaceBackup,
  mode: 'merge' | 'replace'
): Promise<{ importedNotes: number; importedTasks: number; importedFolders: number }> {
  const db = getDb();

  if (mode === 'replace') {
    await db.transaction('rw', db.notes, db.tasks, db.folders, db.settings, async () => {
      await db.notes.clear();
      await db.tasks.clear();
      await db.folders.clear();

      if (backup.data.folders.length > 0) {
        await db.folders.bulkPut(backup.data.folders);
      }
      if (backup.data.notes.length > 0) {
        await db.notes.bulkPut(backup.data.notes);
      }
      if (backup.data.tasks.length > 0) {
        await db.tasks.bulkPut(backup.data.tasks);
      }
      if (backup.data.settings) {
        const current = (await db.settings.get('app-settings')) ?? DEFAULT_SETTINGS;
        await db.settings.put({
          ...current,
          ...backup.data.settings,
          id: 'app-settings',
          updatedAt: Date.now(),
        });
      }
    });

    return {
      importedNotes: backup.data.notes.length,
      importedTasks: backup.data.tasks.length,
      importedFolders: backup.data.folders.length,
    };
  }

  // Merge mode: remap colliding IDs safely so existing records are never overwritten
  const [existingNoteIds, existingTaskIds, existingFolderIds] = await Promise.all([
    db.notes.toCollection().primaryKeys(),
    db.tasks.toCollection().primaryKeys(),
    db.folders.toCollection().primaryKeys(),
  ]);

  const noteIdSet = new Set(existingNoteIds);
  const taskIdSet = new Set(existingTaskIds);
  const folderIdSet = new Set(existingFolderIds);

  const folderIdMap = new Map<string, string>();
  const foldersToInsert: Folder[] = backup.data.folders.map((folder) => {
    const newId = folderIdSet.has(folder.id) ? createId('fld') : folder.id;
    folderIdMap.set(folder.id, newId);
    folderIdSet.add(newId);
    return { ...folder, id: newId };
  });

  const notesToInsert: Note[] = backup.data.notes.map((note) => {
    const newId = noteIdSet.has(note.id) ? createId('note') : note.id;
    noteIdSet.add(newId);
    const mappedFolderId = note.folderId ? (folderIdMap.get(note.folderId) ?? null) : null;
    return { ...note, id: newId, folderId: mappedFolderId };
  });

  const tasksToInsert: Task[] = backup.data.tasks.map((task) => {
    const newId = taskIdSet.has(task.id) ? createId('task') : task.id;
    taskIdSet.add(newId);
    const mappedFolderId = task.folderId ? (folderIdMap.get(task.folderId) ?? null) : null;
    return { ...task, id: newId, folderId: mappedFolderId };
  });

  await db.transaction('rw', db.notes, db.tasks, db.folders, async () => {
    if (foldersToInsert.length > 0) await db.folders.bulkAdd(foldersToInsert);
    if (notesToInsert.length > 0) await db.notes.bulkAdd(notesToInsert);
    if (tasksToInsert.length > 0) await db.tasks.bulkAdd(tasksToInsert);
  });

  return {
    importedNotes: notesToInsert.length,
    importedTasks: tasksToInsert.length,
    importedFolders: foldersToInsert.length,
  };
}

export function noteToMarkdown(note: Note): string {
  const lines: string[] = [];
  lines.push(`# ${note.title || 'Untitled Note'}`);
  if (note.tags.length > 0) {
    lines.push('', `Tags: ${note.tags.map((t) => `#${t}`).join(' ')}`);
  }
  lines.push('');

  if (note.type === 'code') {
    lines.push(`\`\`\`${note.codeLanguage || ''}`, note.content, '```');
  } else if (note.type === 'rich') {
    lines.push(htmlToPlainText(note.content));
  } else if (note.content) {
    lines.push(note.content);
  }

  if (note.checklistItems.length > 0) {
    lines.push('');
    for (const item of note.checklistItems) {
      lines.push(`- [${item.checked ? 'x' : ' '}] ${item.text}`);
    }
  }

  if (note.links.length > 0) {
    lines.push('');
    for (const link of note.links) {
      lines.push(`- [${link.title || link.url}](${link.url})`);
    }
  }

  return lines.join('\n').trim() + '\n';
}

export function noteToPlainText(note: Note): string {
  const lines: string[] = [];
  if (note.title) lines.push(note.title, '');
  if (note.content) {
    lines.push(note.type === 'rich' ? htmlToPlainText(note.content) : note.content);
  }
  if (note.checklistItems.length > 0) {
    lines.push('');
    for (const item of note.checklistItems) {
      lines.push(`[${item.checked ? 'x' : ' '}] ${item.text}`);
    }
  }
  if (note.links.length > 0) {
    lines.push('');
    for (const link of note.links) {
      lines.push(link.title ? `${link.title} - ${link.url}` : link.url);
    }
  }
  return lines.join('\n').trim() + '\n';
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
