export const SESSION_COOKIE_NAME = 'notenest_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSecretKey(): string {
  const secret = process.env.NOTENEST_SESSION_SECRET?.trim();
  if (secret && secret.length >= 16) return secret;
  const pin = process.env.NOTENEST_ACCESS_PIN?.trim() ?? '';
  return `notenest-fallback-key::${pin}`;
}

async function hmacSignHex(payload: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function createSessionToken(): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const nonceBytes = new Uint8Array(12);
  crypto.getRandomValues(nonceBytes);
  const nonce = Array.from(nonceBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const payload = `v1.${exp}.${nonce}`;
  const sig = await hmacSignHex(payload, getSecretKey());
  return `${payload}.${sig}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 4) return false;
  const [version, expStr, nonce, sig] = parts;
  if (version !== 'v1' || !nonce || !sig) return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const payload = `${version}.${expStr}.${nonce}`;
  const expectedSig = await hmacSignHex(payload, getSecretKey());
  return constantTimeEqual(sig, expectedSig);
}

export function isValidSixDigitPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

export async function verifyPinAgainstEnv(submittedPin: string): Promise<{
  configured: boolean;
  valid: boolean;
}> {
  const configuredPin = process.env.NOTENEST_ACCESS_PIN?.trim() ?? '';
  if (!isValidSixDigitPin(configuredPin)) {
    return { configured: false, valid: false };
  }
  if (!isValidSixDigitPin(submittedPin)) {
    return { configured: true, valid: false };
  }
  const [submittedHash, configuredHash] = await Promise.all([
    sha256Hex(`notenest-pin::${submittedPin}`),
    sha256Hex(`notenest-pin::${configuredPin}`),
  ]);
  return {
    configured: true,
    valid: constantTimeEqual(submittedHash, configuredHash),
  };
}
