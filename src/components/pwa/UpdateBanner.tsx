'use client';

import React from 'react';
import { RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface UpdateBannerProps {
  visible: boolean;
  onUpdate: () => void;
  onDismiss: () => void;
}

export function UpdateBanner({ visible, onUpdate, onDismiss }: UpdateBannerProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 bg-blue-50/90 px-4 py-2 text-xs text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/50 dark:text-blue-100"
    >
      <div className="flex items-center gap-2">
        <RefreshCw className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <span>A newer version of NoteNest is ready. Your local notes will be preserved.</span>
      </div>
      <div className="flex items-center gap-1.5">
        <Button size="sm" variant="primary" onClick={onUpdate}>
          Reload to Update
        </Button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss update notification"
          className="rounded-md p-1 text-blue-700 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900/60"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
