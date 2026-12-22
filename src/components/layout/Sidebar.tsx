'use client';

import React, { useState } from 'react';
import {
  Archive,
  Calendar,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Folder as FolderIcon,
  FolderPlus,
  Hash,
  Lock,
  Pencil,
  Pin,
  Settings,
  Trash2,
  X,
  Zap,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import type { Folder, WorkspaceSection } from '@/types';
import { IconButton } from '@/components/ui/Button';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  section: WorkspaceSection;
  activeFolderId: string | null;
  activeTag: string | null;
  folders: Folder[];
  tags: string[];
  counts: {
    all: number;
    today: number;
    tasks: number;
    pinned: number;
    archive: number;
    trash: number;
  };
  showInstallButton: boolean;
  onSelectSection: (section: WorkspaceSection) => void;
  onSelectFolder: (folderId: string) => void;
  onSelectTag: (tag: string) => void;
  onQuickCapture: () => void;
  onCreateFolder: (name: string) => Promise<void>;
  onRenameFolder: (id: string, name: string) => Promise<void>;
  onDeleteFolder: (id: string) => Promise<void>;
  onReorderFolders: (orderedIds: string[]) => Promise<void>;
  onDropNoteToFolder: (noteId: string, folderId: string) => void;
  onOpenInstallModal: () => void;
  onLockWorkspace: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  section,
  activeFolderId,
  activeTag,
  folders,
  tags,
  counts,
  showInstallButton,
  onSelectSection,
  onSelectFolder,
  onSelectTag,
  onQuickCapture,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onReorderFolders,
  onDropNoteToFolder,
  onOpenInstallModal,
  onLockWorkspace,
}: SidebarProps) {
  const [addingFolder, setAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState('');
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);

  const handleCreateFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await onCreateFolder(newFolderName.trim());
    setNewFolderName('');
    setAddingFolder(false);
  };

  const handleRenameSubmit = async (id: string) => {
    if (editingFolderName.trim()) {
      await onRenameFolder(id, editingFolderName.trim());
    }
    setEditingFolderId(null);
  };

  const moveFolder = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= folders.length) return;
    const ids = folders.map((f) => f.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    void onReorderFolders(ids);
  };

  const navItems: {
    id: WorkspaceSection;
    label: string;
    icon: typeof FileText;
    count?: number;
  }[] = [
    { id: 'all', label: 'All Notes', icon: FileText, count: counts.all },
    { id: 'today', label: 'Today', icon: Calendar, count: counts.today },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare, count: counts.tasks },
    { id: 'pinned', label: 'Pinned', icon: Pin, count: counts.pinned },
    { id: 'archive', label: 'Archive', icon: Archive, count: counts.archive },
    { id: 'trash', label: 'Trash', icon: Trash2, count: counts.trash },
  ];

  return (
    <aside
      aria-label="Workspace navigation"
      className={`hidden shrink-0 flex-col border-r border-zinc-200/80 bg-white transition-all duration-200 dark:border-zinc-800 dark:bg-zinc-950 md:flex ${
        collapsed ? 'w-[68px]' : 'w-60'
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between border-b border-zinc-100 px-3 dark:border-zinc-800/80">
        <button
          type="button"
          onClick={() => onSelectSection('all')}
          className="flex items-center gap-2.5 overflow-hidden rounded-lg p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white shadow-sm">
            N
          </span>
          {!collapsed && (
            <span className="truncate text-[18px] font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              NoteNest
            </span>
          )}
        </button>

        <IconButton
          size="sm"
          label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggleCollapse}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          )}
        </IconButton>
      </div>

      {/* Quick Capture CTA */}
      <div className="p-2.5">
        <button
          type="button"
          onClick={onQuickCapture}
          title="Quick Capture (Ctrl/Cmd + Shift + N)"
          className={`flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-[14px] font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:bg-blue-500 dark:hover:bg-blue-600 ${
            collapsed ? 'h-9 px-0' : 'h-9 px-3'
          }`}
        >
          <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Quick Capture</span>}
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 pb-4">
        <ul className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    active
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && (
                    <>
                      <span className="flex-1 truncate text-left">{item.label}</span>
                      {item.count !== undefined && item.count > 0 && (
                        <span
                          className={`text-[11px] ${
                            active
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-zinc-400 dark:text-zinc-500'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {/* Folders */}
        {!collapsed && (
          <div>
            <div className="mb-1 flex items-center justify-between px-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Folders
              </span>
              <button
                type="button"
                aria-label="Create folder"
                title="Create folder"
                onClick={() => setAddingFolder((v) => !v)}
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {addingFolder && (
              <form onSubmit={handleCreateFolderSubmit} className="mb-1.5 flex items-center gap-1 px-1">
                <input
                  type="text"
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name"
                  aria-label="New folder name"
                  className="h-7 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-xs focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <button
                  type="submit"
                  aria-label="Save folder"
                  className="rounded-md p-1 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/60"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Cancel folder"
                  onClick={() => {
                    setAddingFolder(false);
                    setNewFolderName('');
                  }}
                  className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            )}

            <ul className="space-y-0.5">
              {folders.length === 0 && !addingFolder && (
                <li className="px-2.5 py-1.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                  No folders yet
                </li>
              )}
              {folders.map((folder, index) => {
                const isActive = section === 'folder' && activeFolderId === folder.id;
                const isEditing = editingFolderId === folder.id;
                const isDragOver = dragOverFolderId === folder.id;

                return (
                  <li
                    key={folder.id}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverFolderId(folder.id);
                    }}
                    onDragLeave={() => setDragOverFolderId(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverFolderId(null);
                      const noteId = e.dataTransfer.getData('text/notenest-note-id');
                      if (noteId) onDropNoteToFolder(noteId, folder.id);
                    }}
                    className={`group flex items-center gap-1 rounded-xl px-2 py-1.5 transition-colors ${
                      isDragOver
                        ? 'bg-blue-100 ring-1 ring-blue-400 dark:bg-blue-950/80'
                        : isActive
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900'
                    }`}
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleRenameSubmit(folder.id);
                        }}
                        className="flex flex-1 items-center gap-1"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingFolderName}
                          onChange={(e) => setEditingFolderName(e.target.value)}
                          onBlur={() => void handleRenameSubmit(folder.id)}
                          aria-label="Rename folder"
                          className="h-6 min-w-0 flex-1 rounded border border-blue-400 bg-white px-1.5 text-xs text-zinc-900 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectFolder(folder.id)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left text-[14px] font-medium"
                        >
                          <FolderIcon
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: folder.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{folder.name}</span>
                        </button>

                        <div className="hidden items-center gap-0.5 group-hover:flex group-focus-within:flex">
                          {index > 0 && (
                            <button
                              type="button"
                              aria-label={`Move ${folder.name} up`}
                              onClick={() => moveFolder(index, -1)}
                              className="rounded p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                            >
                              <ArrowUp className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                          {index < folders.length - 1 && (
                            <button
                              type="button"
                              aria-label={`Move ${folder.name} down`}
                              onClick={() => moveFolder(index, 1)}
                              className="rounded p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                            >
                              <ArrowDown className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Rename ${folder.name}`}
                            onClick={() => {
                              setEditingFolderId(folder.id);
                              setEditingFolderName(folder.name);
                            }}
                            className="rounded p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${folder.name}`}
                            onClick={() => void onDeleteFolder(folder.id)}
                            className="rounded p-0.5 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Tags */}
        {!collapsed && tags.length > 0 && (
          <div>
            <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Tags
            </p>
            <div className="flex flex-wrap gap-1 px-1.5">
              {tags.map((tag) => {
                const active = section === 'tag' && activeTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onSelectTag(tag)}
                    className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Hash className="h-2.5 w-2.5" aria-hidden="true" />
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Bottom Footer: Install + Settings */}
      <div className="space-y-1 border-t border-zinc-100 p-2.5 dark:border-zinc-800/80">
        {showInstallButton && (
          <button
            type="button"
            onClick={onOpenInstallModal}
            title="Install NoteNest App"
            className={`flex w-full items-center gap-2.5 rounded-xl bg-zinc-100 px-2.5 py-2 text-[14px] font-medium text-zinc-800 transition-colors hover:bg-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 ${
              collapsed ? 'justify-center px-0' : ''
            }`}
          >
            <Download className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            {!collapsed && <span className="truncate">Install App</span>}
          </button>
        )}

        <button
          type="button"
          onClick={onLockWorkspace}
          title={collapsed ? 'Lock Workspace' : undefined}
          className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[14px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100 ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Lock App</span>}
        </button>

        <button
          type="button"
          onClick={() => onSelectSection('settings')}
          title={collapsed ? 'Settings' : undefined}
          aria-current={section === 'settings' ? 'page' : undefined}
          className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[14px] font-medium transition-colors ${
            section === 'settings'
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
              : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
          } ${collapsed ? 'justify-center px-0' : ''}`}
        >
          <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Settings</span>}
        </button>
      </div>
    </aside>
  );
}
