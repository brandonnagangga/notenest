'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDrive,
  Info,
  Keyboard,
  Laptop,
  Moon,
  Shield,
  Sun,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { AppSettings, NoteColor, NoteDensity, ThemeMode, ViewMode, WorkspaceBackup } from '@/types';
import { APP_VERSION, NOTE_COLORS } from '@/lib/constants';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import {
  createWorkspaceBackup,
  importWorkspaceBackup,
  triggerFileDownload,
  validateBackupJson,
} from '@/lib/backup';
import { formatBytes, getStorageStatus, requestPersistentStorage, type StorageStatus } from '@/lib/db/storage';
import { broadcastWorkspaceUpdate } from '@/lib/db/sync';
import { useToast } from '@/context/ToastContext';

interface SettingsViewProps {
  settings: AppSettings;
  isOffline: boolean;
  isInstalled: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onOpenInstallModal: () => void;
  onClearAllData: () => Promise<void>;
  onRefreshWorkspace: () => Promise<void>;
}

export function SettingsView({
  settings,
  isOffline,
  isInstalled,
  onUpdateSettings,
  onOpenInstallModal,
  onClearAllData,
  onRefreshWorkspace,
}: SettingsViewProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');

  // Import preview state
  const [pendingBackup, setPendingBackup] = useState<{
    backup: WorkspaceBackup;
    summary: {
      schemaVersion: number;
      exportedAt: string;
      notesCount: number;
      tasksCount: number;
      foldersCount: number;
    };
  } | null>(null);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  const refreshStorage = async () => {
    const status = await getStorageStatus();
    setStorageStatus(status);
  };

  useEffect(() => {
    void refreshStorage();
  }, []);

  const handleRequestPersistence = async () => {
    const granted = await requestPersistentStorage();
    await refreshStorage();
    toast({
      message: granted
        ? 'Persistent local storage granted by browser.'
        : 'Browser manages storage persistence automatically on this device.',
      variant: granted ? 'success' : 'default',
    });
  };

  const handleExportBackup = async () => {
    try {
      const backup = await createWorkspaceBackup();
      const dateStr = new Date().toISOString().slice(0, 10);
      triggerFileDownload(
        `notenest-backup-${dateStr}.json`,
        JSON.stringify(backup, null, 2),
        'application/json;charset=utf-8'
      );
      toast({ message: 'Workspace backup exported as JSON', variant: 'success' });
    } catch {
      toast({ message: 'Failed to export workspace backup.', variant: 'error' });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const validation = validateBackupJson(text);
      if (!validation.valid || !validation.backup || !validation.summary) {
        toast({ message: validation.error || 'Invalid backup file.', variant: 'error' });
        return;
      }
      setPendingBackup({ backup: validation.backup, summary: validation.summary });
    } catch {
      toast({ message: 'Could not read the selected file.', variant: 'error' });
    }
  };

  const handleImport = async (mode: 'merge' | 'replace') => {
    if (!pendingBackup) return;
    try {
      const result = await importWorkspaceBackup(pendingBackup.backup, mode);
      broadcastWorkspaceUpdate();
      await onRefreshWorkspace();
      await refreshStorage();
      setPendingBackup(null);
      setConfirmReplaceOpen(false);
      toast({
        message: `Imported ${result.importedNotes} notes, ${result.importedTasks} tasks, and ${result.importedFolders} folders.`,
        variant: 'success',
      });
    } catch {
      toast({
        message: 'Import failed. Your existing workspace data was not modified.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      {/* APPEARANCE */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-card dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-[18px] font-semibold text-zinc-900 dark:text-zinc-100">Appearance</h2>
        <p className="mt-0.5 text-[13px] font-normal text-zinc-500 dark:text-zinc-400">
          Customize theme, layout density, and defaults for new notes.
        </p>

        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">Theme</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Choose light, dark, or match your device setting.
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-700 dark:bg-zinc-950">
              {(
                [
                  ['light', 'Light', Sun],
                  ['dark', 'Dark', Moon],
                  ['system', 'System', Laptop],
                ] as [ThemeMode, string, typeof Sun][]
              ).map(([mode, label, Icon]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => void onUpdateSettings({ theme: mode })}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    settings.theme === mode
                      ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div>
              <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">Note Density</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Adjust card padding across the workspace.
              </p>
            </div>
            <select
              value={settings.density}
              aria-label="Note density"
              onChange={(e) => void onUpdateSettings({ density: e.target.value as NoteDensity })}
              className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-xs text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="compact">Compact</option>
              <option value="comfortable">Comfortable</option>
              <option value="spacious">Spacious</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div>
              <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">Default View</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Choose grid cards or compact list layout.
              </p>
            </div>
            <select
              value={settings.defaultView}
              aria-label="Default note view"
              onChange={(e) => void onUpdateSettings({ defaultView: e.target.value as ViewMode })}
              className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-xs text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="grid">Grid</option>
              <option value="list">List</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div>
              <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                Default Note Color
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Applied automatically to newly created notes.
              </p>
            </div>
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Default note color">
              {(Object.keys(NOTE_COLORS) as NoteColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={settings.defaultNoteColor === c}
                  aria-label={NOTE_COLORS[c].label}
                  onClick={() => void onUpdateSettings({ defaultNoteColor: c })}
                  className={`h-6 w-6 rounded-full border transition-transform ${
                    NOTE_COLORS[c].swatch
                  } ${
                    settings.defaultNoteColor === c
                      ? 'scale-110 ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-zinc-900'
                      : ''
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* APPLICATION */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-card dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-[18px] font-semibold text-zinc-900 dark:text-zinc-100">Application</h2>
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                Install NoteNest App
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isInstalled
                  ? 'Currently running as an installed standalone app.'
                  : 'Install NoteNest on your desktop or home screen for offline access.'}
              </p>
            </div>
            <Button size="sm" variant={isInstalled ? 'secondary' : 'primary'} onClick={onOpenInstallModal}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {isInstalled ? 'Installation Info' : 'Install App'}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
              {isOffline ? (
                <WifiOff className="h-4 w-4 text-amber-500" aria-hidden="true" />
              ) : (
                <Wifi className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              )}
              <span>Connection status: {isOffline ? 'Offline (Local Mode)' : 'Online'}</span>
            </div>
            <span className="text-xs text-zinc-400">Version {APP_VERSION}</span>
          </div>

          <div className="border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200">
              <Keyboard className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <span>Keyboard Shortcuts</span>
            </div>
            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              {[
                ['Global Search', 'Ctrl / Cmd + K'],
                ['New Note', 'Ctrl / Cmd + N'],
                ['Quick Capture', 'Ctrl / Cmd + Shift + N'],
                ['Close Modal / Panel', 'Esc'],
              ].map(([action, keys]) => (
                <div
                  key={action}
                  className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-950"
                >
                  <span className="text-zinc-600 dark:text-zinc-400">{action}</span>
                  <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* DATA MANAGEMENT */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-card dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h2 className="text-[18px] font-semibold text-zinc-900 dark:text-zinc-100">Data Management</h2>
        </div>

        <div className="mt-4 space-y-4">
          {/* Storage Usage */}
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                Local Storage Estimate
              </span>
              <span className="text-zinc-500 dark:text-zinc-400">
                {storageStatus?.supported
                  ? `${formatBytes(storageStatus.usageBytes)} used of ${formatBytes(
                      storageStatus.quotaBytes
                    )}`
                  : 'Storage estimate unavailable in this browser'}
              </span>
            </div>
            {storageStatus?.supported && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className="h-full bg-blue-600 transition-all dark:bg-blue-400"
                  style={{ width: `${Math.max(1, Math.min(100, storageStatus.usagePercent))}%` }}
                />
              </div>
            )}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${
                    storageStatus?.persisted ? 'text-emerald-500' : 'text-zinc-400'
                  }`}
                  aria-hidden="true"
                />
                Persistent storage:{' '}
                <strong>{storageStatus?.persisted ? 'Granted' : 'Standard browser policy'}</strong>
              </span>
              {!storageStatus?.persisted && (
                <Button size="sm" variant="secondary" onClick={handleRequestPersistence}>
                  Request Persistence
                </Button>
              )}
            </div>
          </div>

          {/* Backup & Restore */}
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" size="md" onClick={handleExportBackup}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Export Backup (JSON)
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import Backup
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            <strong>Backup recommendation:</strong> Export a JSON backup regularly, especially before
            clearing browser site data, switching devices, or uninstalling the browser.
          </p>

          {/* Danger Zone */}
          <div className="border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-rose-700 dark:text-rose-400">
                  Clear All Workspace Data
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Permanently deletes all local notes, tasks, and folders on this device.
                </p>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setClearConfirmText('');
                  setConfirmClearOpen(true);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear All Data
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* PRIVACY & LIMITATIONS */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-card dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h2 className="text-[18px] font-semibold text-zinc-900 dark:text-zinc-100">
            Privacy & Local Storage Notice
          </h2>
        </div>
        <ul className="mt-3 space-y-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
          <li className="flex items-start gap-2">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <span>
              <strong>Local-only storage:</strong> NoteNest stores your notes, tasks, folders, and
              preferences exclusively in IndexedDB on this browser and device. There is no cloud
              server or account tracking.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <span>
              <strong>Device-specific persistence:</strong> Your data survives browser restarts,
              device reboots, and offline sessions, but it will not automatically sync to other
              devices and can be erased if you clear browser site data or uninstall the browser with
              data removal.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <span>
              <strong>Shared links:</strong> Sharing encodes a read-only snapshot of a single note
              in the URL fragment. Anyone with that link can read the note snapshot.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
            <span>
              <strong>Sensitive data warning:</strong> Do not store passwords, banking credentials,
              private keys, or highly sensitive secrets in NoteNest. Use a dedicated password
              manager for credentials.
            </span>
          </li>
        </ul>
      </section>

      {/* Import Preview Modal */}
      <Modal
        open={Boolean(pendingBackup)}
        onClose={() => setPendingBackup(null)}
        title="Import Workspace Backup"
        description="Review the backup contents before importing."
        maxWidthClass="max-w-md"
      >
        {pendingBackup && (
          <div className="space-y-4 p-4">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-950">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">Backup Summary</p>
              <dl className="mt-2 grid grid-cols-2 gap-y-1.5 text-zinc-600 dark:text-zinc-300">
                <dt>Notes:</dt>
                <dd className="font-medium text-right">{pendingBackup.summary.notesCount}</dd>
                <dt>Tasks:</dt>
                <dd className="font-medium text-right">{pendingBackup.summary.tasksCount}</dd>
                <dt>Folders:</dt>
                <dd className="font-medium text-right">{pendingBackup.summary.foldersCount}</dd>
                <dt>Schema version:</dt>
                <dd className="font-medium text-right">v{pendingBackup.summary.schemaVersion}</dd>
              </dl>
            </div>

            <div className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <p>
                <strong>Merge</strong> keeps all existing data and safely adds imported items (with
                fresh IDs if any conflict).
              </p>
              <p>
                <strong>Replace</strong> overwrites your entire current workspace with this backup.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="secondary" onClick={() => setPendingBackup(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={() => setConfirmReplaceOpen(true)}>
                Replace All
              </Button>
              <Button variant="primary" onClick={() => void handleImport('merge')}>
                Merge Data
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmReplaceOpen}
        title="Replace Entire Workspace?"
        message="This will permanently replace all current local notes, tasks, and folders with the imported backup. This action cannot be undone."
        confirmLabel="Yes, Replace Workspace"
        danger
        onConfirm={() => void handleImport('replace')}
        onCancel={() => setConfirmReplaceOpen(false)}
      />

      {/* Explicit confirmation for Clear All Data */}
      <Modal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Clear All Local Data"
        description="This permanently deletes every note, task, and folder stored on this device."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 p-4">
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            Type <strong>DELETE</strong> below to confirm. Make sure you have exported a JSON backup
            first if you want to keep a copy.
          </p>
          <input
            type="text"
            value={clearConfirmText}
            onChange={(e) => setClearConfirmText(e.target.value)}
            placeholder="Type DELETE to confirm"
            aria-label="Confirmation text"
            className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-rose-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmClearOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={clearConfirmText.trim() !== 'DELETE'}
              onClick={async () => {
                await onClearAllData();
                await refreshStorage();
                setConfirmClearOpen(false);
              }}
            >
              Permanently Clear All
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
