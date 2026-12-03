import { NextResponse } from 'next/server';
import { SESSION_COOKIE, createSession, loadAuthConfig, verifyLogin, type LoginRequest } from '@/lib/auth';

function parseLoginRequest(body: unknown): LoginRequest | null {
  if (typeof body !== 'object' || body === null) return null;
  const address = 'address' in body ? body.address : undefined;
  const nonce = 'nonce' in body ? body.nonce : undefined;
  const signature = 'signature' in body ? body.signature : undefined;
  if (typeof address !== 'string' || typeof nonce !== 'string' || typeof signature !== 'string') return null;
  return { address, nonce, signature };
}

export async function POST(request: Request): Promise<Response> {
  const config = loadAuthConfig();
  const body: unknown = await request.json().catch(() => null);
  const login = parseLoginRequest(body);
  const now = Date.now();
  if (!login || !verifyLogin(config, login, now)) return new Response(null, { status: 401 });

  const session = createSession(config, login.address, now);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, session.value, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: session.maxAgeSeconds,
  });
  return response;
}
