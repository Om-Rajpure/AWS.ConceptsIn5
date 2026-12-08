import Link from 'next/link';
import { EditorialStatusBadge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { adminContentPreview } from '@/modules/shell-preview/data';

export const metadata = { title: 'Admin Review Queue' };

export default function AdminReviewQueuePage() {
  const pending = adminContentPreview.filter((item) => item.status === 'in_review');

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="font-heading text-2xl font-extrabold text-navy">Review Queue</h1>
      <div className="space-y-3">
        {pending.map((item) => (
          <Card key={item.id} className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <EditorialStatusBadge status={item.status} />
                <span className="text-xs text-ink-muted">v{item.version}</span>
              </div>
              <p className="font-heading text-base font-bold text-navy">{item.title}</p>
              <p className="text-xs text-ink-muted">
                {item.category} &bull; Owner: {item.owner}
              </p>
            </div>
            <Link
              href={`/admin/content/${item.id}`}
              className={buttonClasses({ variant: 'primary', size: 'sm' })}
            >
              Open Review
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
