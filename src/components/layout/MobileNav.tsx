'use client';

import React from 'react';
import { CheckSquare, Folder, Home, Plus, Search, Settings } from 'lucide-react';
import type { WorkspaceSection } from '@/types';

interface MobileNavProps {
  section: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  onOpenSearch: () => void;
  onOpenFoldersSheet: () => void;
  onNewNote: () => void;
}

export function MobileNav({
  section,
  onSelectSection,
  onOpenSearch,
  onOpenFoldersSheet,
  onNewNote,
}: MobileNavProps) {
  const isHome = section === 'all' || section === 'today' || section === 'pinned';
  const isFolderArea =
    section === 'folder' || section === 'tag' || section === 'archive' || section === 'trash';

  return (
    <>
      {/* Floating Action Button for New Note */}
      {section !== 'settings' && (
        <button
          type="button"
          onClick={onNewNote}
          aria-label="Create new note"
          className="fixed bottom-[74px] right-4 z-40 flex h-13 w-13 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-panel transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:bg-blue-500 md:hidden"
          style={{ width: 52, height: 52 }}
        >
          <Plus className="h-6 w-6" aria-hidden="true" />
        </button>
      )}

      {/* Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200/90 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 md:hidden"
      >
        <div className="grid h-14 grid-cols-5">
          <button
            type="button"
            onClick={() => onSelectSection('all')}
            aria-current={isHome ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              isHome ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('tasks')}
            aria-current={section === 'tasks' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              section === 'tasks'
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <CheckSquare className="h-5 w-5" aria-hidden="true" />
            <span>Tasks</span>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-zinc-500 dark:text-zinc-400"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={onOpenFoldersSheet}
            aria-current={isFolderArea ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              isFolderArea
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <Folder className="h-5 w-5" aria-hidden="true" />
            <span>Folders</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('settings')}
            aria-current={section === 'settings' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              section === 'settings'
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <Settings className="h-5 w-5" aria-hidden="true" />
            <span>Settings</span>
          </button>
        </div>
      </nav>
    </>
  );
}
