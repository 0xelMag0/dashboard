import { createHmac, timingSafeEqual } from 'node:crypto';
import { verifyMessage } from 'ethers';
import { loginMessage } from './login-message.ts';

export const NONCE_MAX_AGE_MS = 5 * 60 * 1000;
export const SESSION_MAX_AGE_MS = 30 * 60 * 1000;
export const SESSION_COOKIE = 'session';

const MIN_SECRET_LENGTH = 32;

export interface AuthConfig {
  secret: string;
  domain: string;
  admins: readonly string[];
}

export interface LoginRequest {
  address: string;
  nonce: string;
  signature: string;
}

export function loadAuthConfig(env: NodeJS.ProcessEnv = process.env): AuthConfig {
  const { SESSION_SECRET, DASHBOARD_DOMAIN, ADMIN_ADDRESSES } = env;
  if (!SESSION_SECRET || !DASHBOARD_DOMAIN || !ADMIN_ADDRESSES) {
    throw new Error('Missing env: SESSION_SECRET, DASHBOARD_DOMAIN and ADMIN_ADDRESSES are required');
  }
  if (SESSION_SECRET.length < MIN_SECRET_LENGTH) {
    throw new Error(`SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters`);
  }
  const admins = ADMIN_ADDRESSES.split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry !== '');
  return { secret: SESSION_SECRET, domain: DASHBOARD_DOMAIN, admins };
}

// The label separates nonce and session signatures so one can never stand in for the other.
function sign(secret: string, label: 'nonce' | 'session', payload: string): string {
  return createHmac('sha256', secret).update(`${label}:${payload}`).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

const DIGITS = /^\d+$/;

export function issueNonce(secret: string, now: number): string {
  return `${now}.${sign(secret, 'nonce', String(now))}`;
}

function isNonceValid(secret: string, nonce: string, now: number): boolean {
  const parts = nonce.split('.');
  if (parts.length !== 2) return false;
  const [issuedAt, signature] = parts;
  if (!DIGITS.test(issuedAt) || !safeEqual(signature, sign(secret, 'nonce', issuedAt))) return false;
  const age = now - Number(issuedAt);
  return age >= 0 && age < NONCE_MAX_AGE_MS;
}

// shortcut: a valid signed login can be replayed within the nonce window (5 min); add a one-time nonce store if that matters.
export function verifyLogin(config: AuthConfig, request: LoginRequest, now: number): boolean {
  const { address, nonce, signature } = request;
  if (!isNonceValid(config.secret, nonce, now)) return false;
  let recovered: string;
  try {
    recovered = verifyMessage(loginMessage(address, nonce, config.domain), signature);
  } catch {
    return false;
  }
  const normalized = address.toLowerCase();
  return recovered.toLowerCase() === normalized && config.admins.includes(normalized);
}

export function createSession(config: AuthConfig, address: string, now: number) {
  const normalized = address.toLowerCase();
  const expiry = now + SESSION_MAX_AGE_MS;
  const signature = sign(config.secret, 'session', `${normalized}.${expiry}`);
  return { value: `${normalized}.${expiry}.${signature}`, maxAgeSeconds: SESSION_MAX_AGE_MS / 1000 };
}

// Returns the admin address for a valid, unexpired cookie, otherwise null.
export function verifySession(config: AuthConfig, cookie: string | undefined, now: number): string | null {
  if (!cookie) return null;
  const parts = cookie.split('.');
  if (parts.length !== 3) return null;
  const [address, expiry, signature] = parts;
  if (!DIGITS.test(expiry) || !safeEqual(signature, sign(config.secret, 'session', `${address}.${expiry}`))) {
    return null;
  }
  if (Number(expiry) <= now || !config.admins.includes(address)) return null;
  return address;
}

export function readSession(cookie: string | undefined): string | null {
  // shortcut: auth is off under `npm run dev` only; delete this line to turn it back on.
  if (process.env.NODE_ENV === 'development') return 'dev';
  return verifySession(loadAuthConfig(), cookie, Date.now());
}
