'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { Folder, NoteColor, NoteType } from '@/types';
import { NOTE_COLORS } from '@/lib/constants';
import { createId } from '@/lib/db/database';

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
  folders: Folder[];
  defaultFolderId?: string | null;
  defaultColor: NoteColor;
  onCapture: (data: {
    title: string;
    content: string;
    type: NoteType;
    checklistItems: { id: string; text: string; checked: boolean }[];
    color: NoteColor;
    folderId: string | null;
    pinned: boolean;
  }) => Promise<void>;
}

export function QuickCaptureModal({
  open,
  onClose,
  folders,
  defaultFolderId = null,
  defaultColor,
  onCapture,
}: QuickCaptureModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [type, setType] = useState<NoteType>('text');
  const [color, setColor] = useState<NoteColor>(defaultColor);
  const [folderId, setFolderId] = useState<string | null>(defaultFolderId);
  const [pinned, setPinned] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;

    const checklistItems =
      type === 'checklist' || type === 'tasklist'
        ? content
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((text) => ({ id: createId('chk'), text, checked: false }))
        : [];

    await onCapture({
      title: title.trim(),
      content: type === 'checklist' || type === 'tasklist' ? '' : content,
      type,
      checklistItems,
      color,
      folderId,
      pinned,
    });

    setTitle('');
    setContent('');
    setType('text');
    setPinned(false);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Capture"
      description="Jot down a thought, checklist, or snippet instantly."
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 p-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional)"
          aria-label="Note title"
          className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={5}
          placeholder={
            type === 'checklist' || type === 'tasklist'
              ? 'Enter one checklist item per line...'
              : 'Write your note...'
          }
          aria-label="Note content"
          className="w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2.5 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as NoteType)}
            aria-label="Note type"
            className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <option value="text">Plain Text</option>
            <option value="checklist">Checklist</option>
            <option value="code">Code Snippet</option>
          </select>

          <select
            value={folderId ?? ''}
            onChange={(e) => setFolderId(e.target.value || null)}
            aria-label="Folder"
            className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <option value="">No folder</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-700 dark:border-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
            />
            Pin
          </label>

          <div className="ml-auto flex items-center gap-1" role="radiogroup" aria-label="Note color">
            {(Object.keys(NOTE_COLORS) as NoteColor[]).map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color === c}
                aria-label={NOTE_COLORS[c].label}
                onClick={() => setColor(c)}
                className={`h-5 w-5 rounded-full border transition-transform ${
                  NOTE_COLORS[c].swatch
                } ${color === c ? 'scale-110 ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-zinc-900' : ''}`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={!title.trim() && !content.trim()}>
            Save Note
          </Button>
        </div>
      </form>
    </Modal>
  );
}
