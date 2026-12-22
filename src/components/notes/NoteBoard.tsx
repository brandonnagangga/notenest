'use client';

import React, { useState } from 'react';
import {
  Archive,
  Copy,
  FilePlus2,
  Pin,
  RotateCcw,
  Share2,
  Trash2,
} from 'lucide-react';
import type { Folder, Note, NoteDensity, ViewMode } from '@/types';
import { NoteCard } from '@/components/notes/NoteCard';
import { ContextMenu, type ContextMenuItem } from '@/components/ui/ContextMenu';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';

interface NoteBoardProps {
  notes: Note[];
  folders: Folder[];
  viewMode: ViewMode;
  density: NoteDensity;
  isTrashView?: boolean;
  emptyTitle: string;
  emptyDescription: string;
  onCreateNote?: () => void;
  onOpenNote: (note: Note) => void;
  onTogglePin: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onDuplicate: (id: string) => void;
  onTrash: (id: string) => void;
  onRestore: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  onEmptyTrash?: () => void;
  onShare: (note: Note) => void;
  onToggleChecklistItem: (note: Note, itemId: string) => void;
  onReorderNotes: (orderedIds: string[]) => void;
}

export function NoteBoard({
  notes,
  folders,
  viewMode,
  density,
  isTrashView = false,
  emptyTitle,
  emptyDescription,
  onCreateNote,
  onOpenNote,
  onTogglePin,
  onToggleArchive,
  onDuplicate,
  onTrash,
  onRestore,
  onPermanentDelete,
  onEmptyTrash,
  onShare,
  onToggleChecklistItem,
  onReorderNotes,
}: NoteBoardProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [contextState, setContextState] = useState<{
    open: boolean;
    x: number;
    y: number;
    note: Note | null;
  }>({ open: false, x: 0, y: 0, note: null });

  const folderMap = new Map(folders.map((f) => [f.id, f]));

  const pinnedNotes = isTrashView ? [] : notes.filter((n) => n.pinned);
  const otherNotes = isTrashView ? notes : notes.filter((n) => !n.pinned);

  const gridClass =
    viewMode === 'list'
      ? 'flex flex-col gap-2.5'
      : 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

  const handleContextMenu = (e: React.MouseEvent, note: Note) => {
    e.preventDefault();
    setContextState({ open: true, x: e.clientX, y: e.clientY, note });
  };

  const handleDragStart = (e: React.DragEvent, noteId: string) => {
    setDraggedId(noteId);
    e.dataTransfer.setData('text/notenest-note-id', noteId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData('text/notenest-note-id');
    setDraggedId(null);
    if (!sourceId || sourceId === targetId) return;

    const currentIds = notes.map((n) => n.id);
    const fromIdx = currentIds.indexOf(sourceId);
    const toIdx = currentIds.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextIds = [...currentIds];
    const [moved] = nextIds.splice(fromIdx, 1);
    nextIds.splice(toIdx, 0, moved);
    onReorderNotes(nextIds);
  };

  const menuItems: ContextMenuItem[] = contextState.note
    ? contextState.note.trashed
      ? [
          {
            label: 'Restore note',
            icon: <RotateCcw className="h-3.5 w-3.5" />,
            onClick: () => onRestore(contextState.note!.id),
          },
          {
            label: 'Delete permanently',
            icon: <Trash2 className="h-3.5 w-3.5" />,
            danger: true,
            dividerBefore: true,
            onClick: () => onPermanentDelete(contextState.note!.id),
          },
        ]
      : [
          {
            label: contextState.note.pinned ? 'Unpin' : 'Pin to top',
            icon: <Pin className="h-3.5 w-3.5" />,
            onClick: () => onTogglePin(contextState.note!.id),
          },
          {
            label: 'Share via link',
            icon: <Share2 className="h-3.5 w-3.5" />,
            onClick: () => onShare(contextState.note!),
          },
          {
            label: 'Duplicate',
            icon: <Copy className="h-3.5 w-3.5" />,
            onClick: () => onDuplicate(contextState.note!.id),
          },
          {
            label: contextState.note.archived ? 'Unarchive' : 'Archive',
            icon: <Archive className="h-3.5 w-3.5" />,
            onClick: () => onToggleArchive(contextState.note!.id),
          },
          {
            label: 'Move to Trash',
            icon: <Trash2 className="h-3.5 w-3.5" />,
            danger: true,
            dividerBefore: true,
            onClick: () => onTrash(contextState.note!.id),
          },
        ]
    : [];

  if (notes.length === 0) {
    return (
      <EmptyState
        icon={<FilePlus2 className="h-5 w-5" aria-hidden="true" />}
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={onCreateNote ? 'Create Note' : undefined}
        onAction={onCreateNote}
      />
    );
  }

  return (
    <div className="space-y-6">
      {isTrashView && onEmptyTrash && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <span>Notes in Trash can be restored or permanently deleted.</span>
          <Button variant="danger" size="sm" onClick={onEmptyTrash}>
            Empty Trash
          </Button>
        </div>
      )}

      {pinnedNotes.length > 0 && (
        <section aria-label="Pinned notes">
          <h2 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Pinned
          </h2>
          <div className={gridClass}>
            {pinnedNotes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                folder={note.folderId ? folderMap.get(note.folderId) : undefined}
                viewMode={viewMode}
                density={density}
                draggable
                onOpen={onOpenNote}
                onTogglePin={onTogglePin}
                onToggleArchive={onToggleArchive}
                onDuplicate={onDuplicate}
                onTrash={onTrash}
                onRestore={onRestore}
                onPermanentDelete={onPermanentDelete}
                onShare={onShare}
                onToggleChecklistItem={onToggleChecklistItem}
                onContextMenu={handleContextMenu}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
              />
            ))}
          </div>
        </section>
      )}

      {otherNotes.length > 0 && (
        <section aria-label={pinnedNotes.length > 0 ? 'Recently updated notes' : 'Notes'}>
          {pinnedNotes.length > 0 && (
            <h2 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Notes
            </h2>
          )}
          <div className={gridClass}>
            {otherNotes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                folder={note.folderId ? folderMap.get(note.folderId) : undefined}
                viewMode={viewMode}
                density={density}
                draggable={!isTrashView}
                onOpen={onOpenNote}
                onTogglePin={onTogglePin}
                onToggleArchive={onToggleArchive}
                onDuplicate={onDuplicate}
                onTrash={onTrash}
                onRestore={onRestore}
                onPermanentDelete={onPermanentDelete}
                onShare={onShare}
                onToggleChecklistItem={onToggleChecklistItem}
                onContextMenu={handleContextMenu}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
              />
            ))}
          </div>
        </section>
      )}

      <ContextMenu
        open={contextState.open}
        x={contextState.x}
        y={contextState.y}
        items={menuItems}
        onClose={() => setContextState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
