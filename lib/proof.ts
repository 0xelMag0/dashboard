// The wallet proof the API expects. The API verifies the signature; here it is only parsed and stored.
export const PROOF_COOKIE = 'proof';

const MAX_MESSAGE_LENGTH = 1024;
const PRINTABLE_ASCII = /^[\x20-\x7e\n]+$/;
const SIGNATURE = /^0x[0-9a-fA-F]{2,1000}$/;
const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const EXPIRY_LINE = /\nExpiration Time: (\S+)$/;

export interface Proof {
  readonly message: string;
  readonly signature: string;
  readonly address: string;
  readonly expiresAt: number;
}

// Returns null for a malformed or expired proof.
export function parseProof(message: string, signature: string, now: number): Proof | null {
  if (message.length > MAX_MESSAGE_LENGTH || !PRINTABLE_ASCII.test(message) || !SIGNATURE.test(signature)) return null;
  const address = message.split('\n')[1] ?? '';
  const expiresAt = Date.parse(EXPIRY_LINE.exec(message)?.[1] ?? '');
  // NaN fails the comparison, so an unreadable expiry is refused too.
  if (!ADDRESS.test(address) || !(expiresAt > now)) return null;
  return { message, signature, address, expiresAt };
}

// Base64 because neither headers nor cookies can hold line breaks.
export function proofHeaders(proof: Proof): Record<string, string> {
  return { 'x-wallet-message': btoa(proof.message), 'x-wallet-signature': proof.signature };
}

export function toCookieValue(proof: Proof): string {
  return `${btoa(proof.message)}.${proof.signature}`;
}

export function readProofCookie(value: string | undefined, now: number): Proof | null {
  const [encoded, signature, ...rest] = (value ?? '').split('.');
  if (!encoded || !signature || rest.length > 0) return null;
  let message: string;
  try {
    message = atob(encoded);
  } catch {
    // Not base64: the same as no proof.
    return null;
  }
  return parseProof(message, signature, now);
}
