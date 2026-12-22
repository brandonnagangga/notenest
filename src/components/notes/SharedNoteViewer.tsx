'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  Copy,
  Download,
  ExternalLink,
  Square,
} from 'lucide-react';
import type { SharedNoteSnapshot } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { NOTE_COLORS, NOTE_TYPE_LABELS } from '@/lib/constants';
import { sanitizeHtml } from '@/lib/sanitize';
import { snapshotToPlainText } from '@/lib/share';
import { formatShortDate } from '@/lib/dates';

interface SharedNoteViewerProps {
  open: boolean;
  snapshot: SharedNoteSnapshot | null;
  error: string | null;
  onImport: (snapshot: SharedNoteSnapshot) => Promise<void>;
  onClose: () => void;
}

export function SharedNoteViewer({
  open,
  snapshot,
  error,
  onImport,
  onClose,
}: SharedNoteViewerProps) {
  const [copied, setCopied] = useState(false);
  const [importing, setImporting] = useState(false);

  const handleCopyContent = async () => {
    if (!snapshot) return;
    try {
      await navigator.clipboard.writeText(snapshotToPlainText(snapshot));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleImport = async () => {
    if (!snapshot) return;
    setImporting(true);
    try {
      await onImport(snapshot);
      onClose();
    } finally {
      setImporting(false);
    }
  };

  const colorStyle = snapshot ? NOTE_COLORS[snapshot.color] ?? NOTE_COLORS.default : NOTE_COLORS.default;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={error ? 'Invalid Shared Link' : 'Shared Note (Read-Only)'}
      description={
        error
          ? 'We could not load this shared note.'
          : 'This is an independent snapshot. Importing creates a new copy in your local workspace.'
      }
      maxWidthClass="max-w-2xl"
    >
      <div className="p-4">
        {error || !snapshot ? (
          <div className="flex flex-col items-center py-6 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {error || 'Malformed shared note link.'}
            </p>
            <p className="mt-1 max-w-sm text-xs text-zinc-500 dark:text-zinc-400">
              The link may have been truncated when copied or sent. Ask the sender for a fresh link
              or a Markdown/TXT export.
            </p>
            <Button variant="primary" size="sm" onClick={onClose} className="mt-4">
              Return to Workspace
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className={`rounded-2xl border p-4 ${colorStyle.card} ${colorStyle.border}`}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {snapshot.title || 'Untitled Shared Note'}
                </h3>
                <span className="rounded-md bg-black/[0.05] px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300">
                  {NOTE_TYPE_LABELS[snapshot.type]}
                </span>
              </div>

              {snapshot.type === 'code' ? (
                <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 font-mono text-xs text-zinc-100">
                  {snapshot.content}
                </pre>
              ) : snapshot.type === 'rich' ? (
                <div
                  className="notenest-prose"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(snapshot.content) }}
                />
              ) : (
                snapshot.content && (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">
                    {snapshot.content}
                  </p>
                )
              )}

              {snapshot.checklistItems.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {snapshot.checklistItems.map((item) => (
                    <li key={item.id} className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-200">
                      {item.checked ? (
                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                      ) : (
                        <Square className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                      )}
                      <span className={item.checked ? 'line-through opacity-60' : ''}>
                        {item.text}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {snapshot.links.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {snapshot.links.map((link) => (
                    <li key={link.id}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:underline dark:text-blue-400"
                      >
                        <span>{link.title || link.url}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              {snapshot.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {snapshot.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-blue-500/10 px-1.5 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <p className="mt-3 text-[11px] text-zinc-400">
                Snapshot created {formatShortDate(snapshot.sharedAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="secondary" onClick={handleCopyContent}>
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copied Content
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy Content
                  </>
                )}
              </Button>
              <Button variant="primary" onClick={handleImport} disabled={importing}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Import Copy to Workspace
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
