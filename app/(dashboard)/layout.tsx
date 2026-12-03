import { Nav } from '@/components/Nav';
import { shortHex } from '@/lib/format';
import { currentProof } from '@/lib/server-api';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const admin = (await currentProof())?.address;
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
