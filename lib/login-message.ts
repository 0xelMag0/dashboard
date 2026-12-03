// Used by both client and server; keep free of Node-only imports.
export const PROOF_LIFETIME_MS = 30 * 60 * 1000;
const NONCE_BYTES = 8;

export interface SignInDetails {
  domain: string;
  origin: string;
  address: string;
  issuedAt: Date;
}

function randomNonce(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(NONCE_BYTES)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// The API matches this text exactly: same lines, same order.
export function loginMessage({ domain, origin, address, issuedAt }: SignInDetails): string {
  const expiresAt = new Date(issuedAt.getTime() + PROOF_LIFETIME_MS);
  return [
    `${domain} wants you to sign in with your Ethereum account:`,
    address,
    '',
    'Metadexa referral login. No transaction is sent.',
    '',
    `URI: ${origin}`,
    'Version: 1',
    'Chain ID: 1',
    `Nonce: ${randomNonce()}`,
    `Issued At: ${issuedAt.toISOString()}`,
    `Expiration Time: ${expiresAt.toISOString()}`,
  ].join('\n');
}
