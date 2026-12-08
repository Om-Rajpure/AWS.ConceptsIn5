'use client';

import * as React from 'react';
import { ShieldCheck, Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormControls';
import { Callout } from '@/components/ui/Callout';
import { Modal } from '@/components/ui/Modal';
import { adminFetchJson } from '@/lib/api/admin-client';
import type { StudioUserRecord } from '@/modules/content-admin/studio.types';

export default function AdminUsersPage() {
  const [mode, setMode] = React.useState<'supabase' | 'preview'>('preview');
  const [users, setUsers] = React.useState<StudioUserRecord[]>([]);
  const [search, setSearch] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const [pendingAction, setPendingAction] = React.useState<{
    user: StudioUserRecord;
    nextRole?: 'user' | 'admin';
    nextStatus?: 'active' | 'suspended';
  } | null>(null);

  const load = React.useCallback(async () => {
    const res = await adminFetchJson<{ mode: 'supabase' | 'preview'; users: StudioUserRecord[] }>(
      '/api/v1/admin/users',
    );
    setMode(res.mode);
    setUsers(res.users);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetchJson<{ mode: 'supabase' | 'preview'; users: StudioUserRecord[] }>(
          '/api/v1/admin/users',
        );
        if (active) {
          setMode(res.mode);
          setUsers(res.users);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load users.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const confirmUpdate = async () => {
    if (!pendingAction) return;
    setError(null);
    setNotice(null);
    try {
      await adminFetchJson('/api/v1/admin/users', {
        method: 'PATCH',
        body: JSON.stringify({
          targetUserId: pendingAction.user.userId,
          role: pendingAction.nextRole,
          accountStatus: pendingAction.nextStatus,
        }),
      });
      setNotice(`Updated access for ${pendingAction.user.email}.`);
      setPendingAction(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'User update failed.');
      setPendingAction(null);
    }
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.email.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q),
    );
  }, [users, search]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Users className="h-5 w-5 text-orange" aria-hidden="true" />
          <h1 className="font-heading text-2xl font-extrabold text-navy">
            Users & Access Control
          </h1>
          <Badge tone="navy">2-Role Model: user | admin</Badge>
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          Manage registered learners (<code>user</code>) and platform administrators (
          <code>admin</code>), including account suspension/reactivation with audit trail logging.
        </p>
      </div>

      {mode === 'preview' && users.length === 0 && (
        <Callout variant="info" title="Supabase Auth Not Connected">
          <p>
            Registered user accounts are read live from PostgreSQL <code>profiles</code> and{' '}
            <code>user_roles</code>. Connect Supabase environment variables and run migrations{' '}
            <code>001</code>–<code>011</code> to list and manage live user accounts.
          </p>
        </Callout>
      )}

      {error && (
        <Callout variant="error" title="Access Update Failed">
          <p>{error}</p>
        </Callout>
      )}
      {notice && (
        <Callout variant="success" title="Updated">
          <p>{notice}</p>
        </Callout>
      )}

      <Card>
        <Input
          label="Search Users"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by email or display name..."
        />
      </Card>

      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-subtle bg-canvas text-xs font-semibold uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-4 py-3 sm:px-5">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Account Status</th>
                <th className="px-4 py-3 text-right sm:px-5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filtered.map((u) => (
                <tr key={u.userId} className="hover:bg-canvas/60">
                  <td className="px-4 py-3.5 sm:px-5">
                    <p className="font-heading font-bold text-navy">{u.displayName}</p>
                    <p className="text-xs text-ink-muted">{u.email}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={u.role === 'admin' ? 'orange' : 'navy'}>
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {u.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={u.accountStatus === 'active' ? 'success' : 'error'}>
                      {u.accountStatus}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right sm:px-5">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setPendingAction({
                            user: u,
                            nextRole: u.role === 'admin' ? 'user' : 'admin',
                          })
                        }
                      >
                        {u.role === 'admin' ? 'Demote to user' : 'Promote to admin'}
                      </Button>
                      <Button
                        variant={u.accountStatus === 'active' ? 'destructive' : 'secondary'}
                        size="sm"
                        onClick={() =>
                          setPendingAction({
                            user: u,
                            nextStatus: u.accountStatus === 'active' ? 'suspended' : 'active',
                          })
                        }
                      >
                        {u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-sm text-ink-muted">
                    No user accounts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        title="Confirm Account Access Change"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink">
            Apply access change for <strong>{pendingAction?.user.email}</strong>?
            {pendingAction?.nextRole && (
              <>
                {' '}
                New role: <strong>{pendingAction.nextRole}</strong>.
              </>
            )}
            {pendingAction?.nextStatus && (
              <>
                {' '}
                New account status: <strong>{pendingAction.nextStatus}</strong>.
              </>
            )}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPendingAction(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => void confirmUpdate()}>
              Confirm Change
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
