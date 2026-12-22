'use client';

import React, { useEffect, useState } from 'react';
import { CheckSquare, Plus, Square, Trash2, X } from 'lucide-react';
import type { ChecklistItem, Folder, Task, TaskPriority, TaskStatus } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button, IconButton } from '@/components/ui/Button';
import { createId } from '@/lib/db/database';
import { TASK_PRIORITY_CONFIG, TASK_STATUS_LABELS } from '@/lib/constants';

interface TaskEditorModalProps {
  open: boolean;
  task: Task | null;
  folders: Folder[];
  defaultFolderId?: string | null;
  defaultDueDate?: string | null;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
    folderId: string | null;
    tags: string[];
    checklist: ChecklistItem[];
  }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function TaskEditorModal({
  open,
  task,
  folders,
  defaultFolderId = null,
  defaultDueDate = null,
  onClose,
  onSave,
  onDelete,
}: TaskEditorModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [dueDate, setDueDate] = useState('');
  const [folderId, setFolderId] = useState<string | null>(defaultFolderId);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [newSubtask, setNewSubtask] = useState('');

  useEffect(() => {
    if (!open) return;
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setStatus(task.status);
      setPriority(task.priority);
      setDueDate(task.dueDate ?? '');
      setFolderId(task.folderId);
      setTags(task.tags);
      setChecklist(task.checklist);
    } else {
      setTitle('');
      setDescription('');
      setStatus('todo');
      setPriority('normal');
      setDueDate(defaultDueDate ?? '');
      setFolderId(defaultFolderId);
      setTags([]);
      setChecklist([]);
    }
    setTagInput('');
    setNewSubtask('');
  }, [open, task, defaultFolderId, defaultDueDate]);

  const handleAddSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setChecklist((prev) => [...prev, { id: createId('tchk'), text: trimmed, checked: false }]);
    setNewSubtask('');
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/^#/, '').toLowerCase();
    if (!clean || tags.includes(clean)) {
      setTagInput('');
      return;
    }
    setTags((prev) => [...prev, clean]);
    setTagInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onSave({
      id: task?.id,
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      dueDate: dueDate || null,
      folderId,
      tags,
      checklist,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Edit Task' : 'New Task'}
      maxWidthClass="max-w-lg"
      fullScreenMobile
      headerActions={
        task && onDelete ? (
          <IconButton
            size="sm"
            label="Delete task"
            onClick={() => {
              void onDelete(task.id);
              onClose();
            }}
            className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        ) : undefined
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-4">
        <div>
          <label htmlFor="task-title" className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">
            Title
          </label>
          <input
            id="task-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs to get done?"
            className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 text-sm font-medium text-zinc-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div>
          <label htmlFor="task-desc" className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">
            Description
          </label>
          <textarea
            id="task-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add context or details..."
            className="w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="task-status" className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Status
            </label>
            <select
              id="task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {(Object.keys(TASK_STATUS_LABELS) as TaskStatus[]).map((s) => (
                <option key={s} value={s}>
                  {TASK_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-priority" className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {(Object.keys(TASK_PRIORITY_CONFIG) as TaskPriority[]).map((p) => (
                <option key={p} value={p}>
                  {TASK_PRIORITY_CONFIG[p].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-due" className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Due Date
            </label>
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div>
            <label htmlFor="task-folder" className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Folder
            </label>
            <select
              id="task-folder"
              value={folderId ?? ''}
              onChange={(e) => setFolderId(e.target.value || null)}
              className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="">No folder</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Subtask Checklist */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">
            Checklist ({checklist.filter((c) => c.checked).length}/{checklist.length})
          </span>
          {checklist.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-lg border border-zinc-200/70 px-2.5 py-1.5 dark:border-zinc-800">
              <button
                type="button"
                aria-label={item.checked ? 'Uncheck subtask' : 'Check subtask'}
                onClick={() =>
                  setChecklist((prev) =>
                    prev.map((c) => (c.id === item.id ? { ...c, checked: !c.checked } : c))
                  )
                }
              >
                {item.checked ? (
                  <CheckSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                ) : (
                  <Square className="h-4 w-4 text-zinc-400" />
                )}
              </button>
              <span className={`flex-1 text-xs ${item.checked ? 'text-zinc-400 line-through' : 'text-zinc-800 dark:text-zinc-200'}`}>
                {item.text}
              </span>
              <IconButton
                size="sm"
                label="Remove subtask"
                onClick={() => setChecklist((prev) => prev.filter((c) => c.id !== item.id))}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
            </div>
          ))}
          <div className="flex gap-2">
            <input
              type="text"
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSubtask();
                }
              }}
              placeholder="Add checklist step..."
              aria-label="New checklist step"
              className="h-8 flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <Button size="sm" variant="secondary" onClick={handleAddSubtask}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </Button>
          </div>
        </div>

        {/* Tags */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">Tags</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 px-2 py-0.5 text-xs text-blue-700 dark:text-blue-300"
              >
                #{tag}
                <button
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              placeholder="Add tag + Enter"
              aria-label="Add task tag"
              className="h-7 w-28 rounded-md border border-zinc-200 bg-white px-2 text-xs text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={!title.trim()}>
            {task ? 'Save Changes' : 'Create Task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
