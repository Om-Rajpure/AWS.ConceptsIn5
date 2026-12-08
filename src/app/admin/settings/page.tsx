import { Card } from '@/components/ui/Card';

export const metadata = { title: 'Admin Settings' };

export default function AdminSettingsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="font-heading text-2xl font-extrabold text-navy">Studio Settings</h1>
      <Card>
        <h2 className="font-heading text-base font-bold text-navy">Editorial Guardrails</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-ink-muted">
          <li>Published concept versions are immutable; edits create a new draft version.</li>
          <li>Private lecture source files must stay in private storage buckets.</li>
          <li>YouTube tutorial screenshots are strictly prohibited from public assets.</li>
        </ul>
      </Card>
    </div>
  );
}
