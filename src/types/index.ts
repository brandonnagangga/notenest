export type NoteType = 'text' | 'rich' | 'checklist' | 'tasklist' | 'link' | 'code';

export type NoteColor =
  | 'default'
  | 'sand'
  | 'sage'
  | 'sky'
  | 'lavender'
  | 'rose'
  | 'peach';

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface SavedLink {
  id: string;
  url: string;
  title: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  plainText: string;
  type: NoteType;
  checklistItems: ChecklistItem[];
  links: SavedLink[];
  codeLanguage: string;
  color: NoteColor;
  folderId: string | null;
  tags: string[];
  pinned: boolean;
  archived: boolean;
  trashed: boolean;
  trashedAt: number | null;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export type TaskStatus = 'todo' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null; // YYYY-MM-DD
  folderId: string | null;
  tags: string[];
  checklist: ChecklistItem[];
  completedAt: number | null;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface Folder {
  id: string;
  name: string;
  color: string;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type NoteDensity = 'compact' | 'comfortable' | 'spacious';
export type ViewMode = 'grid' | 'list';
export type TaskViewMode = 'list' | 'kanban';
export type SortField = 'updatedAt' | 'createdAt' | 'title';
export type SortDirection = 'asc' | 'desc';

export interface AppSettings {
  id: 'app-settings';
  theme: ThemeMode;
  density: NoteDensity;
  defaultNoteColor: NoteColor;
  defaultView: ViewMode;
  taskView: TaskViewMode;
  sidebarCollapsed: boolean;
  updatedAt: number;
}

export type WorkspaceSection =
  | 'all'
  | 'today'
  | 'tasks'
  | 'pinned'
  | 'archive'
  | 'trash'
  | 'folder'
  | 'tag'
  | 'settings';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface SharedNoteSnapshot {
  v: 1;
  title: string;
  content: string;
  type: NoteType;
  checklistItems: ChecklistItem[];
  links: SavedLink[];
  codeLanguage: string;
  color: NoteColor;
  tags: string[];
  sharedAt: number;
}

export interface WorkspaceBackup {
  app: 'NoteNest';
  schemaVersion: number;
  exportedAt: string;
  data: {
    notes: Note[];
    tasks: Task[];
    folders: Folder[];
    settings?: Partial<AppSettings>;
  };
}
