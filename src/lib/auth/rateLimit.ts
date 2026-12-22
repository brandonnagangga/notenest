interface RateLimitRecord {
  failures: number;
  windowStart: number;
  lockedUntil: number;
}

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS_BEFORE_LOCK = 5;

// In-memory store per serverless/edge isolate; cleans up expired entries on access
const store = new Map<string, RateLimitRecord>();

export interface RateLimitCheck {
  allowed: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
}

function getLockDurationMs(failures: number): number {
  if (failures >= 10) return 15 * 60 * 1000; // 15 min
  if (failures >= 8) return 5 * 60 * 1000; // 5 min
  if (failures >= MAX_ATTEMPTS_BEFORE_LOCK) return 60 * 1000; // 1 min
  return 0;
}

export function checkRateLimit(key: string, now = Date.now()): RateLimitCheck {
  const existing = store.get(key);
  if (!existing) {
    return {
      allowed: true,
      retryAfterSeconds: 0,
      remainingAttempts: MAX_ATTEMPTS_BEFORE_LOCK,
    };
  }

  if (existing.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.lockedUntil - now) / 1000)),
      remainingAttempts: 0,
    };
  }

  if (now - existing.windowStart > WINDOW_MS) {
    store.delete(key);
    return {
      allowed: true,
      retryAfterSeconds: 0,
      remainingAttempts: MAX_ATTEMPTS_BEFORE_LOCK,
    };
  }

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remainingAttempts: Math.max(0, MAX_ATTEMPTS_BEFORE_LOCK - existing.failures),
  };
}

export function recordFailedAttempt(key: string, now = Date.now()): RateLimitCheck {
  const existing = store.get(key);
  let record: RateLimitRecord;

  if (!existing || now - existing.windowStart > WINDOW_MS) {
    record = { failures: 1, windowStart: now, lockedUntil: 0 };
  } else {
    record = {
      failures: existing.failures + 1,
      windowStart: existing.windowStart,
      lockedUntil: existing.lockedUntil,
    };
  }

  const lockMs = getLockDurationMs(record.failures);
  if (lockMs > 0) {
    record.lockedUntil = now + lockMs;
  }

  store.set(key, record);

  // Prevent unbounded memory growth
  if (store.size > 5000) {
    for (const [k, v] of store.entries()) {
      if (now - v.windowStart > WINDOW_MS && v.lockedUntil <= now) {
        store.delete(k);
      }
    }
  }

  if (record.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((record.lockedUntil - now) / 1000)),
      remainingAttempts: 0,
    };
  }

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remainingAttempts: Math.max(0, MAX_ATTEMPTS_BEFORE_LOCK - record.failures),
  };
}

export function resetRateLimit(key: string): void {
  store.delete(key);
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}
