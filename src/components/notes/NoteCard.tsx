'use client';

import React from 'react';
import {
  Archive,
  CheckSquare,
  Code2,
  Copy,
  ExternalLink,
  Folder as FolderIcon,
  Link2,
  MoreHorizontal,
  Pin,
  RotateCcw,
  Share2,
  Square,
  Trash2,
} from 'lucide-react';
import type { Folder, Note, NoteDensity, ViewMode } from '@/types';
import { NOTE_COLORS, NOTE_TYPE_LABELS } from '@/lib/constants';
import { formatRelativeTime } from '@/lib/dates';
import { IconButton } from '@/components/ui/Button';

interface NoteCardProps {
  note: Note;
  folder?: Folder;
  viewMode: ViewMode;
  density: NoteDensity;
  draggable?: boolean;
  onOpen: (note: Note) => void;
  onTogglePin: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onDuplicate: (id: string) => void;
  onTrash: (id: string) => void;
  onRestore: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  onShare: (note: Note) => void;
  onToggleChecklistItem: (note: Note, itemId: string) => void;
  onContextMenu: (e: React.MouseEvent, note: Note) => void;
  onDragStart?: (e: React.DragEvent, noteId: string) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent, targetNoteId: string) => void;
}

export function NoteCard({
  note,
  folder,
  viewMode,
  density,
  draggable = false,
  onOpen,
  onTogglePin,
  onToggleArchive,
  onDuplicate,
  onTrash,
  onRestore,
  onPermanentDelete,
  onShare,
  onToggleChecklistItem,
  onContextMenu,
  onDragStart,
  onDragOver,
  onDrop,
}: NoteCardProps) {
  const colorStyle = NOTE_COLORS[note.color] ?? NOTE_COLORS.default;
  const paddingClass =
    density === 'compact' ? 'p-3' : density === 'spacious' ? 'p-5' : 'p-4';

  const completedCount = note.checklistItems.filter((i) => i.checked).length;
  const totalCount = note.checklistItems.length;

  const handleCardKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(note);
    }
  };

  return (
    <article
      draggable={draggable && !note.trashed}
      onDragStart={(e) => onDragStart?.(e, note.id)}
      onDragOver={onDragOver}
      onDrop={(e) => onDrop?.(e, note.id)}
      onContextMenu={(e) => onContextMenu(e, note)}
      onClick={() => onOpen(note)}
      onKeyDown={handleCardKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Open note ${note.title || 'Untitled note'}`}
      className={`group relative flex cursor-pointer flex-col rounded-2xl border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
        colorStyle.card
      } ${colorStyle.border} shadow-card hover:shadow-card-hover ${paddingClass} ${
        viewMode === 'list' ? 'md:flex-row md:items-start md:justify-between md:gap-4' : ''
      }`}
    >
      <div className="min-w-0 flex-1">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-[18px] font-semibold leading-snug text-zinc-900 dark:text-zinc-100">
            {note.title || (
              <span className="font-normal italic text-zinc-400 dark:text-zinc-500">
                Untitled note
              </span>
            )}
          </h3>
          {note.pinned && !note.trashed && (
            <Pin
              className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-blue-600 text-blue-600 dark:fill-blue-400 dark:text-blue-400"
              aria-label="Pinned"
            />
          )}
        </div>

        {/* Body preview by note type */}
        {note.type === 'code' ? (
          <div className="mt-2 overflow-hidden rounded-lg bg-zinc-900 px-2.5 py-2 font-mono text-[11px] leading-relaxed text-zinc-100 dark:bg-zinc-950">
            <div className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-400">
              <Code2 className="h-3 w-3" aria-hidden="true" />
              <span>{note.codeLanguage || 'code'}</span>
            </div>
            <pre className="line-clamp-4 whitespace-pre-wrap break-words">{note.content || '// Empty snippet'}</pre>
          </div>
        ) : note.type === 'link' ? (
          <div className="mt-2 space-y-1.5">
            {note.links.slice(0, 3).map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5 rounded-lg bg-black/[0.03] px-2 py-1 text-xs text-blue-700 hover:bg-black/[0.06] dark:bg-white/[0.04] dark:text-blue-300 dark:hover:bg-white/[0.08]"
              >
                <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{link.title || link.url}</span>
                <ExternalLink className="ml-auto h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
              </a>
            ))}
            {note.links.length > 3 && (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                +{note.links.length - 3} more links
              </p>
            )}
            {note.plainText && note.links.length === 0 && (
              <p className="line-clamp-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {note.plainText}
              </p>
            )}
          </div>
        ) : (note.type === 'checklist' || note.type === 'tasklist') && totalCount > 0 ? (
          <div className="mt-2 space-y-1.5">
            {note.checklistItems.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!note.trashed) onToggleChecklistItem(note, item.id);
                }}
                className="flex w-full items-start gap-2 text-left text-xs text-zinc-700 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100"
              >
                {item.checked ? (
                  <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                ) : (
                  <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
                )}
                <span className={`line-clamp-1 ${item.checked ? 'line-through opacity-55' : ''}`}>
                  {item.text || 'Untitled item'}
                </span>
              </button>
            ))}
            <div className="flex items-center justify-between pt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>
                {completedCount}/{totalCount} completed
              </span>
              {totalCount > 4 && <span>+{totalCount - 4} more</span>}
            </div>
          </div>
        ) : (
          note.plainText && (
            <p className="mt-1.5 line-clamp-4 whitespace-pre-line text-[16px] font-normal leading-relaxed text-zinc-600 dark:text-zinc-400">
              {note.plainText}
            </p>
          )
        )}

        {/* Metadata row: folder + tags */}
        {(folder || note.tags.length > 0 || note.type !== 'text') && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {note.type !== 'text' && (
              <span className="rounded-md bg-black/[0.04] px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-400">
                {NOTE_TYPE_LABELS[note.type]}
              </span>
            )}
            {folder && (
              <span className="inline-flex items-center gap-1 rounded-md bg-black/[0.04] px-1.5 py-0.5 text-[10px] font-medium text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-300">
                <FolderIcon
                  className="h-2.5 w-2.5"
                  style={{ color: folder.color }}
                  aria-hidden="true"
                />
                <span className="max-w-[90px] truncate">{folder.name}</span>
              </span>
            )}
            {note.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-400/15 dark:text-blue-300"
              >
                #{tag}
              </span>
            ))}
            {note.tags.length > 3 && (
              <span className="text-[10px] text-zinc-400">+{note.tags.length - 3}</span>
            )}
          </div>
        )}
      </div>

      {/* Footer: timestamp + hover actions */}
      <div
        className={`mt-3 flex items-center justify-between gap-2 border-t border-black/[0.05] pt-2 dark:border-white/[0.06] ${
          viewMode === 'list' ? 'md:mt-0 md:shrink-0 md:flex-col md:items-end md:border-t-0 md:pt-0' : ''
        }`}
      >
        <span className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400">
          {formatRelativeTime(note.updatedAt)}
        </span>

        <div
          className="flex items-center gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          {note.trashed ? (
            <>
              <IconButton
                size="sm"
                label="Restore note"
                onClick={() => onRestore(note.id)}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
              <IconButton
                size="sm"
                label="Delete permanently"
                onClick={() => onPermanentDelete(note.id)}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
            </>
          ) : (
            <>
              <IconButton
                size="sm"
                label={note.pinned ? 'Unpin note' : 'Pin note'}
                active={note.pinned}
                onClick={() => onTogglePin(note.id)}
              >
                <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
              <IconButton
                size="sm"
                label="Share note"
                onClick={() => onShare(note)}
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
              <IconButton
                size="sm"
                label={note.archived ? 'Unarchive note' : 'Archive note'}
                onClick={() => onToggleArchive(note.id)}
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
              <IconButton
                size="sm"
                label="More actions"
                onClick={(e) => {
                  e.stopPropagation();
                  onContextMenu(e, note);
                }}
              >
                <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
              <button
                type="button"
                className="sr-only"
                onClick={() => onDuplicate(note.id)}
              >
                Duplicate note
              </button>
              <button
                type="button"
                className="sr-only"
                onClick={() => onTrash(note.id)}
              >
                Move to trash
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
