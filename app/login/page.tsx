'use client';

import { BrowserProvider } from 'ethers';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { loginMessage } from '@/lib/login-message';

async function readNonce(response: Response): Promise<string> {
  const body: unknown = await response.json();
  if (typeof body === 'object' && body !== null && 'nonce' in body && typeof body.nonce === 'string') {
    return body.nonce;
  }
  throw new Error('Bad nonce response');
}

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function signIn() {
    setError(null);
    setBusy(true);
    try {
      if (!window.ethereum) throw new Error('No wallet found');
      const signer = await new BrowserProvider(window.ethereum).getSigner();
      const nonce = await readNonce(await fetch('/api/auth/nonce'));
      const signature = await signer.signMessage(loginMessage(signer.address, nonce, window.location.host));
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: signer.address, nonce, signature }),
      });
      if (!response.ok) throw new Error('Sign-in rejected. Check the dashboard domain setting and use https');
      router.replace('/');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign-in failed');
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <div className="card login-card">
        <h1 className="card-title">MetaDexaAdmin</h1>
        <button className="button" onClick={signIn} disabled={busy}>
          Connect wallet and sign
        </button>
        {error && <p className="error">{error}</p>}
      </div>
    </main>
  );
}
