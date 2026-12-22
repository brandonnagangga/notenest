import { NextResponse } from 'next/server';
import {
  createSessionToken,
  isValidSixDigitPin,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  verifyPinAgainstEnv,
} from '@/lib/auth/session';
import {
  checkRateLimit,
  extractClientIp,
  recordFailedAttempt,
  resetRateLimit,
} from '@/lib/auth/rateLimit';

export async function POST(request: Request) {
  const clientIp = extractClientIp(request.headers);
  const rateCheck = checkRateLimit(clientIp);

  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many incorrect attempts. Please wait ${rateCheck.retryAfterSeconds} seconds before trying again.`,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
        remainingAttempts: 0,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(rateCheck.retryAfterSeconds),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid request payload.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const pin =
    body && typeof body === 'object' && typeof (body as { pin?: unknown }).pin === 'string'
      ? (body as { pin: string }).pin.trim()
      : '';

  if (!isValidSixDigitPin(pin)) {
    return NextResponse.json(
      { ok: false, error: 'PIN must be exactly 6 numeric digits.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const verification = await verifyPinAgainstEnv(pin);
  if (!verification.configured) {
    console.error('[NoteNest Auth] Access PIN is missing or not a valid 6-digit numeric value.');
    return NextResponse.json(
      {
        ok: false,
        error: 'Access is temporarily unavailable. Please try again later.',
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!verification.valid) {
    const updatedLimit = recordFailedAttempt(clientIp);
    const status = updatedLimit.allowed ? 401 : 429;
    return NextResponse.json(
      {
        ok: false,
        error: updatedLimit.allowed
          ? `Incorrect PIN. ${updatedLimit.remainingAttempts} ${
              updatedLimit.remainingAttempts === 1 ? 'attempt' : 'attempts'
            } remaining.`
          : `Too many incorrect attempts. Locked for ${updatedLimit.retryAfterSeconds} seconds.`,
        remainingAttempts: updatedLimit.remainingAttempts,
        retryAfterSeconds: updatedLimit.retryAfterSeconds,
      },
      {
        status,
        headers: {
          'Cache-Control': 'no-store',
          ...(updatedLimit.retryAfterSeconds > 0
            ? { 'Retry-After': String(updatedLimit.retryAfterSeconds) }
            : {}),
        },
      }
    );
  }

  resetRateLimit(clientIp);
  const token = await createSessionToken();
  const response = NextResponse.json(
    { ok: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return response;
}
