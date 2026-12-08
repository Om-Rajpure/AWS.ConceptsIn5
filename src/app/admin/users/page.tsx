import { StateNotice } from '@/components/ui/StateNotice';

export const metadata = { title: 'Admin Users & Roles' };

export default function AdminUsersPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="font-heading text-2xl font-extrabold text-navy">Users &amp; Roles</h1>
      <StateNotice
        kind="forbidden"
        title="Role Management Restricted to Admin Role (Phase 2 & 4)"
        description="Role assignments are stored in a protected server-controlled user_roles table with audit logging and cannot be modified by learners."
      />
    </div>
  );
}
