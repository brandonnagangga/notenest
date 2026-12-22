import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ToastProvider } from '@/context/ToastContext';
import { WorkspaceProvider } from '@/context/WorkspaceContext';
import { NoteNestApp } from '@/components/NoteNestApp';
import { getDb } from '@/lib/db/database';

// Polyfill matchMedia for JSDOM
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

function renderApp() {
  return render(
    <ToastProvider>
      <WorkspaceProvider>
        <NoteNestApp />
      </WorkspaceProvider>
    </ToastProvider>
  );
}

describe('NoteNestApp Integration Flows', () => {
  beforeEach(async () => {
    const db = getDb();
    await db.notes.clear();
    await db.tasks.clear();
    await db.folders.clear();
    await db.settings.clear();
    window.location.hash = '';
  });

  it('renders empty workspace, captures a note via Quick Capture, and persists it in IndexedDB', async () => {
    renderApp();

    await waitFor(() => {
      expect(screen.getByText('Your workspace is ready')).toBeInTheDocument();
    });

    // Open Quick Capture
    fireEvent.click(screen.getByRole('button', { name: /Quick Capture/i }));
    const titleInput = await screen.findByLabelText('Note title');
    const contentInput = screen.getByLabelText('Note content');

    fireEvent.change(titleInput, { target: { value: 'Meeting Notes' } });
    fireEvent.change(contentInput, { target: { value: 'Review Q4 milestones' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Note' }));

    await waitFor(() => {
      expect(screen.getByText('Meeting Notes')).toBeInTheDocument();
    });

    const storedNotes = await getDb().notes.toArray();
    expect(storedNotes).toHaveLength(1);
    expect(storedNotes[0].title).toBe('Meeting Notes');
  });

  it('switches to Tasks, creates a task, toggles completion, and switches to Settings', async () => {
    renderApp();

    await waitFor(() => {
      expect(screen.getByText('Your workspace is ready')).toBeInTheDocument();
    });

    // Switch to Tasks via sidebar
    const tasksButtons = screen.getAllByRole('button', { name: /Tasks/i });
    fireEvent.click(tasksButtons[0]);

    const quickTaskInput = await screen.findByLabelText('Quick add task');
    fireEvent.change(quickTaskInput, { target: { value: 'Ship NoteNest PWA' } });
    fireEvent.submit(quickTaskInput.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText('Ship NoteNest PWA')).toBeInTheDocument();
    });

    // Toggle task complete
    fireEvent.click(screen.getByRole('button', { name: /Mark "Ship NoteNest PWA" complete/i }));
    await waitFor(async () => {
      const storedTasks = await getDb().tasks.toArray();
      expect(storedTasks[0].status).toBe('completed');
    });

    // Navigate to Settings and switch theme to Dark
    const settingsButtons = screen.getAllByRole('button', { name: /Settings/i });
    fireEvent.click(settingsButtons[0]);

    const darkBtn = await screen.findByRole('button', { name: 'Dark' });
    fireEvent.click(darkBtn);
    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });
  });
});
