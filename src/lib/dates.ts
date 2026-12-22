export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isTodayIso(dateStr: string | null): boolean {
  if (!dateStr) return false;
  return dateStr === getTodayIsoDate();
}

export function isOverdueIso(dateStr: string | null): boolean {
  if (!dateStr) return false;
  return dateStr < getTodayIsoDate();
}

export function isUpcomingIso(dateStr: string | null): boolean {
  if (!dateStr) return false;
  return dateStr > getTodayIsoDate();
}

export function formatShortDate(timestampOrIso: number | string | null): string {
  if (!timestampOrIso) return '';
  const date =
    typeof timestampOrIso === 'string'
      ? new Date(`${timestampOrIso}T00:00:00`)
      : new Date(timestampOrIso);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return formatShortDate(timestamp);
}
