import { StateNotice } from '@/components/ui/StateNotice';

export const metadata = { title: 'Admin Asset Library' };

export default function AdminAssetsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="font-heading text-2xl font-extrabold text-navy">Asset Library</h1>
      <StateNotice
        kind="empty"
        title="Asset Storage Policies Ready for Phase 2"
        description="Approved public learning diagrams and private editorial reference documents will be stored in separate Supabase Storage buckets with MIME/size validation."
      />
    </div>
  );
}
