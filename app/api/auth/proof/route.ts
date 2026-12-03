import { NextResponse } from 'next/server';
import { getOverviewStats, tryQuery } from '@/lib/api';
import { PROOF_COOKIE, parseProof, toCookieValue, type Proof } from '@/lib/proof';
import { apiClient } from '@/lib/server-api';

function parseBody(body: unknown, now: number): Proof | null {
  if (typeof body !== 'object' || body === null) return null;
  const message = 'message' in body ? body.message : undefined;
  const signature = 'signature' in body ? body.signature : undefined;
  if (typeof message !== 'string' || typeof signature !== 'string') return null;
  return parseProof(message, signature, now);
}

export async function POST(request: Request): Promise<Response> {
  const proof = parseBody(await request.json().catch(() => null), Date.now());
  if (!proof) return new Response(null, { status: 400 });

  // The API has no login route, so one read is how the proof is checked before it is stored.
  const check = await tryQuery<unknown>(() => getOverviewStats(apiClient(proof)), null);
  if (check.unauthorized) return new Response(null, { status: 401 });
  if (check.failed) return new Response(null, { status: 502 });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(PROOF_COOKIE, toCookieValue(proof), {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    expires: new Date(proof.expiresAt),
  });
  return response;
}
