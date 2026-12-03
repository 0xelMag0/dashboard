import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { tryQuery, type ApiClient } from './api';
import { PROOF_COOKIE, readProofCookie, type Proof } from './proof';

export function apiClient(proof: Proof): ApiClient {
  const baseUrl = process.env.API_URL;
  if (!baseUrl) throw new Error('Missing env: API_URL');
  return { baseUrl, proof, fetcher: fetch };
}

export async function currentProof(): Promise<Proof | null> {
  return readProofCookie((await cookies()).get(PROOF_COOKIE)?.value, Date.now());
}

// Sends the admin back to sign again when the proof is missing, expired or rejected.
export async function loadFromApi<T>(query: (client: ApiClient) => Promise<T>, fallback: T) {
  const proof = await currentProof();
  if (!proof) redirect('/login');
  const result = await tryQuery(() => query(apiClient(proof)), fallback);
  if (result.unauthorized) redirect('/login');
  return result;
}
