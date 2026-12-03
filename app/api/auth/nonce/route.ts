import { issueNonce, loadAuthConfig } from '@/lib/auth';

export function GET(): Response {
  return Response.json({ nonce: issueNonce(loadAuthConfig().secret, Date.now()) });
}
