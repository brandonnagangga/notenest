const CHANNEL_NAME = 'notenest-workspace-sync';
const STORAGE_KEY = 'notenest-sync-ping';

export type SyncMessage = {
  type: 'workspace-updated';
  sourceId: string;
  timestamp: number;
};

const TAB_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab_${Date.now()}_${Math.random().toString(36).slice(2)}`;

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
  }
  return channel;
}

export function broadcastWorkspaceUpdate(): void {
  if (typeof window === 'undefined') return;
  const message: SyncMessage = {
    type: 'workspace-updated',
    sourceId: TAB_ID,
    timestamp: Date.now(),
  };
  try {
    getChannel()?.postMessage(message);
  } catch {
    // Fallback to localStorage event
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(message));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function subscribeWorkspaceUpdates(onUpdate: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const bc = getChannel();
  const handleChannel = (event: MessageEvent<SyncMessage>) => {
    if (event.data?.type === 'workspace-updated' && event.data.sourceId !== TAB_ID) {
      onUpdate();
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY && event.newValue) {
      try {
        const parsed = JSON.parse(event.newValue) as SyncMessage;
        if (parsed.sourceId !== TAB_ID) {
          onUpdate();
        }
      } catch {
        // Ignore malformed storage payload
      }
    }
  };

  bc?.addEventListener('message', handleChannel);
  window.addEventListener('storage', handleStorage);

  return () => {
    bc?.removeEventListener('message', handleChannel);
    window.removeEventListener('storage', handleStorage);
  };
}
