'use client';

import React from 'react';
import { CheckCircle2, Download, HardDrive, Laptop, Share, Smartphone, WifiOff } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { InstallPlatform } from '@/lib/pwa';

interface InstallModalProps {
  open: boolean;
  onClose: () => void;
  platform: InstallPlatform;
  isInstalled: boolean;
  canPromptInstall: boolean;
  onTriggerInstall: () => Promise<void>;
}

export function InstallModal({
  open,
  onClose,
  platform,
  isInstalled,
  canPromptInstall,
  onTriggerInstall,
}: InstallModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Install NoteNest"
      description="Run NoteNest like a native app on your desktop or mobile device."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4 p-4">
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <li className="flex items-start gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
            <Laptop className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">Distraction-free window</p>
              <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                Use NoteNest without browser tabs or address bars.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">Instant access</p>
              <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                Launch directly from your desktop, dock, or home screen.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">Works offline</p>
              <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                Open, edit, and organize notes offline after initial loading.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
            <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">Stored locally</p>
              <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                Your notes stay privately on this device with no account required.
              </p>
            </div>
          </li>
        </ul>

        {isInstalled ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>NoteNest is already installed and running in standalone mode.</span>
          </div>
        ) : canPromptInstall ? (
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={onClose}>
              Not now
            </Button>
            <Button
              variant="primary"
              onClick={async () => {
                await onTriggerInstall();
                onClose();
              }}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Install NoteNest
            </Button>
          </div>
        ) : platform === 'ios' ? (
          <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              How to install on iPhone or iPad (Safari):
            </p>
            <ol className="list-decimal space-y-1 pl-4 leading-relaxed">
              <li>
                Tap the <Share className="inline h-3.5 w-3.5 align-text-bottom" aria-hidden="true" />{' '}
                <strong>Share</strong> button in Safari&apos;s toolbar.
              </li>
              <li>
                Scroll down and tap <strong>Add to Home Screen</strong>.
              </li>
              <li>
                Tap <strong>Add</strong> in the top-right corner to place NoteNest on your home screen.
              </li>
            </ol>
          </div>
        ) : platform === 'android' ? (
          <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              How to install on Android:
            </p>
            <ol className="list-decimal space-y-1 pl-4 leading-relaxed">
              <li>Open your browser menu (three dots in the top corner).</li>
              <li>
                Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </li>
              <li>Confirm to install NoteNest as a standalone app.</li>
            </ol>
          </div>
        ) : (
          <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              Desktop installation instructions:
            </p>
            <p className="leading-relaxed">
              In Chrome, Edge, or Brave, click the <strong>Install</strong> icon in the right side
              of the address bar (or open the browser menu and select{' '}
              <strong>Install NoteNest</strong>). On Safari for macOS, choose{' '}
              <strong>File &rarr; Add to Dock</strong>.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
