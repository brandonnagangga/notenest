import type { AppSettings, NoteColor, NoteType, TaskPriority, TaskStatus } from '@/types';

export const APP_VERSION = '1.0.0';
export const BACKUP_SCHEMA_VERSION = 1;
export const DB_NAME = 'NoteNestDB';

export const NOTE_COLORS: Record<
  NoteColor,
  { label: string; card: string; swatch: string; border: string }
> = {
  default: {
    label: 'Default',
    card: 'bg-white dark:bg-zinc-900',
    swatch: 'bg-white dark:bg-zinc-800 border-zinc-300 dark:border-zinc-600',
    border: 'border-zinc-200/80 dark:border-zinc-800',
  },
  sand: {
    label: 'Sand',
    card: 'bg-amber-50/70 dark:bg-amber-950/25',
    swatch: 'bg-amber-200 dark:bg-amber-700 border-amber-300 dark:border-amber-600',
    border: 'border-amber-200/70 dark:border-amber-900/50',
  },
  sage: {
    label: 'Sage',
    card: 'bg-emerald-50/70 dark:bg-emerald-950/25',
    swatch: 'bg-emerald-200 dark:bg-emerald-700 border-emerald-300 dark:border-emerald-600',
    border: 'border-emerald-200/70 dark:border-emerald-900/50',
  },
  sky: {
    label: 'Sky',
    card: 'bg-sky-50/75 dark:bg-sky-950/25',
    swatch: 'bg-sky-200 dark:bg-sky-700 border-sky-300 dark:border-sky-600',
    border: 'border-sky-200/70 dark:border-sky-900/50',
  },
  lavender: {
    label: 'Lavender',
    card: 'bg-violet-50/70 dark:bg-violet-950/25',
    swatch: 'bg-violet-200 dark:bg-violet-700 border-violet-300 dark:border-violet-600',
    border: 'border-violet-200/70 dark:border-violet-900/50',
  },
  rose: {
    label: 'Rose',
    card: 'bg-rose-50/70 dark:bg-rose-950/25',
    swatch: 'bg-rose-200 dark:bg-rose-700 border-rose-300 dark:border-rose-600',
    border: 'border-rose-200/70 dark:border-rose-900/50',
  },
  peach: {
    label: 'Peach',
    card: 'bg-orange-50/70 dark:bg-orange-950/25',
    swatch: 'bg-orange-200 dark:bg-orange-700 border-orange-300 dark:border-orange-600',
    border: 'border-orange-200/70 dark:border-orange-900/50',
  },
};

export const NOTE_TYPE_LABELS: Record<NoteType, string> = {
  text: 'Plain Text',
  rich: 'Rich Text',
  checklist: 'Checklist',
  tasklist: 'Task List',
  link: 'Saved Links',
  code: 'Code Snippet',
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export const TASK_PRIORITY_CONFIG: Record<
  TaskPriority,
  { label: string; className: string }
> = {
  low: {
    label: 'Low',
    className: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  },
  normal: {
    label: 'Normal',
    className: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  },
  high: {
    label: 'High',
    className: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  urgent: {
    label: 'Urgent',
    className: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  },
};

export const FOLDER_COLORS = [
  '#2563EB',
  '#059669',
  '#D97706',
  '#7C3AED',
  '#E11D48',
  '#0891B2',
  '#52525B',
];

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'app-settings',
  theme: 'system',
  density: 'comfortable',
  defaultNoteColor: 'default',
  defaultView: 'grid',
  taskView: 'list',
  sidebarCollapsed: false,
  updatedAt: 0,
};
