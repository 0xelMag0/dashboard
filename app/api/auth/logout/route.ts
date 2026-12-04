import { NextResponse } from 'next/server';
import { PROOF_COOKIE } from '@/lib/proof';

// Clears the browser cookie only; the API keeps accepting the signed proof until it expires.
export function POST(): NextResponse {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(PROOF_COOKIE, '', {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    expires: new Date(0),
  });
  return response;
}
