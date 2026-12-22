import LZString from 'lz-string';
import type { ChecklistItem, Note, NoteColor, NoteType, SavedLink, SharedNoteSnapshot } from '@/types';
import { htmlToPlainText, isSafeUrl, sanitizeHtml } from '@/lib/sanitize';
import { createId } from '@/lib/db/database';

export const MAX_SHARE_FRAGMENT_LENGTH = 16000;
export const SHARE_HASH_PREFIX = '#share=';

const VALID_NOTE_TYPES = new Set<NoteType>([
  'text',
  'rich',
  'checklist',
  'tasklist',
  'link',
  'code',
]);

const VALID_NOTE_COLORS = new Set<NoteColor>([
  'default',
  'sand',
  'sage',
  'sky',
  'lavender',
  'rose',
  'peach',
]);

export interface ShareEncodeResult {
  ok: boolean;
  url?: string;
  compressedLength: number;
  reason?: 'too-large' | 'error';
}

export interface ShareDecodeResult {
  ok: boolean;
  snapshot?: SharedNoteSnapshot;
  error?: string;
}

export function buildSharedSnapshot(note: Note): SharedNoteSnapshot {
  return {
    v: 1,
    title: note.title.slice(0, 300),
    content: note.type === 'rich' ? sanitizeHtml(note.content) : note.content,
    type: note.type,
    checklistItems: note.checklistItems.map((item) => ({
      id: item.id,
      text: item.text,
      checked: Boolean(item.checked),
    })),
    links: note.links
      .filter((link) => isSafeUrl(link.url))
      .map((link) => ({
        id: link.id,
        url: link.url,
        title: link.title,
      })),
    codeLanguage: note.codeLanguage || 'plaintext',
    color: note.color,
    tags: note.tags.slice(0, 20),
    sharedAt: Date.now(),
  };
}

export function encodeNoteShareUrl(note: Note, origin: string): ShareEncodeResult {
  try {
    const snapshot = buildSharedSnapshot(note);
    const json = JSON.stringify(snapshot);
    const compressed = LZString.compressToEncodedURIComponent(json);
    if (!compressed) {
      return { ok: false, compressedLength: 0, reason: 'error' };
    }
    if (compressed.length > MAX_SHARE_FRAGMENT_LENGTH) {
      return {
        ok: false,
        compressedLength: compressed.length,
        reason: 'too-large',
      };
    }
    const cleanOrigin = origin.replace(/\/$/, '');
    return {
      ok: true,
      url: `${cleanOrigin}/${SHARE_HASH_PREFIX}${compressed}`,
      compressedLength: compressed.length,
    };
  } catch {
    return { ok: false, compressedLength: 0, reason: 'error' };
  }
}

export function decodeNoteShareHash(hash: string): ShareDecodeResult {
  if (!hash || !hash.startsWith(SHARE_HASH_PREFIX)) {
    return { ok: false, error: 'Not a shared note link.' };
  }

  const encoded = hash.slice(SHARE_HASH_PREFIX.length).trim();
  if (!encoded) {
    return { ok: false, error: 'This shared link is empty or incomplete.' };
  }
  if (encoded.length > MAX_SHARE_FRAGMENT_LENGTH * 1.5) {
    return { ok: false, error: 'This shared link exceeds the maximum supported size.' };
  }

  let decompressed: string | null = null;
  try {
    decompressed = LZString.decompressFromEncodedURIComponent(encoded);
  } catch {
    return { ok: false, error: 'Could not decode this shared link.' };
  }

  if (!decompressed) {
    return { ok: false, error: 'This shared link is malformed or corrupted.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decompressed);
  } catch {
    return { ok: false, error: 'Shared note data is invalid.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Shared note data is invalid.' };
  }

  const raw = parsed as Record<string, unknown>;
  if (raw.v !== 1) {
    return { ok: false, error: 'Unsupported shared note version.' };
  }

  const type: NoteType =
    typeof raw.type === 'string' && VALID_NOTE_TYPES.has(raw.type as NoteType)
      ? (raw.type as NoteType)
      : 'text';

  const color: NoteColor =
    typeof raw.color === 'string' && VALID_NOTE_COLORS.has(raw.color as NoteColor)
      ? (raw.color as NoteColor)
      : 'default';

  const title = typeof raw.title === 'string' ? raw.title.slice(0, 300) : 'Shared Note';
  const rawContent = typeof raw.content === 'string' ? raw.content.slice(0, 100000) : '';
  const content = type === 'rich' ? sanitizeHtml(rawContent) : rawContent;

  const checklistItems: ChecklistItem[] = Array.isArray(raw.checklistItems)
    ? raw.checklistItems
        .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
        .slice(0, 500)
        .map((item) => ({
          id: createId('chk'),
          text: typeof item.text === 'string' ? item.text.slice(0, 500) : '',
          checked: Boolean(item.checked),
        }))
    : [];

  const links: SavedLink[] = Array.isArray(raw.links)
    ? raw.links
        .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === 'object'))
        .slice(0, 200)
        .map((link) => ({
          id: createId('lnk'),
          url: typeof link.url === 'string' ? link.url.trim() : '',
          title: typeof link.title === 'string' ? link.title.slice(0, 200) : '',
        }))
        .filter((link) => isSafeUrl(link.url))
    : [];

  const tags: string[] = Array.isArray(raw.tags)
    ? raw.tags
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .map((t) => t.trim().slice(0, 40))
        .slice(0, 20)
    : [];

  const codeLanguage =
    typeof raw.codeLanguage === 'string' ? raw.codeLanguage.slice(0, 40) : 'plaintext';

  const sharedAt = typeof raw.sharedAt === 'number' ? raw.sharedAt : Date.now();

  return {
    ok: true,
    snapshot: {
      v: 1,
      title,
      content,
      type,
      checklistItems,
      links,
      codeLanguage,
      color,
      tags,
      sharedAt,
    },
  };
}

export function snapshotToImportedNote(snapshot: SharedNoteSnapshot): Note {
  const now = Date.now();
  const safeContent =
    snapshot.type === 'rich' ? sanitizeHtml(snapshot.content) : snapshot.content;
  const checklistItems = snapshot.checklistItems.map((item) => ({
    id: createId('chk'),
    text: item.text,
    checked: item.checked,
  }));
  const links = snapshot.links
    .filter((l) => isSafeUrl(l.url))
    .map((link) => ({
      id: createId('lnk'),
      url: link.url,
      title: link.title,
    }));

  const plainParts = [
    snapshot.type === 'rich' ? htmlToPlainText(safeContent) : safeContent,
    ...checklistItems.map((c) => c.text),
    ...links.map((l) => `${l.title} ${l.url}`),
  ].filter(Boolean);

  return {
    id: createId('note'),
    title: snapshot.title || 'Imported Note',
    content: safeContent,
    plainText: plainParts.join(' ').trim(),
    type: snapshot.type,
    checklistItems,
    links,
    codeLanguage: snapshot.codeLanguage || 'plaintext',
    color: snapshot.color,
    folderId: null,
    tags: snapshot.tags,
    pinned: false,
    archived: false,
    trashed: false,
    trashedAt: null,
    order: now,
    createdAt: now,
    updatedAt: now,
  };
}

export function snapshotToPlainText(snapshot: SharedNoteSnapshot): string {
  const lines: string[] = [];
  if (snapshot.title) lines.push(snapshot.title, '');
  if (snapshot.content) {
    lines.push(snapshot.type === 'rich' ? htmlToPlainText(snapshot.content) : snapshot.content);
  }
  if (snapshot.checklistItems.length > 0) {
    if (lines.length > 0) lines.push('');
    for (const item of snapshot.checklistItems) {
      lines.push(`[${item.checked ? 'x' : ' '}] ${item.text}`);
    }
  }
  if (snapshot.links.length > 0) {
    if (lines.length > 0) lines.push('');
    for (const link of snapshot.links) {
      lines.push(link.title ? `${link.title}: ${link.url}` : link.url);
    }
  }
  return lines.join('\n').trim();
}
