import { StateNotice } from '@/components/ui/StateNotice';

export const metadata = { title: 'Admin Question Bank' };

export default function AdminQuestionsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="font-heading text-2xl font-extrabold text-navy">Question Bank</h1>
      <StateNotice
        kind="empty"
        title="Question Bank Authoring Ready for Phase 2 & 5"
        description="MCQ/MSQ authoring, option-level explanations, and versioned question publishing will connect to Supabase PostgreSQL here."
      />
    </div>
  );
}
