'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Lock, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function UnlockPage() {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const submitPin = async (pinValue: string) => {
    if (submitting || cooldown > 0 || pinValue.length !== 6) return;
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinValue }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        retryAfterSeconds?: number;
      };

      if (response.ok && data.ok) {
        const params = new URLSearchParams(window.location.search);
        const nextPath = params.get('next');
        const safeNext = nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/';
        window.location.assign(safeNext + window.location.hash);
        return;
      }

      setError(data.error || 'Incorrect PIN.');
      if (data.retryAfterSeconds && data.retryAfterSeconds > 0) {
        setCooldown(data.retryAfterSeconds);
      }
      setDigits(['', '', '', '', '', '']);
      requestAnimationFrame(() => inputsRef.current[0]?.focus());
    } catch {
      setError('Could not reach the server to verify PIN. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDigitChange = (index: number, raw: string) => {
    if (cooldown > 0 || submitting) return;
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      setDigits((prev) => prev.map((d, i) => (i === index ? '' : d)));
      return;
    }

    // Handle pasting all 6 digits at once
    if (cleaned.length > 1) {
      const next = ['', '', '', '', '', ''];
      for (let i = 0; i < 6; i++) {
        next[i] = cleaned[i] ?? '';
      }
      setDigits(next);
      const focusIdx = Math.min(5, cleaned.length - 1);
      inputsRef.current[focusIdx]?.focus();
      if (cleaned.length >= 6) {
        void submitPin(next.join(''));
      }
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);

    if (index < 5) {
      inputsRef.current[index + 1]?.focus();
    } else {
      const fullPin = next.join('');
      if (fullPin.length === 6) {
        void submitPin(fullPin);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      e.preventDefault();
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      inputsRef.current[index + 1]?.focus();
    }
  };

  const pinString = digits.join('');

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4 py-10 dark:bg-[#0F1115]">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-panel dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            NoteNest is Locked
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            Enter your 6-digit access PIN to open your personal workspace.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPin(pinString);
          }}
          className="mt-6 space-y-5"
        >
          <div className="flex justify-center gap-2" role="group" aria-label="6-digit PIN">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputsRef.current[index] = el;
                }}
                id={`pin-digit-${index + 1}`}
                name={`pin-digit-${index + 1}`}
                type="password"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                disabled={submitting || cooldown > 0}
                value={digit}
                aria-label={`PIN digit ${index + 1}`}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="h-12 w-11 rounded-xl border border-zinc-200 bg-zinc-50 text-center text-lg font-semibold text-zinc-900 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-2.5 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
              <span>
                {cooldown > 0
                  ? `Too many attempts. Try again in ${cooldown}s.`
                  : error}
              </span>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            disabled={pinString.length !== 6 || submitting || cooldown > 0}
          >
            {submitting
              ? 'Verifying...'
              : cooldown > 0
                ? `Locked (${cooldown}s)`
                : 'Unlock Workspace'}
          </Button>
        </form>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-zinc-400 dark:text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
          <span>Protected with server-side PIN verification & rate limiting</span>
        </div>
      </div>
    </main>
  );
}
