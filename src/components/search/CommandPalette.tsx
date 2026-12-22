'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  FilePlus2,
  FileText,
  Folder as FolderIcon,
  Hash,
  Search,
  Zap,
} from 'lucide-react';
import type { Folder, Note, Task } from '@/types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  notes: Note[];
  tasks: Task[];
  folders: Folder[];
  tags: string[];
  onOpenNote: (note: Note) => void;
  onOpenTask: (task: Task) => void;
  onSelectFolder: (folderId: string) => void;
  onSelectTag: (tag: string) => void;
  onCreateNote: () => void;
  onQuickCapture: () => void;
}

export function CommandPalette({
  open,
  onClose,
  notes,
  tasks,
  folders,
  tags,
  onOpenNote,
  onOpenTask,
  onSelectFolder,
  onSelectTag,
  onCreateNote,
  onQuickCapture,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    requestAnimationFrame(() => inputRef.current?.focus());

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const activeNotes = notes.filter((n) => !n.trashed);

    const matchedNotes = activeNotes
      .filter((n) =>
        !q
          ? true
          : n.title.toLowerCase().includes(q) ||
            n.plainText.toLowerCase().includes(q) ||
            n.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 6);

    const matchedTasks = tasks
      .filter((t) =>
        !q
          ? t.status !== 'completed'
          : t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            t.tags.some((tag) => tag.toLowerCase().includes(q))
      )
      .slice(0, 5);

    const matchedFolders = folders
      .filter((f) => (!q ? true : f.name.toLowerCase().includes(q)))
      .slice(0, 4);

    const matchedTags = tags
      .filter((t) => (!q ? true : t.toLowerCase().includes(q)))
      .slice(0, 6);

    return { matchedNotes, matchedTasks, matchedFolders, matchedTags };
  }, [query, notes, tasks, folders, tags]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-start justify-center bg-zinc-950/45 px-4 pt-[10vh] backdrop-blur-[1px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Global search and command palette"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-panel animate-scale-in dark:border-zinc-700 dark:bg-zinc-900">
        <div className="flex items-center gap-2.5 border-b border-zinc-200/80 px-4 py-3 dark:border-zinc-800">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, tasks, folders, or tags..."
            aria-label="Search workspace"
            className="flex-1 bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
          />
          <kbd className="rounded-md border border-zinc-200 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 dark:border-zinc-700">
            ESC
          </kbd>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-2">
          {/* Quick Actions */}
          <div className="mb-2">
            <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Actions
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateNote();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <FilePlus2 className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>Create New Note</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onQuickCapture();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Zap className="h-4 w-4 text-amber-500" aria-hidden="true" />
              <span>Quick Capture Note</span>
            </button>
          </div>

          {results.matchedNotes.length > 0 && (
            <div className="mb-2">
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Notes
              </p>
              {results.matchedNotes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenNote(note);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <FileText className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      {note.title || 'Untitled note'}
                    </p>
                    {note.plainText && (
                      <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                        {note.plainText}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.matchedTasks.length > 0 && (
            <div className="mb-2">
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Tasks
              </p>
              {results.matchedTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTask(task);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span className="truncate text-xs font-medium text-zinc-800 dark:text-zinc-200">
                    {task.title}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.matchedFolders.length > 0 && (
            <div className="mb-2">
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Folders
              </p>
              {results.matchedFolders.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectFolder(folder.id);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <FolderIcon className="h-4 w-4 shrink-0" style={{ color: folder.color }} aria-hidden="true" />
                  <span className="truncate text-xs font-medium text-zinc-800 dark:text-zinc-200">
                    {folder.name}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.matchedTags.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Tags
              </p>
              <div className="flex flex-wrap gap-1.5 px-2.5 py-1">
                {results.matchedTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectTag(tag);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-blue-50 hover:text-blue-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-blue-950/60 dark:hover:text-blue-300"
                  >
                    <Hash className="h-3 w-3" aria-hidden="true" />
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {query.trim() &&
            results.matchedNotes.length === 0 &&
            results.matchedTasks.length === 0 &&
            results.matchedFolders.length === 0 &&
            results.matchedTags.length === 0 && (
              <p className="py-8 text-center text-xs text-zinc-400">
                No matches for &ldquo;{query}&rdquo;
              </p>
            )}
        </div>
      </div>
    </div>
  );
}
