import Link from 'next/link';

interface PagerProps {
  basePath: string;
  page: number;
  hasNext: boolean;
}

export function Pager({ basePath, page, hasNext }: PagerProps) {
  return (
    <div className="pager">
      {page > 1 ? <Link href={`${basePath}?page=${page - 1}`}>Previous</Link> : <span className="pager-off">Previous</span>}
      <span>Page {page}</span>
      {hasNext ? <Link href={`${basePath}?page=${page + 1}`}>Next</Link> : <span className="pager-off">Next</span>}
    </div>
  );
}
