'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Share2, ShieldAlert } from 'lucide-react';
import type { Note } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { encodeNoteShareUrl, MAX_SHARE_FRAGMENT_LENGTH } from '@/lib/share';
import { noteToMarkdown, noteToPlainText, triggerFileDownload } from '@/lib/backup';
import { useToast } from '@/context/ToastContext';

interface ShareNoteModalProps {
  note: Note | null;
  onClose: () => void;
}

export function ShareNoteModal({ note, onClose }: ShareNoteModalProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const shareResult = useMemo(() => {
    if (!note || typeof window === 'undefined') return null;
    return encodeNoteShareUrl(note, window.location.origin);
  }, [note]);

  if (!note) return null;

  const handleCopy = async () => {
    if (!shareResult?.url) return;
    try {
      await navigator.clipboard.writeText(shareResult.url);
      setCopied(true);
      toast({ message: 'Share link copied to clipboard', variant: 'success' });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ message: 'Could not copy automatically. Select and copy the link manually.', variant: 'error' });
    }
  };

  const handleNativeShare = async () => {
    if (!shareResult?.url || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title: note.title || 'Shared NoteNest Note',
        text: 'View this shared NoteNest note snapshot:',
        url: shareResult.url,
      });
    } catch {
      // User cancelled share sheet
    }
  };

  const handleExportFile = (format: 'md' | 'txt') => {
    const slug = (note.title || 'shared-note').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    if (format === 'md') {
      triggerFileDownload(`${slug}.md`, noteToMarkdown(note), 'text/markdown;charset=utf-8');
    } else {
      triggerFileDownload(`${slug}.txt`, noteToPlainText(note), 'text/plain;charset=utf-8');
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <Modal
      open={Boolean(note)}
      onClose={onClose}
      title="Share Note Snapshot"
      description="Create a self-contained link with no server storage."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4 p-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/70 p-3 text-xs leading-relaxed text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <p>
            This link encodes a read-only <strong>snapshot</strong> of this single note directly in
            the URL fragment. Anyone with the link can read it. Recipients cannot see your other
            notes or edit your workspace.
          </p>
        </div>

        {shareResult?.ok && shareResult.url ? (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="share-link-input"
                className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300"
              >
                Shareable URL
              </label>
              <div className="flex gap-2">
                <input
                  id="share-link-input"
                  type="text"
                  readOnly
                  value={shareResult.url}
                  onFocus={(e) => e.currentTarget.select()}
                  className="h-9 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 font-mono text-xs text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                />
                <Button variant="primary" size="md" onClick={handleCopy}>
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-400">
                Link payload size: {shareResult.compressedLength.toLocaleString()} /{' '}
                {MAX_SHARE_FRAGMENT_LENGTH.toLocaleString()} characters
              </p>
            </div>

            {canNativeShare && (
              <Button variant="secondary" className="w-full" onClick={handleNativeShare}>
                <Share2 className="h-4 w-4" aria-hidden="true" />
                Share via Device Menu
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <p className="font-medium">
              This note is too large to encode safely inside a shareable URL.
            </p>
            <p className="text-amber-800/90 dark:text-amber-300/90">
              Export it as a Markdown or plain text file instead and send the file directly.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <Button size="sm" variant="primary" onClick={() => handleExportFile('md')}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export Markdown
              </Button>
              <Button size="sm" variant="secondary" onClick={() => handleExportFile('txt')}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export TXT
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
