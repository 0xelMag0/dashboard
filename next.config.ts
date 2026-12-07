import type { NextConfig } from 'next';

// 'unsafe-eval' in dev only: React dev mode rebuilds call stacks with eval(); production never uses it.
const scriptSources = process.env.NODE_ENV === 'development' ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self' 'unsafe-inline'";

// 'unsafe-inline' scripts: Next.js inlines its bootstrap and RSC payload; removing it needs per-request nonces.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src ${scriptSources}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig: NextConfig = {
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
      ],
    },
  ],
};

export default nextConfig;
