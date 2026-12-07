import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PAGE_SIZES } from '@/lib/format';

interface PagerProps {
  basePath: string;
  page: number;
  pageSize: number;
  hasNext: boolean;
}

export function Pager({ basePath, page, pageSize, hasNext }: PagerProps) {
  const href = (targetPage: number, targetSize: number) => `${basePath}?page=${targetPage}&pageSize=${targetSize}`;
  return (
    <div className="mt-4 flex flex-wrap items-center justify-end gap-4 text-muted-foreground">
      <nav aria-label="Rows per page" className="mr-auto flex items-center gap-2">
        Rows:
        {PAGE_SIZES.map((size) => (
          // Page 1 because the current page number may not exist at the new size.
          <Button key={size} asChild variant={size === pageSize ? 'secondary' : 'ghost'} size="sm">
            <Link href={href(1, size)} aria-current={size === pageSize ? 'true' : undefined}>
              {size}
            </Link>
          </Button>
        ))}
      </nav>
      <Button asChild={page > 1} variant="outline" size="sm" disabled={page <= 1}>
        {page > 1 ? <Link href={href(page - 1, pageSize)}>Previous</Link> : 'Previous'}
      </Button>
      <span>Page {page}</span>
      <Button asChild={hasNext} variant="outline" size="sm" disabled={!hasNext}>
        {hasNext ? <Link href={href(page + 1, pageSize)}>Next</Link> : 'Next'}
      </Button>
    </div>
  );
}
