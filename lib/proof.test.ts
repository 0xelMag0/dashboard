import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PROOF_LIFETIME_MS, loginMessage } from './login-message.ts';
import { parseProof, proofHeaders, readProofCookie, toCookieValue } from './proof.ts';

const NOW = Date.parse('2026-01-01T00:00:00.000Z');
const ADDRESS = `0x${'Ab'.repeat(20)}`;
const SIGNATURE = `0x${'1f'.repeat(65)}`;
const message = loginMessage({
  domain: 'admin.example.test',
  origin: 'https://admin.example.test',
  address: ADDRESS,
  issuedAt: new Date(NOW),
});

test('builds the exact message the API expects', () => {
  const expected = [
    'admin\\.example\\.test wants you to sign in with your Ethereum account:',
    ADDRESS,
    '',
    'Metadexa referral login\\. No transaction is sent\\.',
    '',
    'URI: https://admin\\.example\\.test',
    'Version: 1',
    'Chain ID: 1',
    'Nonce: [0-9a-f]{16}',
    'Issued At: 2026-01-01T00:00:00\\.000Z',
    'Expiration Time: 2026-01-01T00:30:00\\.000Z',
  ].join('\n');
  assert.match(message, new RegExp(`^${expected}$`));
});

test('round-trips a proof through the cookie and encodes the headers', () => {
  const proof = parseProof(message, SIGNATURE, NOW);
  assert.ok(proof);
  assert.equal(proof.address, ADDRESS);
  assert.deepEqual(readProofCookie(toCookieValue(proof), NOW), proof);
  assert.equal(atob(proofHeaders(proof)['x-wallet-message']), message);
});

test('rejects an expired proof', () => {
  assert.equal(parseProof(message, SIGNATURE, NOW + PROOF_LIFETIME_MS), null);
});

test('rejects malformed input', () => {
  assert.equal(parseProof(message, 'nope', NOW), null);
  assert.equal(parseProof('hello', SIGNATURE, NOW), null);
  assert.equal(parseProof(`${message}é`, SIGNATURE, NOW), null);
  for (const cookie of [undefined, '', 'a.b.c', `!!!.${SIGNATURE}`]) {
    assert.equal(readProofCookie(cookie, NOW), null);
  }
});
