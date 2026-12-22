import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';

const PUBLIC_PATHS = [
  '/unlock',
  '/api/auth/verify-pin',
  '/api/auth/logout',
  '/manifest.json',
  '/sw.js',
  '/offline.html',
  '/favicon.ico',
];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  if (pathname.startsWith('/_next/')) return true;
  if (pathname.startsWith('/icons/')) return true;
  return false;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicPath(pathname)) {
    // If already authenticated and visiting /unlock, send them directly to /
    if (pathname === '/unlock') {
      const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
      if (await verifySessionToken(token)) {
        return NextResponse.redirect(new URL('/', request.url));
      }
    }
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isValid = await verifySessionToken(token);

  if (!isValid) {
    const unlockUrl = new URL('/unlock', request.url);
    if (pathname !== '/') {
      unlockUrl.searchParams.set('next', pathname);
    }
    return NextResponse.redirect(unlockUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|icons/|manifest\\.json|sw\\.js|offline\\.html).*)'],
};
