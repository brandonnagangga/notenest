'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Bold,
  CheckSquare,
  Code,
  Copy,
  Download,
  ExternalLink,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pin,
  Plus,
  RotateCcw,
  Share2,
  Square,
  Tag,
  Trash2,
  Underline,
  X,
} from 'lucide-react';
import type { Folder, Note, NoteColor, NoteType, SaveStatus } from '@/types';
import { NOTE_COLORS, NOTE_TYPE_LABELS } from '@/lib/constants';
import { Modal } from '@/components/ui/Modal';
import { Button, IconButton } from '@/components/ui/Button';
import { createId } from '@/lib/db/database';
import { normalizeUrl, sanitizeHtml } from '@/lib/sanitize';
import { noteToMarkdown, noteToPlainText, triggerFileDownload } from '@/lib/backup';
import { formatShortDate } from '@/lib/dates';

interface NoteEditorModalProps {
  note: Note | null;
  folders: Folder[];
  saveStatus: SaveStatus;
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<Note>, options?: { debounced?: boolean }) => Promise<void>;
  onDuplicate: (id: string) => Promise<void>;
  onTrash: (id: string) => Promise<void>;
  onRestore: (id: string) => Promise<void>;
  onPermanentDelete: (id: string) => Promise<void>;
  onShare: (note: Note) => void;
}

export function NoteEditorModal({
  note,
  folders,
  saveStatus,
  onClose,
  onUpdate,
  onDuplicate,
  onTrash,
  onRestore,
  onPermanentDelete,
  onShare,
}: NoteEditorModalProps) {
  const [newCheckText, setNewCheckText] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState('');
  const richEditorRef = useRef<HTMLDivElement>(null);
  const lastLoadedRichNoteId = useRef<string | null>(null);

  useEffect(() => {
    if (!note) {
      lastLoadedRichNoteId.current = null;
      return;
    }
    if (note.type === 'rich' && richEditorRef.current && lastLoadedRichNoteId.current !== note.id) {
      richEditorRef.current.innerHTML = sanitizeHtml(note.content);
      lastLoadedRichNoteId.current = note.id;
    }
  }, [note]);

  if (!note) return null;

  const isTrashed = note.trashed;
  const colorStyle = NOTE_COLORS[note.color] ?? NOTE_COLORS.default;

  const execRichCommand = (command: string, value?: string) => {
    if (isTrashed) return;
    richEditorRef.current?.focus();
    document.execCommand(command, false, value);
    if (richEditorRef.current) {
      void onUpdate(note.id, { content: richEditorRef.current.innerHTML }, { debounced: true });
    }
  };

  const handleInsertLink = () => {
    if (isTrashed) return;
    const raw = window.prompt('Enter URL (https://...)');
    if (!raw) return;
    const safe = normalizeUrl(raw);
    if (!safe) return;
    execRichCommand('createLink', safe);
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCheckText.trim();
    if (!trimmed) return;
    const next = [...note.checklistItems, { id: createId('chk'), text: trimmed, checked: false }];
    void onUpdate(note.id, { checklistItems: next });
    setNewCheckText('');
  };

  const handleAddSavedLink = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = normalizeUrl(newLinkUrl);
    if (!safeUrl) {
      setLinkError('Enter a valid http:// or https:// URL.');
      return;
    }
    setLinkError(null);
    const next = [
      ...note.links,
      {
        id: createId('lnk'),
        url: safeUrl,
        title: newLinkTitle.trim() || safeUrl.replace(/^https?:\/\//, ''),
      },
    ];
    void onUpdate(note.id, { links: next });
    setNewLinkUrl('');
    setNewLinkTitle('');
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = tagInput.trim().replace(/^#/, '').toLowerCase();
    if (!clean || note.tags.includes(clean)) {
      setTagInput('');
      return;
    }
    void onUpdate(note.id, { tags: [...note.tags, clean] });
    setTagInput('');
  };

  const handleExportMd = () => {
    const slug = (note.title || 'notenest-note').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    triggerFileDownload(`${slug || 'note'}.md`, noteToMarkdown(note), 'text/markdown;charset=utf-8');
  };

  const handleExportTxt = () => {
    const slug = (note.title || 'notenest-note').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    triggerFileDownload(`${slug || 'note'}.txt`, noteToPlainText(note), 'text/plain;charset=utf-8');
  };

  return (
    <Modal
      open={Boolean(note)}
      onClose={onClose}
      title={isTrashed ? 'Deleted Note (Read-Only)' : 'Edit Note'}
      maxWidthClass="max-w-3xl"
      fullScreenMobile
      headerActions={
        <div className="flex items-center gap-1">
          <span className="mr-1.5 hidden text-[11px] text-zinc-400 sm:inline">
            {saveStatus === 'saving'
              ? 'Saving...'
              : saveStatus === 'saved'
                ? 'Saved'
                : saveStatus === 'error'
                  ? 'Save failed'
                  : `Edited ${formatShortDate(note.updatedAt)}`}
          </span>
          {!isTrashed && (
            <>
              <IconButton
                size="sm"
                label={note.pinned ? 'Unpin note' : 'Pin note'}
                active={note.pinned}
                onClick={() => void onUpdate(note.id, { pinned: !note.pinned, archived: false })}
              >
                <Pin className="h-4 w-4" aria-hidden="true" />
              </IconButton>
              <IconButton
                size="sm"
                label="Share via link"
                onClick={() => onShare(note)}
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
              </IconButton>
              <IconButton
                size="sm"
                label="Duplicate note"
                onClick={() => void onDuplicate(note.id)}
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
              </IconButton>
              <IconButton
                size="sm"
                label={note.archived ? 'Unarchive note' : 'Archive note'}
                active={note.archived}
                onClick={() => void onUpdate(note.id, { archived: !note.archived, pinned: false })}
              >
                <Archive className="h-4 w-4" aria-hidden="true" />
              </IconButton>
              <IconButton
                size="sm"
                label="Move to trash"
                onClick={() => {
                  void onTrash(note.id);
                  onClose();
                }}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </>
          )}
        </div>
      }
    >
      <div className={`flex min-h-full flex-col ${colorStyle.card}`}>
        {isTrashed && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            <span>This note is in Trash. Restore it to make changes.</span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  void onRestore(note.id);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restore
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  void onPermanentDelete(note.id);
                  onClose();
                }}
              >
                Delete Forever
              </Button>
            </div>
          </div>
        )}

        <div className="flex-1 space-y-4 p-4 sm:p-5">
          {/* Title */}
          <input
            type="text"
            value={note.title}
            disabled={isTrashed}
            onChange={(e) => void onUpdate(note.id, { title: e.target.value }, { debounced: true })}
            placeholder="Note title..."
            aria-label="Note title"
            className="w-full bg-transparent text-[18px] font-semibold text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
          />

          {/* Metadata controls: Type, Folder, Color */}
          <div className="flex flex-wrap items-center gap-2 border-b border-black/[0.06] pb-3 dark:border-white/[0.08]">
            <select
              value={note.type}
              disabled={isTrashed}
              onChange={(e) => {
                const nextType = e.target.value as NoteType;
                lastLoadedRichNoteId.current = null;
                void onUpdate(note.id, { type: nextType });
              }}
              aria-label="Note type"
              className="h-8 rounded-lg border border-zinc-200/90 bg-white/80 px-2.5 text-[14px] font-normal text-zinc-700 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-200"
            >
              {(Object.keys(NOTE_TYPE_LABELS) as NoteType[]).map((t) => (
                <option key={t} value={t}>
                  {NOTE_TYPE_LABELS[t]}
                </option>
              ))}
            </select>

            <select
              value={note.folderId ?? ''}
              disabled={isTrashed}
              onChange={(e) => void onUpdate(note.id, { folderId: e.target.value || null })}
              aria-label="Assign folder"
              className="h-8 rounded-lg border border-zinc-200/90 bg-white/80 px-2.5 text-[14px] font-normal text-zinc-700 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-200"
            >
              <option value="">No folder</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5 pl-1" role="radiogroup" aria-label="Note color">
              {(Object.keys(NOTE_COLORS) as NoteColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  disabled={isTrashed}
                  aria-checked={note.color === c}
                  aria-label={`Color: ${NOTE_COLORS[c].label}`}
                  onClick={() => void onUpdate(note.id, { color: c })}
                  className={`h-5 w-5 rounded-full border transition-transform ${
                    NOTE_COLORS[c].swatch
                  } ${note.color === c ? 'scale-110 ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-zinc-900' : ''}`}
                />
              ))}
            </div>
          </div>

          {/* Content Area by Note Type */}
          {note.type === 'rich' && (
            <div className="space-y-2">
              {!isTrashed && (
                <div
                  role="toolbar"
                  aria-label="Formatting options"
                  className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200/80 bg-white/80 p-1 dark:border-zinc-700 dark:bg-zinc-900/80"
                >
                  <IconButton size="sm" label="Bold" onClick={() => execRichCommand('bold')}>
                    <Bold className="h-3.5 w-3.5" aria-hidden="true" />
                  </IconButton>
                  <IconButton size="sm" label="Italic" onClick={() => execRichCommand('italic')}>
                    <Italic className="h-3.5 w-3.5" aria-hidden="true" />
                  </IconButton>
                  <IconButton size="sm" label="Underline" onClick={() => execRichCommand('underline')}>
                    <Underline className="h-3.5 w-3.5" aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    size="sm"
                    label="Heading"
                    onClick={() => execRichCommand('formatBlock', 'h2')}
                  >
                    <Heading2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    size="sm"
                    label="Bullet list"
                    onClick={() => execRichCommand('insertUnorderedList')}
                  >
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    size="sm"
                    label="Numbered list"
                    onClick={() => execRichCommand('insertOrderedList')}
                  >
                    <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
                  </IconButton>
                  <IconButton size="sm" label="Insert link" onClick={handleInsertLink}>
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    size="sm"
                    label="Code block"
                    onClick={() => execRichCommand('formatBlock', 'pre')}
                  >
                    <Code className="h-3.5 w-3.5" aria-hidden="true" />
                  </IconButton>
                </div>
              )}

              <div
                ref={richEditorRef}
                contentEditable={!isTrashed}
                suppressContentEditableWarning
                aria-label="Rich text editor"
                onInput={(e) => {
                  const html = (e.currentTarget as HTMLDivElement).innerHTML;
                  void onUpdate(note.id, { content: html }, { debounced: true });
                }}
                className="notenest-prose min-h-[220px] rounded-xl border border-zinc-200/70 bg-white/70 p-3.5 focus:border-blue-500 focus:outline-none dark:border-zinc-700/70 dark:bg-zinc-950/50"
              />
            </div>
          )}

          {note.type === 'text' && (
            <textarea
              value={note.content}
              disabled={isTrashed}
              onChange={(e) => void onUpdate(note.id, { content: e.target.value }, { debounced: true })}
              rows={10}
              placeholder="Start writing..."
              aria-label="Note content"
              className="min-h-[220px] w-full resize-y rounded-xl border border-zinc-200/70 bg-white/70 p-3.5 text-[16px] font-normal leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none dark:border-zinc-700/70 dark:bg-zinc-950/50 dark:text-zinc-100"
            />
          )}

          {note.type === 'code' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Language:
                </label>
                <input
                  type="text"
                  value={note.codeLanguage}
                  disabled={isTrashed}
                  onChange={(e) =>
                    void onUpdate(note.id, { codeLanguage: e.target.value }, { debounced: true })
                  }
                  placeholder="typescript, python, bash..."
                  className="h-7 w-40 rounded-lg border border-zinc-200 bg-white px-2 text-xs text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                />
              </div>
              <textarea
                value={note.content}
                disabled={isTrashed}
                onChange={(e) =>
                  void onUpdate(note.id, { content: e.target.value }, { debounced: true })
                }
                rows={12}
                spellCheck={false}
                placeholder="// Paste or write your code snippet..."
                aria-label="Code snippet"
                className="min-h-[240px] w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 font-mono text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          )}

          {(note.type === 'checklist' || note.type === 'tasklist') && (
            <div className="space-y-2.5">
              {note.checklistItems.length > 0 && (
                <div className="space-y-1.5">
                  {note.checklistItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2 rounded-xl border border-zinc-200/70 bg-white/75 px-3 py-2 dark:border-zinc-700/70 dark:bg-zinc-950/40"
                    >
                      <button
                        type="button"
                        disabled={isTrashed}
                        aria-label={item.checked ? 'Mark incomplete' : 'Mark complete'}
                        onClick={() => {
                          const next = note.checklistItems.map((c) =>
                            c.id === item.id ? { ...c, checked: !c.checked } : c
                          );
                          void onUpdate(note.id, { checklistItems: next });
                        }}
                        className="shrink-0 text-zinc-500 hover:text-blue-600 dark:text-zinc-400 dark:hover:text-blue-400"
                      >
                        {item.checked ? (
                          <CheckSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>
                      <input
                        type="text"
                        value={item.text}
                        disabled={isTrashed}
                        onChange={(e) => {
                          const next = note.checklistItems.map((c) =>
                            c.id === item.id ? { ...c, text: e.target.value } : c
                          );
                          void onUpdate(note.id, { checklistItems: next }, { debounced: true });
                        }}
                        className={`flex-1 bg-transparent text-sm focus:outline-none ${
                          item.checked
                            ? 'text-zinc-400 line-through dark:text-zinc-500'
                            : 'text-zinc-800 dark:text-zinc-100'
                        }`}
                      />
                      {!isTrashed && (
                        <IconButton
                          size="sm"
                          label="Remove checklist item"
                          onClick={() => {
                            const next = note.checklistItems.filter((c) => c.id !== item.id);
                            void onUpdate(note.id, { checklistItems: next });
                          }}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </IconButton>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {!isTrashed && (
                <form onSubmit={handleAddChecklistItem} className="flex gap-2">
                  <input
                    type="text"
                    value={newCheckText}
                    onChange={(e) => setNewCheckText(e.target.value)}
                    placeholder="Add checklist item..."
                    aria-label="New checklist item"
                    className="h-9 flex-1 rounded-xl border border-zinc-200 bg-white/90 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                  <Button type="submit" variant="primary" size="md">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add
                  </Button>
                </form>
              )}

              <textarea
                value={note.content}
                disabled={isTrashed}
                onChange={(e) =>
                  void onUpdate(note.id, { content: e.target.value }, { debounced: true })
                }
                rows={3}
                placeholder="Additional notes (optional)..."
                aria-label="Additional notes"
                className="w-full resize-y rounded-xl border border-zinc-200/70 bg-white/60 p-3 text-xs leading-relaxed text-zinc-700 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none dark:border-zinc-700/70 dark:bg-zinc-950/40 dark:text-zinc-300"
              />
            </div>
          )}

          {note.type === 'link' && (
            <div className="space-y-3">
              {note.links.length > 0 && (
                <div className="space-y-1.5">
                  {note.links.map((link) => (
                    <div
                      key={link.id}
                      className="flex items-center gap-2 rounded-xl border border-zinc-200/80 bg-white/80 px-3 py-2 dark:border-zinc-700/80 dark:bg-zinc-950/50"
                    >
                      <Link2 className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-w-0 flex-1 truncate text-sm font-medium text-blue-700 hover:underline dark:text-blue-300"
                      >
                        {link.title || link.url}
                        <span className="ml-2 text-xs font-normal text-zinc-400">{link.url}</span>
                      </a>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${link.title || link.url}`}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                      {!isTrashed && (
                        <IconButton
                          size="sm"
                          label="Remove link"
                          onClick={() => {
                            const next = note.links.filter((l) => l.id !== link.id);
                            void onUpdate(note.id, { links: next });
                          }}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </IconButton>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {!isTrashed && (
                <form onSubmit={handleAddSavedLink} className="space-y-2 rounded-xl border border-zinc-200/80 bg-white/60 p-3 dark:border-zinc-700/70 dark:bg-zinc-900/50">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={newLinkUrl}
                      onChange={(e) => setNewLinkUrl(e.target.value)}
                      placeholder="https://example.com"
                      aria-label="Link URL"
                      className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                    <input
                      type="text"
                      value={newLinkTitle}
                      onChange={(e) => setNewLinkTitle(e.target.value)}
                      placeholder="Label (optional)"
                      aria-label="Link label"
                      className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>
                  {linkError && <p className="text-xs text-rose-600 dark:text-rose-400">{linkError}</p>}
                  <Button type="submit" variant="primary" size="sm">
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Link
                  </Button>
                </form>
              )}

              <textarea
                value={note.content}
                disabled={isTrashed}
                onChange={(e) =>
                  void onUpdate(note.id, { content: e.target.value }, { debounced: true })
                }
                rows={4}
                placeholder="Notes about these links..."
                aria-label="Link notes"
                className="w-full resize-y rounded-xl border border-zinc-200/70 bg-white/60 p-3 text-sm text-zinc-800 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none dark:border-zinc-700/70 dark:bg-zinc-950/40 dark:text-zinc-200"
              />
            </div>
          )}

          {/* Tags Section */}
          <div className="space-y-2 border-t border-black/[0.06] pt-3 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              {note.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-400/15 dark:text-blue-300"
                >
                  #{tag}
                  {!isTrashed && (
                    <button
                      type="button"
                      aria-label={`Remove tag ${tag}`}
                      onClick={() =>
                        void onUpdate(note.id, { tags: note.tags.filter((t) => t !== tag) })
                      }
                      className="rounded hover:bg-blue-500/20"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </span>
              ))}
              {!isTrashed && (
                <form onSubmit={handleAddTag} className="inline-flex items-center">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="Add tag + Enter"
                    aria-label="Add tag"
                    className="h-7 w-32 rounded-md border border-transparent bg-transparent px-1.5 text-xs text-zinc-700 placeholder:text-zinc-400 focus:border-zinc-300 focus:bg-white focus:outline-none dark:text-zinc-200 dark:focus:border-zinc-700 dark:focus:bg-zinc-900"
                  />
                </form>
              )}
            </div>

            {/* Export footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>Created {formatShortDate(note.createdAt)}</span>
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="ghost" onClick={handleExportMd}>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Markdown
                </Button>
                <Button size="sm" variant="ghost" onClick={handleExportTxt}>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  TXT
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
