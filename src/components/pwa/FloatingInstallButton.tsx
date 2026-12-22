'use client';

import React from 'react';
import { Download, X } from 'lucide-react';

interface FloatingInstallButtonProps {
  visible: boolean;
  canPromptInstall: boolean;
  shiftLeftForFloatingPanel?: boolean;
  onClick: () => void;
  onDismiss: () => void;
}

export function FloatingInstallButton({
  visible,
  canPromptInstall,
  shiftLeftForFloatingPanel = false,
  onClick,
  onDismiss,
}: FloatingInstallButtonProps) {
  if (!visible) return null;

  return (
    <div
      className={`fixed bottom-[74px] left-4 z-40 flex items-center gap-1 rounded-full border border-blue-200/80 bg-white/95 p-1 pl-1.5 shadow-panel backdrop-blur-md animate-slide-up dark:border-blue-900/60 dark:bg-zinc-900/95 md:bottom-5 md:left-auto ${
        shiftLeftForFloatingPanel ? 'md:right-[392px]' : 'md:right-5'
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:bg-blue-500 dark:hover:bg-blue-600"
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{canPromptInstall ? 'Install App' : 'Install NoteNest'}</span>
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Hide install button"
        title="Hide for now"
        className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
