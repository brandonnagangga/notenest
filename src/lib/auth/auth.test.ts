import { afterEach, describe, expect, it } from 'vitest';
import {
  createSessionToken,
  isValidSixDigitPin,
  verifyPinAgainstEnv,
  verifySessionToken,
} from '@/lib/auth/session';
import { checkRateLimit, recordFailedAttempt, resetRateLimit } from '@/lib/auth/rateLimit';

describe('6-Digit PIN Auth & Session Signing', () => {
  const originalPin = process.env.NOTENEST_ACCESS_PIN;
  const originalSecret = process.env.NOTENEST_SESSION_SECRET;

  afterEach(() => {
    process.env.NOTENEST_ACCESS_PIN = originalPin;
    process.env.NOTENEST_SESSION_SECRET = originalSecret;
  });

  it('validates 6-digit numeric PIN format strictly', () => {
    expect(isValidSixDigitPin('123456')).toBe(true);
    expect(isValidSixDigitPin('000000')).toBe(true);
    expect(isValidSixDigitPin('12345')).toBe(false);
    expect(isValidSixDigitPin('1234567')).toBe(false);
    expect(isValidSixDigitPin('12ab56')).toBe(false);
  });

  it('verifies PIN against NOTENEST_ACCESS_PIN safely', async () => {
    process.env.NOTENEST_ACCESS_PIN = '482910';
    process.env.NOTENEST_SESSION_SECRET = 'test-secret-key-at-least-16-chars';

    expect(await verifyPinAgainstEnv('482910')).toEqual({ configured: true, valid: true });
    expect(await verifyPinAgainstEnv('000000')).toEqual({ configured: true, valid: false });
    expect(await verifyPinAgainstEnv('bad')).toEqual({ configured: true, valid: false });
  });

  it('signs and verifies HMAC session tokens and rejects tampered tokens', async () => {
    process.env.NOTENEST_ACCESS_PIN = '482910';
    process.env.NOTENEST_SESSION_SECRET = 'test-secret-key-at-least-16-chars';

    const token = await createSessionToken();
    expect(await verifySessionToken(token)).toBe(true);
    expect(await verifySessionToken(`${token}tampered`)).toBe(false);
    expect(await verifySessionToken(undefined)).toBe(false);
  });
});

describe('Server-Side PIN Rate Limiting', () => {
  it('allows up to 5 failures then locks out with escalating cooldown and resets on success', () => {
    const ip = '203.0.113.42';
    const baseTime = 1_700_000_000_000;
    resetRateLimit(ip);

    expect(checkRateLimit(ip, baseTime).allowed).toBe(true);

    for (let i = 1; i <= 4; i++) {
      const res = recordFailedAttempt(ip, baseTime + i * 1000);
      expect(res.allowed).toBe(true);
      expect(res.remainingAttempts).toBe(5 - i);
    }

    // 5th failure triggers 60-second lockout
    const locked = recordFailedAttempt(ip, baseTime + 5000);
    expect(locked.allowed).toBe(false);
    expect(locked.retryAfterSeconds).toBe(60);

    // Still locked 30s later
    const stillLocked = checkRateLimit(ip, baseTime + 35000);
    expect(stillLocked.allowed).toBe(false);
    expect(stillLocked.retryAfterSeconds).toBe(30);

    // Unlocked after 61s
    expect(checkRateLimit(ip, baseTime + 66000).allowed).toBe(true);

    // Reset clears failure counter
    resetRateLimit(ip);
    expect(checkRateLimit(ip, baseTime + 67000).remainingAttempts).toBe(5);
  });
});
