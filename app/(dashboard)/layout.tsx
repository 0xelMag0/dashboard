import { Nav } from '@/components/Nav';
import { Badge } from '@/components/ui/badge';
import { shortHex } from '@/lib/format';
import { currentProof } from '@/lib/server-api';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const admin = (await currentProof())?.address;
  return (
    <>
      <header className="h-16 border-b">
        <div className="mx-auto flex h-full max-w-[1440px] items-center gap-4 px-4 md:gap-8 md:px-6">
          <span className="text-xl font-bold whitespace-nowrap text-primary">MetaDexaAdmin</span>
          <Nav />
          {admin && (
            <Badge title={admin} className="text-muted-foreground">
              {shortHex(admin)}
            </Badge>
          )}
        </div>
      </header>
      <main className="mx-auto grid max-w-[1440px] gap-6 p-4 md:p-6">{children}</main>
    </>
  );
}
