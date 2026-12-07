'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/', label: 'Overview' },
  { href: '/referrers', label: 'Referrers' },
  { href: '/transactions', label: 'Transactions' },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  return (
    <nav className="flex h-full flex-1 items-center gap-2 overflow-x-auto">
      {TABS.map((tab) => (
        <Button
          key={tab.href}
          asChild
          variant="ghost"
          className={cn('text-muted-foreground', pathname === tab.href && 'bg-accent text-foreground')}
        >
          <Link href={tab.href} aria-current={pathname === tab.href ? 'page' : undefined}>
            {tab.label}
          </Link>
        </Button>
      ))}
      <Button variant="ghost" className="ml-auto text-muted-foreground" onClick={signOut}>
        Sign out
      </Button>
    </nav>
  );
}
