import { describe, expect, it } from 'vitest';
import type { Note } from '@/types';
import {
  decodeNoteShareHash,
  encodeNoteShareUrl,
  SHARE_HASH_PREFIX,
  snapshotToImportedNote,
} from '@/lib/share';

function makeNote(overrides: Partial<Note> = {}): Note {
  const now = Date.now();
  return {
    id: 'note_original_1',
    title: 'Sprint Plan',
    content: '<p>Focus on <b>offline</b> mode<script>alert(1)</script></p>',
    plainText: 'Focus on offline mode',
    type: 'rich',
    checklistItems: [{ id: 'chk_1', text: 'Verify PWA manifest', checked: true }],
    links: [{ id: 'lnk_1', url: 'https://vercel.com', title: 'Vercel' }],
    codeLanguage: 'typescript',
    color: 'sky',
    folderId: 'fld_private',
    tags: ['work', 'pwa'],
    pinned: true,
    archived: false,
    trashed: false,
    trashedAt: null,
    order: now,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('Share via URL Fragment', () => {
  it('encodes and decodes a note snapshot cleanly while sanitizing HTML', () => {
    const note = makeNote();
    const encoded = encodeNoteShareUrl(note, 'https://notenest.vercel.app');
    expect(encoded.ok).toBe(true);
    expect(encoded.url).toContain(`https://notenest.vercel.app/${SHARE_HASH_PREFIX}`);

    const hash = encoded.url!.slice(encoded.url!.indexOf('#'));
    const decoded = decodeNoteShareHash(hash);
    expect(decoded.ok).toBe(true);
    expect(decoded.snapshot?.title).toBe('Sprint Plan');
    expect(decoded.snapshot?.content).not.toContain('<script');
    expect(decoded.snapshot?.checklistItems).toHaveLength(1);
    expect(decoded.snapshot?.links).toHaveLength(1);

    const imported = snapshotToImportedNote(decoded.snapshot!);
    expect(imported.id).not.toBe(note.id);
    expect(imported.folderId).toBeNull();
    expect(imported.pinned).toBe(false);
  });

  it('rejects oversized notes gracefully', () => {
    let seed = 1337;
    const nextChar = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return String.fromCharCode(33 + (seed % 90));
    };
    const hugeNote = makeNote({
      type: 'text',
      content: Array.from({ length: 40000 }, nextChar).join(''),
    });
    const encoded = encodeNoteShareUrl(hugeNote, 'https://notenest.vercel.app');
    expect(encoded.ok).toBe(false);
    expect(encoded.reason).toBe('too-large');
  });

  it('handles malformed or empty share hashes safely', () => {
    expect(decodeNoteShareHash('#share=').ok).toBe(false);
    expect(decodeNoteShareHash('#share=not-valid-lz-data!!!').ok).toBe(false);
    expect(decodeNoteShareHash('#other=123').ok).toBe(false);
  });
});
