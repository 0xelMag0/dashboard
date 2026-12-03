// Used by both client and server; keep free of Node-only imports.
export function loginMessage(address: string, nonce: string, domain: string): string {
  return `MetaDexa admin login on ${domain}. No transaction is sent. Nonce: ${nonce}`;
}
