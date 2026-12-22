'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppSettings,
  ChecklistItem,
  Folder,
  Note,
  NoteColor,
  NoteType,
  SaveStatus,
  SavedLink,
  Task,
  TaskPriority,
  TaskStatus,
} from '@/types';
import { DEFAULT_SETTINGS, FOLDER_COLORS } from '@/lib/constants';
import { createId, ensureDefaultSettings, getDb, isQuotaError } from '@/lib/db/database';
import { broadcastWorkspaceUpdate, subscribeWorkspaceUpdates } from '@/lib/db/sync';
import { requestPersistentStorage } from '@/lib/db/storage';
import { htmlToPlainText, sanitizeHtml } from '@/lib/sanitize';
import { useToast } from '@/context/ToastContext';

export interface CreateNoteInput {
  title?: string;
  content?: string;
  type?: NoteType;
  checklistItems?: ChecklistItem[];
  links?: SavedLink[];
  codeLanguage?: string;
  color?: NoteColor;
  folderId?: string | null;
  tags?: string[];
  pinned?: boolean;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  folderId?: string | null;
  tags?: string[];
  checklist?: ChecklistItem[];
}

interface WorkspaceContextValue {
  loading: boolean;
  notes: Note[];
  tasks: Task[];
  folders: Folder[];
  settings: AppSettings;
  allTags: string[];
  saveStatus: SaveStatus;
  storageError: string | null;
  refreshWorkspace: () => Promise<void>;

  // Notes
  createNote: (input?: CreateNoteInput) => Promise<Note>;
  updateNote: (id: string, patch: Partial<Note>, options?: { debounced?: boolean }) => Promise<void>;
  duplicateNote: (id: string) => Promise<Note | null>;
  trashNote: (id: string) => Promise<void>;
  restoreNote: (id: string) => Promise<void>;
  permanentlyDeleteNote: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
  togglePinNote: (id: string) => Promise<void>;
  toggleArchiveNote: (id: string) => Promise<void>;
  reorderNotes: (orderedIds: string[]) => Promise<void>;
  importNoteObject: (note: Note) => Promise<Note>;

  // Tasks
  createTask: (input: CreateTaskInput) => Promise<Task>;
  updateTask: (id: string, patch: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTaskComplete: (id: string) => Promise<void>;

  // Folders
  createFolder: (name: string, color?: string) => Promise<Folder>;
  updateFolder: (id: string, patch: Partial<Pick<Folder, 'name' | 'color'>>) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;
  reorderFolders: (orderedIds: string[]) => Promise<void>;

  // Settings & Data
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  clearAllWorkspaceData: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function computePlainText(
  type: NoteType,
  content: string,
  checklistItems: ChecklistItem[],
  links: SavedLink[]
): string {
  const parts = [
    type === 'rich' ? htmlToPlainText(content) : content,
    ...checklistItems.map((c) => c.text),
    ...links.map((l) => `${l.title} ${l.url}`),
  ].filter(Boolean);
  return parts.join(' ').trim();
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Note[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [storageError, setStorageError] = useState<string | null>(null);

  const notesRef = useRef<Note[]>(notes);
  const tasksRef = useRef<Task[]>(tasks);
  const foldersRef = useRef<Folder[]>(folders);
  const settingsRef = useRef<AppSettings>(settings);

  notesRef.current = notes;
  tasksRef.current = tasks;
  foldersRef.current = folders;
  settingsRef.current = settings;

  const debounceTimers = useRef<Map<string, number>>(new Map());
  const savedResetTimer = useRef<number | null>(null);

  const markSaved = useCallback(() => {
    setSaveStatus('saved');
    setStorageError(null);
    if (savedResetTimer.current) window.clearTimeout(savedResetTimer.current);
    savedResetTimer.current = window.setTimeout(() => setSaveStatus('idle'), 2000);
  }, []);

  const handleDbError = useCallback(
    async (error: unknown, fallbackMessage: string) => {
      setSaveStatus('error');
      const quota = await isQuotaError(error);
      const message = quota
        ? 'Local storage quota reached. Export a backup and clear old items in Settings.'
        : fallbackMessage;
      setStorageError(message);
      toast({ message, variant: 'error', durationMs: 6000 });
    },
    [toast]
  );

  const loadFromDb = useCallback(async () => {
    try {
      const db = getDb();
      const [loadedNotes, loadedTasks, loadedFolders, loadedSettings] = await Promise.all([
        db.notes.toArray(),
        db.tasks.toArray(),
        db.folders.orderBy('order').toArray(),
        ensureDefaultSettings(),
      ]);

      setNotes(loadedNotes.sort((a, b) => b.order - a.order));
      setTasks(loadedTasks.sort((a, b) => b.order - a.order));
      setFolders(loadedFolders.sort((a, b) => a.order - b.order));
      setSettings(loadedSettings);
      setStorageError(null);
    } catch (error) {
      await handleDbError(error, 'Failed to read local database.');
    } finally {
      setLoading(false);
    }
  }, [handleDbError]);

  useEffect(() => {
    void loadFromDb();
    void requestPersistentStorage();
    const unsubscribe = subscribeWorkspaceUpdates(() => {
      void loadFromDb();
    });
    return () => {
      unsubscribe();
      debounceTimers.current.forEach((timerId) => window.clearTimeout(timerId));
      if (savedResetTimer.current) window.clearTimeout(savedResetTimer.current);
    };
  }, [loadFromDb]);

  // Apply light/dark theme class on <html>
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const useDark =
        settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      root.classList.toggle('dark', useDark);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', useDark ? '#0F1115' : '#2563EB');
      }
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [settings.theme]);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    notes.forEach((n) => {
      if (!n.trashed) n.tags.forEach((t) => tagSet.add(t));
    });
    tasks.forEach((t) => t.tags.forEach((tag) => tagSet.add(tag)));
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }, [notes, tasks]);

  const createNote = useCallback(
    async (input?: CreateNoteInput): Promise<Note> => {
      const now = Date.now();
      const type = input?.type ?? 'text';
      const rawContent = input?.content ?? '';
      const content = type === 'rich' ? sanitizeHtml(rawContent) : rawContent;
      const checklistItems = input?.checklistItems ?? [];
      const links = input?.links ?? [];

      const note: Note = {
        id: createId('note'),
        title: input?.title ?? '',
        content,
        plainText: computePlainText(type, content, checklistItems, links),
        type,
        checklistItems,
        links,
        codeLanguage: input?.codeLanguage ?? 'typescript',
        color: input?.color ?? settings.defaultNoteColor,
        folderId: input?.folderId ?? null,
        tags: input?.tags ?? [],
        pinned: Boolean(input?.pinned),
        archived: false,
        trashed: false,
        trashedAt: null,
        order: now,
        createdAt: now,
        updatedAt: now,
      };

      setNotes((prev) => [note, ...prev]);
      setSaveStatus('saving');
      try {
        await getDb().notes.put(note);
        broadcastWorkspaceUpdate();
        markSaved();
      } catch (error) {
        await handleDbError(error, 'Could not save new note.');
      }
      return note;
    },
    [settings.defaultNoteColor, markSaved, handleDbError]
  );

  const updateNote = useCallback(
    async (id: string, patch: Partial<Note>, options?: { debounced?: boolean }) => {
      const existing = notesRef.current.find((n) => n.id === id);
      if (!existing) return;

      const nextType = patch.type ?? existing.type;
      const rawContent = patch.content !== undefined ? patch.content : existing.content;
      const nextContent = nextType === 'rich' ? sanitizeHtml(rawContent) : rawContent;
      const nextChecklist = patch.checklistItems ?? existing.checklistItems;
      const nextLinks = patch.links ?? existing.links;

      const snapshotToPersist: Note = {
        ...existing,
        ...patch,
        type: nextType,
        content: nextContent,
        checklistItems: nextChecklist,
        links: nextLinks,
        plainText: computePlainText(nextType, nextContent, nextChecklist, nextLinks),
        updatedAt: Date.now(),
      };

      setNotes((prev) => prev.map((note) => (note.id === id ? snapshotToPersist : note)));
      setSaveStatus('saving');

      const persist = async () => {
        try {
          await getDb().notes.put(snapshotToPersist);
          broadcastWorkspaceUpdate();
          markSaved();
        } catch (error) {
          await handleDbError(error, 'Failed to save note changes.');
        }
      };

      if (options?.debounced) {
        const existingTimer = debounceTimers.current.get(id);
        if (existingTimer) window.clearTimeout(existingTimer);
        const timerId = window.setTimeout(() => {
          debounceTimers.current.delete(id);
          void persist();
        }, 300);
        debounceTimers.current.set(id, timerId);
      } else {
        const existingTimer = debounceTimers.current.get(id);
        if (existingTimer) {
          window.clearTimeout(existingTimer);
          debounceTimers.current.delete(id);
        }
        await persist();
      }
    },
    [markSaved, handleDbError]
  );

  const duplicateNote = useCallback(
    async (id: string): Promise<Note | null> => {
      const source = notes.find((n) => n.id === id);
      if (!source) return null;
      const now = Date.now();
      const copy: Note = {
        ...source,
        id: createId('note'),
        title: source.title ? `${source.title} (Copy)` : 'Untitled (Copy)',
        checklistItems: source.checklistItems.map((c) => ({ ...c, id: createId('chk') })),
        links: source.links.map((l) => ({ ...l, id: createId('lnk') })),
        pinned: false,
        archived: false,
        trashed: false,
        trashedAt: null,
        order: now,
        createdAt: now,
        updatedAt: now,
      };
      setNotes((prev) => [copy, ...prev]);
      try {
        await getDb().notes.put(copy);
        broadcastWorkspaceUpdate();
        markSaved();
        toast({ message: 'Note duplicated', variant: 'success' });
      } catch (error) {
        await handleDbError(error, 'Could not duplicate note.');
      }
      return copy;
    },
    [notes, markSaved, handleDbError, toast]
  );

  const trashNote = useCallback(
    async (id: string) => {
      await updateNote(id, { trashed: true, trashedAt: Date.now(), pinned: false });
      toast({
        message: 'Moved to Trash',
        actionLabel: 'Undo',
        onAction: () => {
          void updateNote(id, { trashed: false, trashedAt: null });
        },
      });
    },
    [updateNote, toast]
  );

  const restoreNote = useCallback(
    async (id: string) => {
      await updateNote(id, { trashed: false, trashedAt: null });
      toast({ message: 'Note restored', variant: 'success' });
    },
    [updateNote, toast]
  );

  const permanentlyDeleteNote = useCallback(
    async (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      try {
        await getDb().notes.delete(id);
        broadcastWorkspaceUpdate();
        markSaved();
        toast({ message: 'Note permanently deleted' });
      } catch (error) {
        await handleDbError(error, 'Failed to delete note permanently.');
      }
    },
    [markSaved, handleDbError, toast]
  );

  const emptyTrash = useCallback(async () => {
    const trashedIds = notes.filter((n) => n.trashed).map((n) => n.id);
    if (trashedIds.length === 0) return;
    setNotes((prev) => prev.filter((n) => !n.trashed));
    try {
      await getDb().notes.bulkDelete(trashedIds);
      broadcastWorkspaceUpdate();
      markSaved();
      toast({ message: 'Trash emptied' });
    } catch (error) {
      await handleDbError(error, 'Failed to empty trash.');
    }
  }, [notes, markSaved, handleDbError, toast]);

  const togglePinNote = useCallback(
    async (id: string) => {
      const target = notes.find((n) => n.id === id);
      if (!target) return;
      await updateNote(id, { pinned: !target.pinned, archived: false });
    },
    [notes, updateNote]
  );

  const toggleArchiveNote = useCallback(
    async (id: string) => {
      const target = notes.find((n) => n.id === id);
      if (!target) return;
      const nextArchived = !target.archived;
      await updateNote(id, { archived: nextArchived, pinned: false });
      toast({
        message: nextArchived ? 'Note archived' : 'Note unarchived',
        actionLabel: 'Undo',
        onAction: () => {
          void updateNote(id, { archived: !nextArchived });
        },
      });
    },
    [notes, updateNote, toast]
  );

  const reorderNotes = useCallback(
    async (orderedIds: string[]) => {
      const base = Date.now();
      const orderMap = new Map<string, number>();
      orderedIds.forEach((id, idx) => {
        orderMap.set(id, base - idx);
      });

      const updatedList: Note[] = [];
      const nextNotes = notesRef.current
        .map((note) => {
          const nextOrder = orderMap.get(note.id);
          if (nextOrder === undefined) return note;
          const next = { ...note, order: nextOrder };
          updatedList.push(next);
          return next;
        })
        .sort((a, b) => b.order - a.order);

      setNotes(nextNotes);

      try {
        if (updatedList.length > 0) {
          await getDb().notes.bulkPut(updatedList);
          broadcastWorkspaceUpdate();
          markSaved();
        }
      } catch (error) {
        await handleDbError(error, 'Could not save note order.');
      }
    },
    [markSaved, handleDbError]
  );

  const importNoteObject = useCallback(
    async (note: Note): Promise<Note> => {
      setNotes((prev) => [note, ...prev]);
      try {
        await getDb().notes.put(note);
        broadcastWorkspaceUpdate();
        markSaved();
      } catch (error) {
        await handleDbError(error, 'Failed to import note.');
      }
      return note;
    },
    [markSaved, handleDbError]
  );

  // Tasks
  const createTask = useCallback(
    async (input: CreateTaskInput): Promise<Task> => {
      const now = Date.now();
      const status = input.status ?? 'todo';
      const task: Task = {
        id: createId('task'),
        title: input.title.trim() || 'Untitled task',
        description: input.description ?? '',
        status,
        priority: input.priority ?? 'normal',
        dueDate: input.dueDate ?? null,
        folderId: input.folderId ?? null,
        tags: input.tags ?? [],
        checklist: input.checklist ?? [],
        completedAt: status === 'completed' ? now : null,
        order: now,
        createdAt: now,
        updatedAt: now,
      };
      setTasks((prev) => [task, ...prev]);
      try {
        await getDb().tasks.put(task);
        broadcastWorkspaceUpdate();
        markSaved();
      } catch (error) {
        await handleDbError(error, 'Could not save task.');
      }
      return task;
    },
    [markSaved, handleDbError]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<Task>) => {
      const existing = tasksRef.current.find((t) => t.id === id);
      if (!existing) return;

      const nextStatus = patch.status ?? existing.status;
      const completedAt =
        nextStatus === 'completed' ? (existing.completedAt ?? Date.now()) : null;
      const updated: Task = {
        ...existing,
        ...patch,
        status: nextStatus,
        completedAt,
        updatedAt: Date.now(),
      };

      setTasks((prev) => prev.map((task) => (task.id === id ? updated : task)));
      try {
        await getDb().tasks.put(updated);
        broadcastWorkspaceUpdate();
        markSaved();
      } catch (error) {
        await handleDbError(error, 'Failed to update task.');
      }
    },
    [markSaved, handleDbError]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const existing = tasks.find((t) => t.id === id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      try {
        await getDb().tasks.delete(id);
        broadcastWorkspaceUpdate();
        markSaved();
        if (existing) {
          toast({
            message: 'Task deleted',
            actionLabel: 'Undo',
            onAction: () => {
              setTasks((prev) => [existing, ...prev]);
              void getDb().tasks.put(existing).then(() => broadcastWorkspaceUpdate());
            },
          });
        }
      } catch (error) {
        await handleDbError(error, 'Failed to delete task.');
      }
    },
    [tasks, markSaved, handleDbError, toast]
  );

  const toggleTaskComplete = useCallback(
    async (id: string) => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return;
      const nextStatus: TaskStatus = target.status === 'completed' ? 'todo' : 'completed';
      await updateTask(id, { status: nextStatus });
    },
    [tasks, updateTask]
  );

  // Folders
  const createFolder = useCallback(
    async (name: string, color?: string): Promise<Folder> => {
      const now = Date.now();
      const folder: Folder = {
        id: createId('fld'),
        name: name.trim().slice(0, 80) || 'New Folder',
        color: color ?? FOLDER_COLORS[folders.length % FOLDER_COLORS.length],
        order: folders.length,
        createdAt: now,
        updatedAt: now,
      };
      setFolders((prev) => [...prev, folder]);
      try {
        await getDb().folders.put(folder);
        broadcastWorkspaceUpdate();
        markSaved();
      } catch (error) {
        await handleDbError(error, 'Could not create folder.');
      }
      return folder;
    },
    [folders.length, markSaved, handleDbError]
  );

  const updateFolder = useCallback(
    async (id: string, patch: Partial<Pick<Folder, 'name' | 'color'>>) => {
      const existing = foldersRef.current.find((f) => f.id === id);
      if (!existing) return;
      const updated: Folder = { ...existing, ...patch, updatedAt: Date.now() };
      setFolders((prev) => prev.map((f) => (f.id === id ? updated : f)));
      try {
        await getDb().folders.put(updated);
        broadcastWorkspaceUpdate();
        markSaved();
      } catch (error) {
        await handleDbError(error, 'Could not update folder.');
      }
    },
    [markSaved, handleDbError]
  );

  const deleteFolder = useCallback(
    async (id: string) => {
      setFolders((prev) => prev.filter((f) => f.id !== id));
      setNotes((prev) => prev.map((n) => (n.folderId === id ? { ...n, folderId: null } : n)));
      setTasks((prev) => prev.map((t) => (t.folderId === id ? { ...t, folderId: null } : t)));
      try {
        const db = getDb();
        await db.transaction('rw', db.folders, db.notes, db.tasks, async () => {
          await db.folders.delete(id);
          await db.notes.where('folderId').equals(id).modify({ folderId: null });
          await db.tasks.where('folderId').equals(id).modify({ folderId: null });
        });
        broadcastWorkspaceUpdate();
        markSaved();
        toast({ message: 'Folder deleted. Items moved to All Notes.' });
      } catch (error) {
        await handleDbError(error, 'Could not delete folder.');
      }
    },
    [markSaved, handleDbError, toast]
  );

  const reorderFolders = useCallback(
    async (orderedIds: string[]) => {
      const map = new Map(foldersRef.current.map((f) => [f.id, f]));
      const updatedFolders: Folder[] = [];
      orderedIds.forEach((id, idx) => {
        const item = map.get(id);
        if (item) {
          updatedFolders.push({ ...item, order: idx });
        }
      });

      setFolders(updatedFolders);
      try {
        if (updatedFolders.length > 0) {
          await getDb().folders.bulkPut(updatedFolders);
          broadcastWorkspaceUpdate();
          markSaved();
        }
      } catch (error) {
        await handleDbError(error, 'Could not reorder folders.');
      }
    },
    [markSaved, handleDbError]
  );

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const nextSettings: AppSettings = {
        ...settingsRef.current,
        ...patch,
        id: 'app-settings',
        updatedAt: Date.now(),
      };
      setSettings(nextSettings);
      try {
        await getDb().settings.put(nextSettings);
        broadcastWorkspaceUpdate();
        markSaved();
      } catch (error) {
        await handleDbError(error, 'Could not save settings.');
      }
    },
    [markSaved, handleDbError]
  );

  const clearAllWorkspaceData = useCallback(async () => {
    try {
      const db = getDb();
      await db.transaction('rw', db.notes, db.tasks, db.folders, async () => {
        await db.notes.clear();
        await db.tasks.clear();
        await db.folders.clear();
      });
      setNotes([]);
      setTasks([]);
      setFolders([]);
      broadcastWorkspaceUpdate();
      markSaved();
      toast({ message: 'All local workspace data cleared' });
    } catch (error) {
      await handleDbError(error, 'Could not clear workspace data.');
    }
  }, [markSaved, handleDbError, toast]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      loading,
      notes,
      tasks,
      folders,
      settings,
      allTags,
      saveStatus,
      storageError,
      refreshWorkspace: loadFromDb,
      createNote,
      updateNote,
      duplicateNote,
      trashNote,
      restoreNote,
      permanentlyDeleteNote,
      emptyTrash,
      togglePinNote,
      toggleArchiveNote,
      reorderNotes,
      importNoteObject,
      createTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      createFolder,
      updateFolder,
      deleteFolder,
      reorderFolders,
      updateSettings,
      clearAllWorkspaceData,
    }),
    [
      loading,
      notes,
      tasks,
      folders,
      settings,
      allTags,
      saveStatus,
      storageError,
      loadFromDb,
      createNote,
      updateNote,
      duplicateNote,
      trashNote,
      restoreNote,
      permanentlyDeleteNote,
      emptyTrash,
      togglePinNote,
      toggleArchiveNote,
      reorderNotes,
      importNoteObject,
      createTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      createFolder,
      updateFolder,
      deleteFolder,
      reorderFolders,
      updateSettings,
      clearAllWorkspaceData,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}
