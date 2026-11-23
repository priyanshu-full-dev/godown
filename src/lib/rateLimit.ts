import { LoginAttemptModel } from '@/models/LoginAttempt';

export const MAX_LOGIN_ATTEMPTS = 3;
export const LOCKOUT_DURATION_SECONDS = 300; // 5 minutes lockout after 3 failed attempts
export const ATTEMPT_WINDOW_SECONDS = 900; // 15 minutes window to track failed attempts

interface MemoryRecord {
  attempts: number;
  lockoutUntil: number | null; // timestamp in ms
  expiresAt: number; // timestamp in ms
}

// In-memory cache for ultra-fast check (prevents DB hits when already locked)
const memoryStore = new Map<string, MemoryRecord>();

// Periodic in-memory cleanup every 5 minutes
if (typeof setInterval !== 'undefined') {
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, val] of memoryStore.entries()) {
      if (val.expiresAt < now) {
        memoryStore.delete(key);
      }
    }
  }, 5 * 60 * 1000);
  if (cleanupTimer.unref) cleanupTimer.unref();
}

export function formatCooldownTime(seconds: number): string {
  if (seconds <= 0) return '0 seconds';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs} second${secs === 1 ? '' : 's'}`;
  if (secs === 0) return `${mins} minute${mins === 1 ? '' : 's'}`;
  return `${mins}m ${secs}s`;
}

/**
 * Checks if the given phone or IP is currently locked out.
 * Runs in-memory check first (0ms), then checks MongoDB.
 */
export async function checkLoginRateLimit(
  phone: string,
  ip: string
): Promise<{ isLocked: boolean; retryAfterSeconds: number; attemptsRemaining: number }> {
  const now = Date.now();
  const keys = [`phone:${phone}`, `ip:${ip}`];

  // 1. Fast in-memory check
  for (const k of keys) {
    const cached = memoryStore.get(k);
    if (cached && cached.lockoutUntil && cached.lockoutUntil > now) {
      const remainingSecs = Math.max(1, Math.ceil((cached.lockoutUntil - now) / 1000));
      return { isLocked: true, retryAfterSeconds: remainingSecs, attemptsRemaining: 0 };
    }
  }

  // 2. Database check
  try {
    const records = await LoginAttemptModel.find({
      key: { $in: keys },
      expiresAt: { $gt: new Date(now) }
    }).lean();

    let maxLockout = 0;
    let maxAttempts = 0;

    for (const rec of records) {
      if (rec.lockoutUntil) {
        const lockTime = new Date(rec.lockoutUntil).getTime();
        if (lockTime > now && lockTime > maxLockout) {
          maxLockout = lockTime;
        }
      }
      if (rec.attempts > maxAttempts) {
        maxAttempts = rec.attempts;
      }

      // Sync to memory cache
      memoryStore.set(rec.key, {
        attempts: rec.attempts,
        lockoutUntil: rec.lockoutUntil ? new Date(rec.lockoutUntil).getTime() : null,
        expiresAt: new Date(rec.expiresAt).getTime()
      });
    }

    if (maxLockout > now) {
      const retryAfter = Math.max(1, Math.ceil((maxLockout - now) / 1000));
      return { isLocked: true, retryAfterSeconds: retryAfter, attemptsRemaining: 0 };
    }

    const remaining = Math.max(0, MAX_LOGIN_ATTEMPTS - maxAttempts);
    return { isLocked: false, retryAfterSeconds: 0, attemptsRemaining: remaining };
  } catch (err) {
    console.warn('[RateLimit] DB check fallback to memory:', err);
    // If DB fails, rely on memory
    for (const k of keys) {
      const cached = memoryStore.get(k);
      if (cached && cached.lockoutUntil && cached.lockoutUntil > now) {
        const remainingSecs = Math.max(1, Math.ceil((cached.lockoutUntil - now) / 1000));
        return { isLocked: true, retryAfterSeconds: remainingSecs, attemptsRemaining: 0 };
      }
    }
    return { isLocked: false, retryAfterSeconds: 0, attemptsRemaining: MAX_LOGIN_ATTEMPTS };
  }
}

/**
 * Records a failed login attempt for both phone and IP.
 * If attempts reach 3, locks them out for LOCKOUT_DURATION_SECONDS (5 minutes).
 */
export async function recordFailedLogin(
  phone: string,
  ip: string
): Promise<{ isLocked: boolean; retryAfterSeconds: number; attemptsRemaining: number }> {
  const now = Date.now();
  const keys = [`phone:${phone}`, `ip:${ip}`];

  let maxAttemptsAfter = 0;
  let isLockedNow = false;

  for (const key of keys) {
    // 1. Update in-memory store
    const existingMem = memoryStore.get(key);
    const prevAttempts = (existingMem && existingMem.expiresAt > now) ? existingMem.attempts : 0;
    const newAttempts = prevAttempts + 1;

    let lockoutUntilMs: number | null = null;
    let expiresAtMs = now + ATTEMPT_WINDOW_SECONDS * 1000;

    if (newAttempts >= MAX_LOGIN_ATTEMPTS) {
      lockoutUntilMs = now + LOCKOUT_DURATION_SECONDS * 1000;
      expiresAtMs = lockoutUntilMs + 60 * 1000; // retain record through lockout
      isLockedNow = true;
    }

    memoryStore.set(key, {
      attempts: newAttempts,
      lockoutUntil: lockoutUntilMs,
      expiresAt: expiresAtMs
    });

    if (newAttempts > maxAttemptsAfter) {
      maxAttemptsAfter = newAttempts;
    }

    // 2. Persist to MongoDB
    try {
      await LoginAttemptModel.findOneAndUpdate(
        { key },
        {
          $set: {
            attempts: newAttempts,
            lockoutUntil: lockoutUntilMs ? new Date(lockoutUntilMs) : null,
            lastAttemptAt: new Date(now),
            expiresAt: new Date(expiresAtMs)
          }
        },
        { upsert: true, new: true }
      );
    } catch (err) {
      console.error(`[RateLimit] Failed to persist login attempt for ${key}:`, err);
    }
  }

  if (isLockedNow) {
    return {
      isLocked: true,
      retryAfterSeconds: LOCKOUT_DURATION_SECONDS,
      attemptsRemaining: 0
    };
  }

  const remaining = Math.max(0, MAX_LOGIN_ATTEMPTS - maxAttemptsAfter);
  return {
    isLocked: false,
    retryAfterSeconds: 0,
    attemptsRemaining: remaining
  };
}

/**
 * Resets rate limit counters after successful login.
 */
export async function resetLoginRateLimit(phone: string, ip: string): Promise<void> {
  const keys = [`phone:${phone}`, `ip:${ip}`];

  // Clear memory cache
  for (const k of keys) {
    memoryStore.delete(k);
  }

  // Clear MongoDB records
  try {
    await LoginAttemptModel.deleteMany({ key: { $in: keys } });
  } catch (err) {
    console.warn('[RateLimit] Failed to delete rate limit records from DB:', err);
  }
}

