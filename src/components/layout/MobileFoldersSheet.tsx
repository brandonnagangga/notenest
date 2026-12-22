'use client';

import React, { useState } from 'react';
import {
  Archive,
  Calendar,
  Download,
  Folder as FolderIcon,
  FolderPlus,
  Hash,
  Pin,
  Trash2,
} from 'lucide-react';
import type { Folder, WorkspaceSection } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface MobileFoldersSheetProps {
  open: boolean;
  onClose: () => void;
  folders: Folder[];
  tags: string[];
  showInstallButton: boolean;
  onSelectSection: (section: WorkspaceSection) => void;
  onSelectFolder: (folderId: string) => void;
  onSelectTag: (tag: string) => void;
  onCreateFolder: (name: string) => Promise<void>;
  onOpenInstallModal: () => void;
}

export function MobileFoldersSheet({
  open,
  onClose,
  folders,
  tags,
  showInstallButton,
  onSelectSection,
  onSelectFolder,
  onSelectTag,
  onCreateFolder,
  onOpenInstallModal,
}: MobileFoldersSheetProps) {
  const [newName, setNewName] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onCreateFolder(newName.trim());
    setNewName('');
  };

  return (
    <Modal open={open} onClose={onClose} title="Workspace & Folders" maxWidthClass="max-w-lg">
      <div className="space-y-5 p-4 pb-8">
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['today', 'Today', Calendar],
              ['pinned', 'Pinned', Pin],
              ['archive', 'Archive', Archive],
              ['trash', 'Trash', Trash2],
            ] as [WorkspaceSection, string, typeof Calendar][]
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectSection(id);
                onClose();
              }}
              className="flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2.5 text-xs font-medium text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
            >
              <Icon className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Folders</p>
          <form onSubmit={handleAdd} className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New folder name..."
              aria-label="New folder name"
              className="h-9 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <Button type="submit" size="sm" variant="primary" disabled={!newName.trim()}>
              <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </Button>
          </form>

          <div className="space-y-1">
            {folders.map((folder) => (
              <button
                key={folder.id}
                type="button"
                onClick={() => {
                  onSelectFolder(folder.id);
                  onClose();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <FolderIcon
                  className="h-4 w-4 shrink-0"
                  style={{ color: folder.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{folder.name}</span>
              </button>
            ))}
          </div>
        </div>

        {tags.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Tags</p>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    onSelectTag(tag);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  <Hash className="h-3 w-3" aria-hidden="true" />
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {showInstallButton && (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              onClose();
              onOpenInstallModal();
            }}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Install NoteNest App
          </Button>
        )}
      </div>
    </Modal>
  );
}
