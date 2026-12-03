import { NextResponse, type NextRequest } from 'next/server.js';
import { PROOF_COOKIE, readProofCookie } from './lib/proof.ts';

// Next.js 16 renamed middleware.ts to proxy.ts.
// Explicit extensions (not the @/ alias) so node --test can import this file.
const PUBLIC_PATHS = new Set(['/login', '/api/auth/proof']);

// Only checks that an unexpired proof exists; the API verifies it on every data request.
export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  if (readProofCookie(request.cookies.get(PROOF_COOKIE)?.value, Date.now())) return NextResponse.next();

  if (pathname.startsWith('/api/')) return new NextResponse(null, { status: 401 });
  return NextResponse.redirect(new URL('/login', request.url));
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
