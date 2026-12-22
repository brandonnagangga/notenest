'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  CheckSquare,
  Circle,
  Pin,
  Plus,
  Square,
  X,
} from 'lucide-react';
import type { Note, Task } from '@/types';
import { isTodayIso } from '@/lib/dates';

interface FloatingPanelProps {
  mode: 'pip' | 'fallback';
  notes: Note[];
  tasks: Task[];
  onUpdateNote: (id: string, patch: Partial<Note>, options?: { debounced?: boolean }) => Promise<void>;
  onCreateQuickNote: (title: string, content: string) => Promise<Note>;
  onToggleTaskComplete: (id: string) => Promise<void>;
  onReturnToApp: () => void;
  onClose: () => void;
}

export function FloatingPanel({
  mode,
  notes,
  tasks,
  onUpdateNote,
  onCreateQuickNote,
  onToggleTaskComplete,
  onReturnToApp,
  onClose,
}: FloatingPanelProps) {
  const [tab, setTab] = useState<'notes' | 'tasks' | 'quick'>('notes');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickContent, setQuickContent] = useState('');

  const activeNotes = useMemo(
    () =>
      notes
        .filter((n) => !n.trashed && !n.archived)
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt),
    [notes]
  );

  const pinnedNotes = useMemo(() => activeNotes.filter((n) => n.pinned), [activeNotes]);
  const switcherNotes = pinnedNotes.length > 0 ? pinnedNotes : activeNotes.slice(0, 6);

  const selectedNote =
    activeNotes.find((n) => n.id === selectedNoteId) ?? switcherNotes[0] ?? null;

  const todayTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          isTodayIso(t.dueDate) || (t.status !== 'completed' && !t.dueDate)
      ),
    [tasks]
  );

  const handleQuickSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() && !quickContent.trim()) return;
    const created = await onCreateQuickNote(quickTitle.trim(), quickContent.trim());
    setQuickTitle('');
    setQuickContent('');
    setSelectedNoteId(created.id);
    setTab('notes');
  };

  return (
    <div
      className={`flex flex-col bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 ${
        mode === 'pip'
          ? 'h-screen w-full'
          : 'fixed bottom-5 right-5 z-[65] h-[480px] w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-zinc-200 shadow-panel animate-scale-in dark:border-zinc-700'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50/90 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-blue-600" aria-hidden="true" />
          <span className="text-xs font-semibold">NoteNest Float</span>
          {mode === 'fallback' && (
            <span className="rounded bg-zinc-200/80 px-1.5 py-0.5 text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
              Compact
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onReturnToApp}
            title="Return to main app"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/60"
          >
            <span>Main App</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close floating panel"
            className="rounded-md p-1 text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-200 px-2 pt-1.5 dark:border-zinc-800">
        {(
          [
            ['notes', 'Notes'],
            ['tasks', `Today (${todayTasks.filter((t) => t.status !== 'completed').length})`],
            ['quick', '+ Quick'],
          ] as ['notes' | 'tasks' | 'quick', string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`border-b-2 px-2.5 pb-1.5 text-xs font-medium transition-colors ${
              tab === key
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {tab === 'notes' && (
          <div className="flex h-full flex-col gap-2.5">
            {switcherNotes.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {switcherNotes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedNoteId(n.id)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                      selectedNote?.id === n.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {n.pinned && <Pin className="h-2.5 w-2.5" aria-hidden="true" />}
                    <span className="max-w-[110px] truncate">{n.title || 'Untitled'}</span>
                  </button>
                ))}
              </div>
            )}

            {selectedNote ? (
              <div className="flex flex-1 flex-col gap-2">
                <input
                  type="text"
                  value={selectedNote.title}
                  onChange={(e) =>
                    void onUpdateNote(selectedNote.id, { title: e.target.value }, { debounced: true })
                  }
                  placeholder="Note title..."
                  aria-label="Floating note title"
                  className="w-full border-b border-zinc-100 bg-transparent pb-1.5 text-sm font-semibold focus:border-blue-500 focus:outline-none dark:border-zinc-800"
                />

                {selectedNote.checklistItems.length > 0 && (
                  <div className="space-y-1.5">
                    {selectedNote.checklistItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          const next = selectedNote.checklistItems.map((c) =>
                            c.id === item.id ? { ...c, checked: !c.checked } : c
                          );
                          void onUpdateNote(selectedNote.id, { checklistItems: next });
                        }}
                        className="flex w-full items-start gap-2 rounded-lg px-1.5 py-1 text-left text-xs hover:bg-zinc-50 dark:hover:bg-zinc-900"
                      >
                        {item.checked ? (
                          <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                        ) : (
                          <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        )}
                        <span className={item.checked ? 'text-zinc-400 line-through' : ''}>
                          {item.text}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {selectedNote.type !== 'rich' ? (
                  <textarea
                    value={selectedNote.content}
                    onChange={(e) =>
                      void onUpdateNote(
                        selectedNote.id,
                        { content: e.target.value },
                        { debounced: true }
                      )
                    }
                    placeholder="Edit note..."
                    aria-label="Floating note content"
                    className="flex-1 resize-none rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-2.5 text-xs leading-relaxed focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/50"
                  />
                ) : (
                  <p className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-2.5 text-xs leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-300">
                    {selectedNote.plainText || 'Open in main app to edit rich formatting.'}
                  </p>
                )}
              </div>
            ) : (
              <p className="py-10 text-center text-xs text-zinc-400">
                No notes yet. Use + Quick to create one.
              </p>
            )}
          </div>
        )}

        {tab === 'tasks' && (
          <div className="space-y-1.5">
            {todayTasks.length === 0 ? (
              <p className="py-10 text-center text-xs text-zinc-400">
                No tasks scheduled for today.
              </p>
            ) : (
              todayTasks.map((task) => {
                const done = task.status === 'completed';
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => void onToggleTaskComplete(task.id)}
                    className="flex w-full items-start gap-2 rounded-xl border border-zinc-200/70 p-2.5 text-left text-xs hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                  >
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                    )}
                    <span className={done ? 'text-zinc-400 line-through' : 'font-medium'}>
                      {task.title}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}

        {tab === 'quick' && (
          <form onSubmit={handleQuickSave} className="flex h-full flex-col gap-2.5">
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Title (optional)"
              className="h-9 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
            />
            <textarea
              value={quickContent}
              onChange={(e) => setQuickContent(e.target.value)}
              placeholder="Write a quick note..."
              className="flex-1 resize-none rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 text-xs focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
            />
            <button
              type="submit"
              disabled={!quickTitle.trim() && !quickContent.trim()}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Save Quick Note
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
