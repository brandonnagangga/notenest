'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Columns3,
  Folder as FolderIcon,
  ListTodo,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Folder, Task, TaskPriority, TaskStatus, TaskViewMode } from '@/types';
import { TASK_PRIORITY_CONFIG, TASK_STATUS_LABELS } from '@/lib/constants';
import { formatShortDate, getTodayIsoDate, isOverdueIso, isTodayIso, isUpcomingIso } from '@/lib/dates';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

type TaskFilter = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed';

interface TaskWorkspaceProps {
  tasks: Task[];
  folders: Folder[];
  viewMode: TaskViewMode;
  initialFilter?: TaskFilter;
  searchQuery?: string;
  onChangeViewMode: (mode: TaskViewMode) => void;
  onQuickCreateTask: (title: string, dueDate: string | null) => Promise<void>;
  onOpenTask: (task: Task) => void;
  onNewTaskModal: () => void;
  onToggleComplete: (id: string) => void;
  onUpdateTaskStatus: (id: string, status: TaskStatus) => void;
  onDeleteTask: (id: string) => void;
}

const PRIORITY_RANK: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};

export function TaskWorkspace({
  tasks,
  folders,
  viewMode,
  initialFilter = 'all',
  searchQuery = '',
  onChangeViewMode,
  onQuickCreateTask,
  onOpenTask,
  onNewTaskModal,
  onToggleComplete,
  onUpdateTaskStatus,
  onDeleteTask,
}: TaskWorkspaceProps) {
  const [filter, setFilter] = useState<TaskFilter>(initialFilter);
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [quickTitle, setQuickTitle] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);

  const folderMap = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);

  const counts = useMemo(() => {
    const active = tasks.filter((t) => t.status !== 'completed');
    return {
      all: active.length,
      today: active.filter((t) => isTodayIso(t.dueDate)).length,
      upcoming: active.filter((t) => isUpcomingIso(t.dueDate)).length,
      overdue: active.filter((t) => isOverdueIso(t.dueDate)).length,
      completed: tasks.filter((t) => t.status === 'completed').length,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks
      .filter((task) => {
        if (filter === 'today') return task.status !== 'completed' && isTodayIso(task.dueDate);
        if (filter === 'upcoming') return task.status !== 'completed' && isUpcomingIso(task.dueDate);
        if (filter === 'overdue') return task.status !== 'completed' && isOverdueIso(task.dueDate);
        if (filter === 'completed') return task.status === 'completed';
        return true;
      })
      .filter((task) => (priorityFilter === 'all' ? true : task.priority === priorityFilter))
      .filter((task) => {
        if (!q) return true;
        return (
          task.title.toLowerCase().includes(q) ||
          task.description.toLowerCase().includes(q) ||
          task.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.status === 'completed' && b.status !== 'completed') return 1;
        if (a.status !== 'completed' && b.status === 'completed') return -1;
        const prioDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (prioDiff !== 0) return prioDiff;
        return b.updatedAt - a.updatedAt;
      });
  }, [tasks, filter, priorityFilter, searchQuery]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const due = filter === 'today' ? getTodayIsoDate() : null;
    await onQuickCreateTask(quickTitle.trim(), due);
    setQuickTitle('');
  };

  const renderTaskRow = (task: Task) => {
    const isCompleted = task.status === 'completed';
    const overdue = !isCompleted && isOverdueIso(task.dueDate);
    const folder = task.folderId ? folderMap.get(task.folderId) : undefined;
    const checkDone = task.checklist.filter((c) => c.checked).length;
    const checkTotal = task.checklist.length;
    const prio = TASK_PRIORITY_CONFIG[task.priority];

    return (
      <div
        key={task.id}
        draggable={viewMode === 'kanban'}
        onDragStart={(e) => {
          if (viewMode !== 'kanban') return;
          setDraggedTaskId(task.id);
          e.dataTransfer.setData('text/notenest-task-id', task.id);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onDragEnd={() => {
          setDraggedTaskId(null);
          setDragOverStatus(null);
        }}
        onClick={() => onOpenTask(task)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenTask(task);
          }
        }}
        className={`group flex items-start gap-3 rounded-xl border border-zinc-200/80 bg-white p-3 shadow-card transition-all hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-zinc-800 dark:bg-zinc-900 ${
          viewMode === 'kanban'
            ? draggedTaskId === task.id
              ? 'cursor-grabbing opacity-50'
              : 'cursor-grab active:cursor-grabbing'
            : 'cursor-pointer'
        }`}
      >
        <button
          type="button"
          aria-label={isCompleted ? `Mark "${task.title}" incomplete` : `Mark "${task.title}" complete`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleComplete(task.id);
          }}
          className="mt-0.5 shrink-0 text-zinc-400 transition-colors hover:text-blue-600 dark:hover:text-blue-400"
        >
          {isCompleted ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Circle className="h-5 w-5" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-sm font-medium ${
                isCompleted
                  ? 'text-zinc-400 line-through dark:text-zinc-500'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {task.title}
            </span>
            <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${prio.className}`}>
              {prio.label}
            </span>
          </div>

          {task.description && (
            <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
              {task.description}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
            {task.dueDate && (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium ${
                  overdue
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : isTodayIso(task.dueDate)
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                }`}
              >
                <Calendar className="h-3 w-3" aria-hidden="true" />
                {isTodayIso(task.dueDate) ? 'Today' : formatShortDate(task.dueDate)}
                {overdue ? ' (Overdue)' : ''}
              </span>
            )}

            {checkTotal > 0 && (
              <span className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                <span className="h-1.5 w-14 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                  <span
                    className="block h-full bg-blue-600 transition-all dark:bg-blue-400"
                    style={{ width: `${Math.round((checkDone / checkTotal) * 100)}%` }}
                  />
                </span>
                <span>
                  {checkDone}/{checkTotal}
                </span>
              </span>
            )}

            {folder && (
              <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                <FolderIcon className="h-3 w-3" style={{ color: folder.color }} aria-hidden="true" />
                {folder.name}
              </span>
            )}

            {task.tags.map((tag) => (
              <span key={tag} className="text-blue-600 dark:text-blue-400">
                #{tag}
              </span>
            ))}
          </div>
        </div>

        <div
          className="flex shrink-0 items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          {viewMode === 'list' && (
            <select
              value={task.status}
              aria-label={`Change status for ${task.title}`}
              onChange={(e) => onUpdateTaskStatus(task.id, e.target.value as TaskStatus)}
              className="h-7 rounded-lg border border-zinc-200 bg-zinc-50 px-1.5 text-[11px] text-zinc-700 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              {(Object.keys(TASK_STATUS_LABELS) as TaskStatus[]).map((s) => (
                <option key={s} value={s}>
                  {TASK_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          )}
          <IconButton
            size="sm"
            label="Delete task"
            onClick={() => onDeleteTask(task.id)}
            className="text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </IconButton>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Filter & View Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Task filters">
          {(
            [
              ['all', 'All', counts.all],
              ['today', 'Today', counts.today],
              ['upcoming', 'Upcoming', counts.upcoming],
              ['overdue', 'Overdue', counts.overdue],
              ['completed', 'Completed', counts.completed],
            ] as [TaskFilter, string, number][]
          ).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                filter === key
                  ? 'bg-blue-600 text-white dark:bg-blue-500'
                  : 'bg-white text-zinc-600 ring-1 ring-zinc-200/80 hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800 dark:hover:bg-zinc-800'
              }`}
            >
              <span>{label}</span>
              <span
                className={`text-[10px] ${
                  filter === key ? 'text-blue-100' : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                {count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
            aria-label="Filter by priority"
            className="h-8 rounded-lg border border-zinc-200 bg-white px-2 text-xs text-zinc-700 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <option value="all">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>

          <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-900">
            <button
              type="button"
              aria-label="List view"
              onClick={() => onChangeViewMode('list')}
              className={`rounded-md p-1.5 ${
                viewMode === 'list'
                  ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
              }`}
            >
              <ListTodo className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Kanban view"
              onClick={() => onChangeViewMode('kanban')}
              className={`rounded-md p-1.5 ${
                viewMode === 'kanban'
                  ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Add Task Bar */}
      <form onSubmit={handleQuickAdd} className="flex gap-2">
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Add a task quickly and press Enter..."
          aria-label="Quick add task"
          className="h-10 flex-1 rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <Button type="submit" variant="primary" size="lg" disabled={!quickTitle.trim()}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Add Task</span>
        </Button>
        <Button type="button" variant="secondary" size="lg" onClick={onNewTaskModal}>
          Details
        </Button>
      </form>

      {/* Task List or Kanban Board */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="h-5 w-5" aria-hidden="true" />}
          title="No tasks here"
          description="Add a quick task above or create a detailed task with due dates and checklists."
          actionLabel="New Task"
          onAction={onNewTaskModal}
        />
      ) : viewMode === 'list' ? (
        <div className="space-y-2">{filteredTasks.map(renderTaskRow)}</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {(['todo', 'in_progress', 'completed'] as TaskStatus[]).map((colStatus) => {
            const colTasks = filteredTasks.filter((t) => t.status === colStatus);
            const isDropTarget = dragOverStatus === colStatus;
            return (
              <section
                key={colStatus}
                aria-label={TASK_STATUS_LABELS[colStatus]}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverStatus !== colStatus) setDragOverStatus(colStatus);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setDragOverStatus((prev) => (prev === colStatus ? null : prev));
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const taskId =
                    draggedTaskId || e.dataTransfer.getData('text/notenest-task-id');
                  setDraggedTaskId(null);
                  setDragOverStatus(null);
                  if (taskId) {
                    const source = tasks.find((t) => t.id === taskId);
                    if (source && source.status !== colStatus) {
                      onUpdateTaskStatus(taskId, colStatus);
                    }
                  }
                }}
                className={`flex min-h-[180px] flex-col gap-2.5 rounded-2xl border p-3 transition-colors ${
                  isDropTarget
                    ? 'border-blue-400 bg-blue-50/60 ring-2 ring-blue-500/20 dark:border-blue-500 dark:bg-blue-950/30'
                    : 'border-zinc-200/80 bg-zinc-100/50 dark:border-zinc-800 dark:bg-zinc-900/40'
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    {TASK_STATUS_LABELS[colStatus]}
                  </h3>
                  <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                    {colTasks.length}
                  </span>
                </div>
                <div className="flex-1 space-y-2">
                  {colTasks.length === 0 ? (
                    <p className="py-6 text-center text-xs text-zinc-400 dark:text-zinc-500">
                      {isDropTarget ? 'Drop task here' : 'No tasks'}
                    </p>
                  ) : (
                    colTasks.map(renderTaskRow)
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
