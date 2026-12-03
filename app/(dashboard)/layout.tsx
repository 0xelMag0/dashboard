import { cookies } from 'next/headers';
import { Nav } from '@/components/Nav';
import { SESSION_COOKIE, readSession } from '@/lib/auth';
import { shortHex } from '@/lib/format';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const store = await cookies();
  const admin = readSession(store.get(SESSION_COOKIE)?.value);
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <span className="brand">MetaDexaAdmin</span>
          <Nav />
          {admin && <span className="wallet" title={admin}>{shortHex(admin)}</span>}
        </div>
      </header>
      <main className="content">{children}</main>
    </>
  );
}
