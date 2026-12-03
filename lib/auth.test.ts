import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Wallet } from 'ethers';
import {
  NONCE_MAX_AGE_MS,
  SESSION_MAX_AGE_MS,
  createSession,
  issueNonce,
  verifyLogin,
  verifySession,
  type AuthConfig,
} from './auth.ts';
import { loginMessage } from './login-message.ts';

const NOW = 1_700_000_000_000;
const admin = Wallet.createRandom();
const stranger = Wallet.createRandom();
const config: AuthConfig = {
  secret: 'test-secret-test-secret-test-secret-1234',
  domain: 'admin.example.test',
  admins: [admin.address.toLowerCase()],
};

interface Signer {
  address: string;
  signMessage(message: string): Promise<string>;
}

async function login(signer: Signer, nonce: string, claimed = signer.address) {
  const signature = await signer.signMessage(loginMessage(claimed, nonce, config.domain));
  return { address: claimed, nonce, signature };
}

test('accepts a valid signature from an allowlisted admin', async () => {
  const request = await login(admin, issueNonce(config.secret, NOW));
  assert.equal(verifyLogin(config, request, NOW + 1000), true);
});

test('rejects a signature from the wrong signer', async () => {
  const request = await login(stranger, issueNonce(config.secret, NOW), admin.address);
  assert.equal(verifyLogin(config, request, NOW), false);
});

test('rejects a valid signer that is not allowlisted', async () => {
  const request = await login(stranger, issueNonce(config.secret, NOW));
  assert.equal(verifyLogin(config, request, NOW), false);
});

test('rejects an expired nonce', async () => {
  const request = await login(admin, issueNonce(config.secret, NOW));
  assert.equal(verifyLogin(config, request, NOW + NONCE_MAX_AGE_MS), false);
});

test('rejects a tampered nonce', async () => {
  const [, hmac] = issueNonce(config.secret, NOW - 10 * 60 * 1000).split('.');
  const request = await login(admin, `${NOW}.${hmac}`);
  assert.equal(verifyLogin(config, request, NOW), false);
});

test('rejects a signature made for another domain', async () => {
  const nonce = issueNonce(config.secret, NOW);
  const signature = await admin.signMessage(loginMessage(admin.address, nonce, 'evil.example'));
  assert.equal(verifyLogin(config, { address: admin.address, nonce, signature }, NOW), false);
});

test('accepts a valid session cookie', () => {
  const { value } = createSession(config, admin.address, NOW);
  assert.equal(verifySession(config, value, NOW + 1000), admin.address.toLowerCase());
});

test('rejects an expired session cookie', () => {
  const { value } = createSession(config, admin.address, NOW);
  assert.equal(verifySession(config, value, NOW + SESSION_MAX_AGE_MS), null);
});

test('rejects a tampered session cookie', () => {
  const { value } = createSession(config, admin.address, NOW);
  const [address, expiry, hmac] = value.split('.');
  assert.equal(verifySession(config, `${address}.${Number(expiry) + 60_000}.${hmac}`, NOW), null);
  assert.equal(verifySession(config, `${stranger.address.toLowerCase()}.${expiry}.${hmac}`, NOW), null);
  assert.equal(verifySession(config, undefined, NOW), null);
});
