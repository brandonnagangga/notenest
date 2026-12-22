'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  Note,
  NoteType,
  SharedNoteSnapshot,
  SortDirection,
  SortField,
  Task,
  WorkspaceSection,
} from '@/types';
import { useWorkspace } from '@/context/WorkspaceContext';
import { useToast } from '@/context/ToastContext';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopToolbar } from '@/components/layout/TopToolbar';
import { MobileNav } from '@/components/layout/MobileNav';
import { MobileFoldersSheet } from '@/components/layout/MobileFoldersSheet';
import { NoteBoard } from '@/components/notes/NoteBoard';
import { NoteEditorModal } from '@/components/notes/NoteEditorModal';
import { QuickCaptureModal } from '@/components/notes/QuickCaptureModal';
import { ShareNoteModal } from '@/components/notes/ShareNoteModal';
import { SharedNoteViewer } from '@/components/notes/SharedNoteViewer';
import { TaskWorkspace } from '@/components/tasks/TaskWorkspace';
import { TaskEditorModal } from '@/components/tasks/TaskEditorModal';
import { CommandPalette } from '@/components/search/CommandPalette';
import { FloatingPanel } from '@/components/floating/FloatingPanel';
import { InstallModal } from '@/components/pwa/InstallModal';
import { FloatingInstallButton } from '@/components/pwa/FloatingInstallButton';
import { UpdateBanner } from '@/components/pwa/UpdateBanner';
import { SettingsView } from '@/components/settings/SettingsView';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  applyServiceWorkerUpdate,
  type BeforeInstallPromptEvent,
  detectInstallPlatform,
  type InstallPlatform,
  isMobileDevice,
  isRunningStandalone,
  registerServiceWorker,
} from '@/lib/pwa';
import { copyStylesToPipWindow, isDocumentPipSupported } from '@/lib/pip';
import { decodeNoteShareHash, SHARE_HASH_PREFIX, snapshotToImportedNote } from '@/lib/share';
import { getTodayIsoDate, isTodayIso } from '@/lib/dates';

export function NoteNestApp() {
  const {
    loading,
    notes,
    tasks,
    folders,
    settings,
    allTags,
    saveStatus,
    refreshWorkspace,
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
  } = useWorkspace();

  const { toast } = useToast();

  // Navigation & filter state
  const [section, setSection] = useState<WorkspaceSection>('all');
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<NoteType | 'all'>('all');
  const [sortField, setSortField] = useState<SortField>('updatedAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Modals & sheets
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [sharingNote, setSharingNote] = useState<Note | null>(null);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [mobileFoldersOpen, setMobileFoldersOpen] = useState(false);
  const [taskModalState, setTaskModalState] = useState<{ open: boolean; task: Task | null }>({
    open: false,
    task: null,
  });

  // Destructive confirmation modals
  const [confirmEmptyTrash, setConfirmEmptyTrash] = useState(false);
  const [confirmPermanentDeleteId, setConfirmPermanentDeleteId] = useState<string | null>(null);
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);

  // Shared link viewer state
  const [sharedLinkState, setSharedLinkState] = useState<{
    open: boolean;
    snapshot: SharedNoteSnapshot | null;
    error: string | null;
  }>({ open: false, snapshot: null, error: null });

  // PWA & offline state
  const [isOffline, setIsOffline] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>('desktop');
  const [isInstalled, setIsInstalled] = useState(false);
  const [mobileDevice, setMobileDevice] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [floatingInstallDismissed, setFloatingInstallDismissed] = useState(false);
  const [updateRegistration, setUpdateRegistration] = useState<ServiceWorkerRegistration | null>(
    null
  );
  const [updateDismissed, setUpdateDismissed] = useState(false);

  // Floating desktop mode state (Document PiP or compact fallback)
  const [pipWindow, setPipWindow] = useState<Window | null>(null);
  const [fallbackFloatingOpen, setFallbackFloatingOpen] = useState(false);

  const editingNote = useMemo(
    () => (editingNoteId ? (notes.find((n) => n.id === editingNoteId) ?? null) : null),
    [editingNoteId, notes]
  );

  // Initialize environment, PWA listeners, and Service Worker
  useEffect(() => {
    setIsOffline(!navigator.onLine);
    setPlatform(detectInstallPlatform());
    setIsInstalled(isRunningStandalone());
    setMobileDevice(isMobileDevice());

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      toast({ message: 'NoteNest installed successfully', variant: 'success' });
    };
    const handleResize = () => setMobileDevice(isMobileDevice());

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('resize', handleResize);

    const unregisterSw = registerServiceWorker((reg) => {
      setUpdateRegistration(reg);
      setUpdateDismissed(false);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('resize', handleResize);
      unregisterSw();
    };
  }, [toast]);

  // Listen for URL fragment shared links (#share=...)
  useEffect(() => {
    const inspectHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith(SHARE_HASH_PREFIX)) return;
      const result = decodeNoteShareHash(hash);
      if (result.ok && result.snapshot) {
        setSharedLinkState({ open: true, snapshot: result.snapshot, error: null });
      } else {
        setSharedLinkState({
          open: true,
          snapshot: null,
          error: result.error || 'Malformed shared note link.',
        });
      }
    };

    inspectHash();
    window.addEventListener('hashchange', inspectHash);
    return () => window.removeEventListener('hashchange', inspectHash);
  }, []);

  const handleCloseSharedViewer = useCallback(() => {
    setSharedLinkState({ open: false, snapshot: null, error: null });
    if (window.location.hash.startsWith(SHARE_HASH_PREFIX)) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const handleCreateNewNote = useCallback(async () => {
    const folderId = section === 'folder' ? activeFolderId : null;
    const tags = section === 'tag' && activeTag ? [activeTag] : [];
    const created = await createNote({
      folderId,
      tags,
      pinned: section === 'pinned',
    });
    setEditingNoteId(created.id);
  }, [section, activeFolderId, activeTag, createNote]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod) return;

      const key = e.key.toLowerCase();
      if (key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
        return;
      }

      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (inEditable) return;

      if (key === 'n' && e.shiftKey) {
        e.preventDefault();
        setQuickCaptureOpen(true);
      } else if (key === 'n') {
        e.preventDefault();
        void handleCreateNewNote();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleCreateNewNote]);

  // Close PiP window cleanly if app unmounts
  useEffect(() => {
    return () => {
      if (pipWindow && !pipWindow.closed) {
        pipWindow.close();
      }
    };
  }, [pipWindow]);

  const handleToggleFloating = async () => {
    if (mobileDevice) return;

    if (pipWindow && !pipWindow.closed) {
      pipWindow.close();
      setPipWindow(null);
      return;
    }

    if (fallbackFloatingOpen) {
      setFallbackFloatingOpen(false);
      return;
    }

    if (isDocumentPipSupported() && window.documentPictureInPicture) {
      try {
        const win = await window.documentPictureInPicture.requestWindow({
          width: 380,
          height: 520,
        });
        win.document.title = 'NoteNest Float';
        copyStylesToPipWindow(win);
        win.addEventListener('pagehide', () => {
          setPipWindow(null);
        });
        setPipWindow(win);
        return;
      } catch {
        // Fallback to in-app compact floating panel if request fails
      }
    }

    setFallbackFloatingOpen(true);
    toast({
      message: 'Document Picture-in-Picture is unavailable in this browser. Opened compact floating panel instead.',
    });
  };

  const handleTriggerInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const handleLockWorkspace = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Redirect to /unlock even if offline
    }
    window.location.assign('/unlock');
  };

  // Workspace counts
  const counts = useMemo(() => {
    const activeNotes = notes.filter((n) => !n.trashed && !n.archived);
    const todayIso = getTodayIsoDate();
    const todayNotesCount = activeNotes.filter((n) => {
      const updatedIso = new Date(n.updatedAt).toISOString().slice(0, 10);
      return updatedIso === todayIso;
    }).length;
    const todayTasksCount = tasks.filter(
      (t) => t.status !== 'completed' && isTodayIso(t.dueDate)
    ).length;

    return {
      all: activeNotes.length,
      today: todayNotesCount + todayTasksCount,
      tasks: tasks.filter((t) => t.status !== 'completed').length,
      pinned: activeNotes.filter((n) => n.pinned).length,
      archive: notes.filter((n) => n.archived && !n.trashed).length,
      trash: notes.filter((n) => n.trashed).length,
    };
  }, [notes, tasks]);

  // Filtered and sorted notes for current section
  const visibleNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const todayIso = getTodayIsoDate();

    const filtered = notes.filter((note) => {
      if (section === 'trash') {
        if (!note.trashed) return false;
      } else if (section === 'archive') {
        if (!note.archived || note.trashed) return false;
      } else {
        if (note.trashed || note.archived) return false;
        if (section === 'pinned' && !note.pinned) return false;
        if (section === 'folder' && note.folderId !== activeFolderId) return false;
        if (section === 'tag' && (!activeTag || !note.tags.includes(activeTag))) return false;
        if (section === 'today') {
          const updatedIso = new Date(note.updatedAt).toISOString().slice(0, 10);
          if (updatedIso !== todayIso && !note.pinned) return false;
        }
      }

      if (typeFilter !== 'all' && note.type !== typeFilter) return false;

      if (q) {
        const match =
          note.title.toLowerCase().includes(q) ||
          note.plainText.toLowerCase().includes(q) ||
          note.tags.some((t) => t.toLowerCase().includes(q));
        if (!match) return false;
      }

      return true;
    });

    return filtered.sort((a, b) => {
      if (sortField === 'title') {
        const cmp = (a.title || 'Untitled').localeCompare(b.title || 'Untitled');
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      const diff = a[sortField] - b[sortField];
      return sortDirection === 'asc' ? diff : -diff;
    });
  }, [notes, section, activeFolderId, activeTag, typeFilter, searchQuery, sortField, sortDirection]);

  const workspaceTitle = useMemo(() => {
    switch (section) {
      case 'all':
        return 'All Notes';
      case 'today':
        return 'Today';
      case 'tasks':
        return 'Tasks';
      case 'pinned':
        return 'Pinned';
      case 'archive':
        return 'Archive';
      case 'trash':
        return 'Trash';
      case 'settings':
        return 'Settings';
      case 'folder':
        return folders.find((f) => f.id === activeFolderId)?.name ?? 'Folder';
      case 'tag':
        return activeTag ? `#${activeTag}` : 'Tag';
      default:
        return 'NoteNest';
    }
  }, [section, folders, activeFolderId, activeTag]);

  const showFloatingButton = !mobileDevice;
  const isFloatingOpen = Boolean(pipWindow && !pipWindow.closed) || fallbackFloatingOpen;
  const showInstallButton = !isInstalled;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] dark:bg-[#0F1115]">
        <div className="flex items-center gap-2.5 text-sm text-zinc-500 dark:text-zinc-400">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <span>Loading your local workspace…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-[#FAFAFA] text-zinc-900 dark:bg-[#0F1115] dark:text-zinc-100">
      {/* Desktop Collapsible Left Sidebar */}
      <Sidebar
        collapsed={settings.sidebarCollapsed}
        onToggleCollapse={() =>
          void updateSettings({ sidebarCollapsed: !settings.sidebarCollapsed })
        }
        section={section}
        activeFolderId={activeFolderId}
        activeTag={activeTag}
        folders={folders}
        tags={allTags}
        counts={counts}
        showInstallButton={showInstallButton}
        onSelectSection={(next) => {
          setSection(next);
          if (next !== 'folder') setActiveFolderId(null);
          if (next !== 'tag') setActiveTag(null);
        }}
        onSelectFolder={(folderId) => {
          setActiveFolderId(folderId);
          setActiveTag(null);
          setSection('folder');
        }}
        onSelectTag={(tag) => {
          setActiveTag(tag);
          setActiveFolderId(null);
          setSection('tag');
        }}
        onQuickCapture={() => setQuickCaptureOpen(true)}
        onCreateFolder={async (name) => {
          await createFolder(name);
          toast({ message: `Folder "${name}" created`, variant: 'success' });
        }}
        onRenameFolder={async (id, name) => {
          await updateFolder(id, { name });
        }}
        onDeleteFolder={async (id) => {
          setConfirmDeleteFolderId(id);
        }}
        onReorderFolders={reorderFolders}
        onDropNoteToFolder={(noteId, folderId) => {
          void updateNote(noteId, { folderId, archived: false, trashed: false });
          const folder = folders.find((f) => f.id === folderId);
          toast({ message: `Moved note to ${folder?.name ?? 'folder'}` });
        }}
        onOpenInstallModal={() => setInstallModalOpen(true)}
        onLockWorkspace={() => void handleLockWorkspace()}
      />

      {/* Right Column: Update Banner + Top Toolbar + Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <UpdateBanner
          visible={Boolean(updateRegistration && !updateDismissed)}
          onUpdate={() => applyServiceWorkerUpdate(updateRegistration)}
          onDismiss={() => setUpdateDismissed(true)}
        />

        <TopToolbar
          title={workspaceTitle}
          section={section}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          typeFilter={typeFilter}
          onTypeFilterChange={setTypeFilter}
          sortField={sortField}
          sortDirection={sortDirection}
          onSortChange={(field, dir) => {
            setSortField(field);
            setSortDirection(dir);
          }}
          viewMode={settings.defaultView}
          onViewModeChange={(mode) => void updateSettings({ defaultView: mode })}
          onNewNote={() => void handleCreateNewNote()}
          onNewTask={() => setTaskModalState({ open: true, task: null })}
          showFloatingButton={showFloatingButton}
          isFloatingOpen={isFloatingOpen}
          onToggleFloating={() => void handleToggleFloating()}
          isOffline={isOffline}
          saveStatus={saveStatus}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3.5 pb-24 pt-4 md:px-6 md:pb-8 md:pt-5">
          {section === 'settings' ? (
            <SettingsView
              settings={settings}
              isOffline={isOffline}
              isInstalled={isInstalled}
              onUpdateSettings={updateSettings}
              onOpenInstallModal={() => setInstallModalOpen(true)}
              onClearAllData={clearAllWorkspaceData}
              onRefreshWorkspace={refreshWorkspace}
            />
          ) : section === 'tasks' ? (
            <TaskWorkspace
              tasks={tasks}
              folders={folders}
              viewMode={settings.taskView}
              searchQuery={searchQuery}
              onChangeViewMode={(mode) => void updateSettings({ taskView: mode })}
              onQuickCreateTask={async (title, dueDate) => {
                await createTask({ title, dueDate });
              }}
              onOpenTask={(task) => setTaskModalState({ open: true, task })}
              onNewTaskModal={() => setTaskModalState({ open: true, task: null })}
              onToggleComplete={(id) => void toggleTaskComplete(id)}
              onUpdateTaskStatus={(id, status) => void updateTask(id, { status })}
              onDeleteTask={(id) => void deleteTask(id)}
            />
          ) : section === 'today' ? (
            <div className="space-y-8">
              <section aria-label="Today's tasks">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Today&apos;s Tasks
                </h2>
                <TaskWorkspace
                  tasks={tasks}
                  folders={folders}
                  viewMode="list"
                  initialFilter="today"
                  searchQuery={searchQuery}
                  onChangeViewMode={(mode) => void updateSettings({ taskView: mode })}
                  onQuickCreateTask={async (title, dueDate) => {
                    await createTask({ title, dueDate: dueDate ?? getTodayIsoDate() });
                  }}
                  onOpenTask={(task) => setTaskModalState({ open: true, task })}
                  onNewTaskModal={() => setTaskModalState({ open: true, task: null })}
                  onToggleComplete={(id) => void toggleTaskComplete(id)}
                  onUpdateTaskStatus={(id, status) => void updateTask(id, { status })}
                  onDeleteTask={(id) => void deleteTask(id)}
                />
              </section>

              <section aria-label="Today's and pinned notes">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Focus Notes
                </h2>
                <NoteBoard
                  notes={visibleNotes}
                  folders={folders}
                  viewMode={settings.defaultView}
                  density={settings.density}
                  emptyTitle="No notes for today yet"
                  emptyDescription="Pinned notes and notes you edit today appear here for quick focus."
                  onCreateNote={() => void handleCreateNewNote()}
                  onOpenNote={(note) => setEditingNoteId(note.id)}
                  onTogglePin={(id) => void togglePinNote(id)}
                  onToggleArchive={(id) => void toggleArchiveNote(id)}
                  onDuplicate={(id) => void duplicateNote(id)}
                  onTrash={(id) => void trashNote(id)}
                  onRestore={(id) => void restoreNote(id)}
                  onPermanentDelete={(id) => setConfirmPermanentDeleteId(id)}
                  onShare={(note) => setSharingNote(note)}
                  onToggleChecklistItem={(note, itemId) => {
                    const next = note.checklistItems.map((c) =>
                      c.id === itemId ? { ...c, checked: !c.checked } : c
                    );
                    void updateNote(note.id, { checklistItems: next });
                  }}
                  onReorderNotes={(ids) => void reorderNotes(ids)}
                />
              </section>
            </div>
          ) : (
            <NoteBoard
              notes={visibleNotes}
              folders={folders}
              viewMode={settings.defaultView}
              density={settings.density}
              isTrashView={section === 'trash'}
              emptyTitle={
                searchQuery
                  ? 'No matching notes'
                  : section === 'trash'
                    ? 'Trash is empty'
                    : section === 'archive'
                      ? 'No archived notes'
                      : section === 'pinned'
                        ? 'No pinned notes'
                        : 'Your workspace is ready'
              }
              emptyDescription={
                searchQuery
                  ? 'Try adjusting your search keywords or filters.'
                  : section === 'trash'
                    ? 'Deleted notes appear here before permanent removal.'
                    : section === 'archive'
                      ? 'Archive notes you want to keep out of your active workspace.'
                      : 'Create your first note, checklist, saved links list, or code snippet.'
              }
              onCreateNote={
                section === 'trash' || section === 'archive'
                  ? undefined
                  : () => void handleCreateNewNote()
              }
              onOpenNote={(note) => setEditingNoteId(note.id)}
              onTogglePin={(id) => void togglePinNote(id)}
              onToggleArchive={(id) => void toggleArchiveNote(id)}
              onDuplicate={(id) => void duplicateNote(id)}
              onTrash={(id) => void trashNote(id)}
              onRestore={(id) => void restoreNote(id)}
              onPermanentDelete={(id) => setConfirmPermanentDeleteId(id)}
              onEmptyTrash={section === 'trash' ? () => setConfirmEmptyTrash(true) : undefined}
              onShare={(note) => setSharingNote(note)}
              onToggleChecklistItem={(note, itemId) => {
                const next = note.checklistItems.map((c) =>
                  c.id === itemId ? { ...c, checked: !c.checked } : c
                );
                void updateNote(note.id, { checklistItems: next });
              }}
              onReorderNotes={(ids) => void reorderNotes(ids)}
            />
          )}
        </main>
      </div>

      {/* Dedicated Mobile Bottom Navigation + FAB */}
      <MobileNav
        section={section}
        onSelectSection={(next) => {
          setSection(next);
          if (next !== 'folder') setActiveFolderId(null);
          if (next !== 'tag') setActiveTag(null);
        }}
        onOpenSearch={() => setCommandPaletteOpen(true)}
        onOpenFoldersSheet={() => setMobileFoldersOpen(true)}
        onNewNote={() =>
          section === 'tasks'
            ? setTaskModalState({ open: true, task: null })
            : void handleCreateNewNote()
        }
      />

      {/* Modals & Sheets */}
      <MobileFoldersSheet
        open={mobileFoldersOpen}
        onClose={() => setMobileFoldersOpen(false)}
        folders={folders}
        tags={allTags}
        showInstallButton={showInstallButton}
        onSelectSection={(next) => {
          setSection(next);
          if (next !== 'folder') setActiveFolderId(null);
          if (next !== 'tag') setActiveTag(null);
        }}
        onSelectFolder={(folderId) => {
          setActiveFolderId(folderId);
          setSection('folder');
        }}
        onSelectTag={(tag) => {
          setActiveTag(tag);
          setSection('tag');
        }}
        onCreateFolder={async (name) => {
          await createFolder(name);
          toast({ message: `Folder "${name}" created`, variant: 'success' });
        }}
        onOpenInstallModal={() => setInstallModalOpen(true)}
      />

      <NoteEditorModal
        note={editingNote}
        folders={folders}
        saveStatus={saveStatus}
        onClose={() => setEditingNoteId(null)}
        onUpdate={updateNote}
        onDuplicate={async (id) => {
          const copy = await duplicateNote(id);
          if (copy) setEditingNoteId(copy.id);
        }}
        onTrash={trashNote}
        onRestore={restoreNote}
        onPermanentDelete={async (id) => {
          setConfirmPermanentDeleteId(id);
        }}
        onShare={(note) => setSharingNote(note)}
      />

      <QuickCaptureModal
        open={quickCaptureOpen}
        onClose={() => setQuickCaptureOpen(false)}
        folders={folders}
        defaultFolderId={section === 'folder' ? activeFolderId : null}
        defaultColor={settings.defaultNoteColor}
        onCapture={async (data) => {
          await createNote(data);
          toast({ message: 'Note captured', variant: 'success' });
        }}
      />

      <ShareNoteModal note={sharingNote} onClose={() => setSharingNote(null)} />

      <SharedNoteViewer
        open={sharedLinkState.open}
        snapshot={sharedLinkState.snapshot}
        error={sharedLinkState.error}
        onImport={async (snapshot) => {
          const imported = snapshotToImportedNote(snapshot);
          await importNoteObject(imported);
          setSection('all');
          setEditingNoteId(imported.id);
          toast({ message: 'Imported a copy into your workspace', variant: 'success' });
        }}
        onClose={handleCloseSharedViewer}
      />

      <TaskEditorModal
        open={taskModalState.open}
        task={taskModalState.task}
        folders={folders}
        defaultFolderId={section === 'folder' ? activeFolderId : null}
        defaultDueDate={section === 'today' ? getTodayIsoDate() : null}
        onClose={() => setTaskModalState({ open: false, task: null })}
        onSave={async (data) => {
          if (data.id) {
            await updateTask(data.id, data);
          } else {
            await createTask(data);
          }
        }}
        onDelete={deleteTask}
      />

      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        notes={notes}
        tasks={tasks}
        folders={folders}
        tags={allTags}
        onOpenNote={(note) => setEditingNoteId(note.id)}
        onOpenTask={(task) => setTaskModalState({ open: true, task })}
        onSelectFolder={(folderId) => {
          setActiveFolderId(folderId);
          setSection('folder');
        }}
        onSelectTag={(tag) => {
          setActiveTag(tag);
          setSection('tag');
        }}
        onCreateNote={() => void handleCreateNewNote()}
        onQuickCapture={() => setQuickCaptureOpen(true)}
      />

      <InstallModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        platform={platform}
        isInstalled={isInstalled}
        canPromptInstall={Boolean(deferredPrompt)}
        onTriggerInstall={handleTriggerInstall}
      />

      <FloatingInstallButton
        visible={showInstallButton && !floatingInstallDismissed}
        canPromptInstall={Boolean(deferredPrompt)}
        shiftLeftForFloatingPanel={fallbackFloatingOpen && !mobileDevice}
        onClick={() => {
          if (deferredPrompt) {
            void handleTriggerInstall();
          } else {
            setInstallModalOpen(true);
          }
        }}
        onDismiss={() => setFloatingInstallDismissed(true)}
      />

      {/* Destructive Confirmations */}
      <ConfirmDialog
        open={confirmEmptyTrash}
        title="Empty Trash?"
        message="All notes currently in Trash will be permanently deleted. This cannot be undone."
        confirmLabel="Empty Trash"
        danger
        onConfirm={async () => {
          await emptyTrash();
          setConfirmEmptyTrash(false);
        }}
        onCancel={() => setConfirmEmptyTrash(false)}
      />

      <ConfirmDialog
        open={Boolean(confirmPermanentDeleteId)}
        title="Delete Note Permanently?"
        message="This note will be permanently removed from this device and cannot be recovered."
        confirmLabel="Delete Forever"
        danger
        onConfirm={async () => {
          if (confirmPermanentDeleteId) {
            await permanentlyDeleteNote(confirmPermanentDeleteId);
            if (editingNoteId === confirmPermanentDeleteId) setEditingNoteId(null);
          }
          setConfirmPermanentDeleteId(null);
        }}
        onCancel={() => setConfirmPermanentDeleteId(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteFolderId)}
        title="Delete Folder?"
        message="The folder will be removed. Notes and tasks inside it will remain safely in All Notes."
        confirmLabel="Delete Folder"
        danger
        onConfirm={async () => {
          if (confirmDeleteFolderId) {
            await deleteFolder(confirmDeleteFolderId);
            if (activeFolderId === confirmDeleteFolderId) {
              setActiveFolderId(null);
              setSection('all');
            }
          }
          setConfirmDeleteFolderId(null);
        }}
        onCancel={() => setConfirmDeleteFolderId(null)}
      />

      {/* Floating Desktop Mode: Document PiP Portal */}
      {pipWindow &&
        !pipWindow.closed &&
        createPortal(
          <FloatingPanel
            mode="pip"
            notes={notes}
            tasks={tasks}
            onUpdateNote={updateNote}
            onCreateQuickNote={(title, content) => createNote({ title, content, pinned: true })}
            onToggleTaskComplete={toggleTaskComplete}
            onReturnToApp={() => {
              window.focus();
              pipWindow.close();
              setPipWindow(null);
            }}
            onClose={() => {
              pipWindow.close();
              setPipWindow(null);
            }}
          />,
          pipWindow.document.body
        )}

      {/* Floating Desktop Mode: Compact Fallback Panel */}
      {fallbackFloatingOpen && !mobileDevice && (
        <FloatingPanel
          mode="fallback"
          notes={notes}
          tasks={tasks}
          onUpdateNote={updateNote}
          onCreateQuickNote={(title, content) => createNote({ title, content, pinned: true })}
          onToggleTaskComplete={toggleTaskComplete}
          onReturnToApp={() => setFallbackFloatingOpen(false)}
          onClose={() => setFallbackFloatingOpen(false)}
        />
      )}
    </div>
  );
}
