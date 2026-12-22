'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { IconButton } from '@/components/ui/Button';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  maxWidthClass?: string;
  fullScreenMobile?: boolean;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  maxWidthClass = 'max-w-lg',
  fullScreenMobile = false,
  headerActions,
  children,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key === 'Tab' && panel) {
        const focusables = panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus first input/editable inside modal body only once when modal opens
    const rafId = requestAnimationFrame(() => {
      const targetContainer = bodyRef.current ?? panel;
      const firstInput =
        targetContainer?.querySelector<HTMLElement>(
          'input:not([disabled]), textarea:not([disabled]), [contenteditable="true"]'
        ) ??
        panel?.querySelector<HTMLElement>('button:not([disabled])');
      firstInput?.focus();
    });

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      prevFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/45 backdrop-blur-[1px] animate-fade-in md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={`flex w-full flex-col overflow-hidden bg-white shadow-panel animate-scale-in dark:border-zinc-800 dark:bg-zinc-900 ${
          fullScreenMobile
            ? 'h-[100dvh] rounded-none md:h-auto md:max-h-[90vh] md:rounded-2xl md:border md:border-zinc-200'
            : 'max-h-[90dvh] rounded-t-2xl border-t border-zinc-200 md:rounded-2xl md:border'
        } ${maxWidthClass}`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200/80 px-4 py-3 dark:border-zinc-800">
          <div className="min-w-0">
            <h2
              id="modal-title"
              className="truncate text-[18px] font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-[13px] font-normal text-zinc-500 dark:text-zinc-400">{description}</p>
            )}
          </div>
          <div className="flex items-center gap-1">
            {headerActions}
            <IconButton label="Close dialog" onClick={onClose} size="sm">
              <X className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </div>
        </div>
        <div ref={bodyRef} className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
