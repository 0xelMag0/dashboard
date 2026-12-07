'use client';

import { BrowserProvider } from 'ethers';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { loginMessage } from '@/lib/login-message';

function rejectionReason(status: number): string {
  if (status === 401) return 'Sign-in rejected. Check that this wallet is an admin and the API allows this domain';
  return 'Sign-in failed. Check the API address and that it is reachable';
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
      const { host, origin } = window.location;
      const message = loginMessage({ domain: host, origin, address: signer.address, issuedAt: new Date() });
      const signature = await signer.signMessage(message);
      const response = await fetch('/api/auth/proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, signature }),
      });
      if (!response.ok) throw new Error(rejectionReason(response.status));
      router.replace('/');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign-in failed');
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <Card className="w-full max-w-sm text-center">
        <CardHeader>
          <CardTitle as="h1" className="text-primary">MetaDexaAdmin</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Button onClick={signIn} disabled={busy}>
            Connect wallet and sign
          </Button>
          {error && (
            <Alert>
              <AlertDescription>Error: {error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
