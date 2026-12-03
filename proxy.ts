import { NextResponse, type NextRequest } from 'next/server.js';
import { SESSION_COOKIE, readSession } from './lib/auth.ts';

// Next.js 16 renamed middleware.ts to proxy.ts; it runs on Node, so node:crypto works here.
// Explicit extensions (not the @/ alias) so node --test can import this file.
const PUBLIC_PATHS = new Set(['/login', '/api/auth/nonce', '/api/auth/login']);

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const admin = readSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (admin) return NextResponse.next();

  if (pathname.startsWith('/api/')) return new NextResponse(null, { status: 401 });
  return NextResponse.redirect(new URL('/login', request.url));
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
