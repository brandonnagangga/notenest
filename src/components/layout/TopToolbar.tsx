'use client';

import React from 'react';
import {
  LayoutGrid,
  List,
  PictureInPicture2,
  Plus,
  Search,
  WifiOff,
} from 'lucide-react';
import type { NoteType, SaveStatus, SortDirection, SortField, ViewMode, WorkspaceSection } from '@/types';
import { NOTE_TYPE_LABELS } from '@/lib/constants';
import { Button, IconButton } from '@/components/ui/Button';

interface TopToolbarProps {
  title: string;
  section: WorkspaceSection;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenCommandPalette: () => void;
  typeFilter: NoteType | 'all';
  onTypeFilterChange: (type: NoteType | 'all') => void;
  sortField: SortField;
  sortDirection: SortDirection;
  onSortChange: (field: SortField, direction: SortDirection) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onNewNote: () => void;
  onNewTask: () => void;
  showFloatingButton: boolean;
  isFloatingOpen: boolean;
  onToggleFloating: () => void;
  isOffline: boolean;
  saveStatus: SaveStatus;
}

export function TopToolbar({
  title,
  section,
  searchQuery,
  onSearchChange,
  onOpenCommandPalette,
  typeFilter,
  onTypeFilterChange,
  sortField,
  sortDirection,
  onSortChange,
  viewMode,
  onViewModeChange,
  onNewNote,
  onNewTask,
  showFloatingButton,
  isFloatingOpen,
  onToggleFloating,
  isOffline,
  saveStatus,
}: TopToolbarProps) {
  const isNoteSection =
    section !== 'tasks' && section !== 'settings';

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-zinc-200/80 bg-white/90 px-3 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/90 md:px-5">
      {/* Left: Current Workspace Title & Status */}
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white md:hidden">
          N
        </span>
        <h1 className="truncate text-[18px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 md:text-[22px]">
          {title}
        </h1>
        {isOffline && (
          <span
            title="Working offline — changes are saved locally"
            className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
          >
            <WifiOff className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Offline</span>
          </span>
        )}
        {saveStatus === 'saving' && (
          <span className="hidden text-[11px] text-zinc-400 sm:inline">Saving…</span>
        )}
        {saveStatus === 'saved' && (
          <span className="hidden text-[11px] text-emerald-600 dark:text-emerald-400 sm:inline">
            Saved
          </span>
        )}
      </div>

      {/* Center/Right Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Compact Search */}
        {section !== 'settings' && (
          <div className="relative hidden sm:block">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search..."
              aria-label="Filter current view"
              className="h-8 w-44 rounded-lg border border-zinc-200 bg-zinc-50/80 pl-8 pr-10 text-[14px] font-normal text-zinc-900 placeholder:text-zinc-400 focus:w-56 focus:border-blue-500 focus:bg-white focus:outline-none transition-all dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Open Command Palette (Ctrl/Cmd + K)"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded border border-zinc-200 bg-white px-1 py-0.5 font-mono text-[9px] text-zinc-400 hover:text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800"
            >
              ⌘K
            </button>
          </div>
        )}

        {/* Filter & Sort Controls (Note views on desktop/tablet) */}
        {isNoteSection && (
          <>
            <select
              value={typeFilter}
              onChange={(e) => onTypeFilterChange(e.target.value as NoteType | 'all')}
              aria-label="Filter by note type"
              className="hidden h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-[14px] font-normal text-zinc-700 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 lg:block"
            >
              <option value="all">All types</option>
              {(Object.keys(NOTE_TYPE_LABELS) as NoteType[]).map((t) => (
                <option key={t} value={t}>
                  {NOTE_TYPE_LABELS[t]}
                </option>
              ))}
            </select>

            <select
              value={`${sortField}:${sortDirection}`}
              onChange={(e) => {
                const [field, dir] = e.target.value.split(':') as [SortField, SortDirection];
                onSortChange(field, dir);
              }}
              aria-label="Sort notes"
              className="hidden h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-[14px] font-normal text-zinc-700 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 md:block"
            >
              <option value="updatedAt:desc">Recently modified</option>
              <option value="createdAt:desc">Newest created</option>
              <option value="createdAt:asc">Oldest created</option>
              <option value="title:asc">Title (A–Z)</option>
              <option value="title:desc">Title (Z–A)</option>
            </select>

            <div className="hidden rounded-lg border border-zinc-200 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-900 sm:inline-flex">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => onViewModeChange('grid')}
                className={`rounded-md p-1.5 ${
                  viewMode === 'grid'
                    ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => onViewModeChange('list')}
                className={`rounded-md p-1.5 ${
                  viewMode === 'list'
                    ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </>
        )}

        {/* Floating Desktop Mode Button (Desktop only) */}
        {showFloatingButton && (
          <IconButton
            size="sm"
            label={isFloatingOpen ? 'Close Floating Mode' : 'Open Floating Mode'}
            active={isFloatingOpen}
            onClick={onToggleFloating}
            className="hidden md:inline-flex"
          >
            <PictureInPicture2 className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        )}

        {/* Primary Action Button */}
        {section === 'tasks' ? (
          <Button
            variant="primary"
            size="sm"
            onClick={onNewTask}
            className="hidden shrink-0 whitespace-nowrap md:inline-flex"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            New
          </Button>
        ) : section !== 'settings' ? (
          <Button
            variant="primary"
            size="sm"
            onClick={onNewNote}
            className="hidden shrink-0 whitespace-nowrap md:inline-flex"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            New
          </Button>
        ) : null}
      </div>
    </header>
  );
}
