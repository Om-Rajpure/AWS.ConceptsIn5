'use client';

import * as React from 'react';
import { Save, Settings } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/FormControls';
import { Badge } from '@/components/ui/Badge';
import { Callout } from '@/components/ui/Callout';
import { adminFetchJson } from '@/lib/api/admin-client';
import type { PlatformSettingsMap } from '@/modules/content-admin/studio.types';

export default function AdminSettingsPage() {
  const [mode, setMode] = React.useState<'supabase' | 'preview'>('preview');
  const [settings, setSettings] = React.useState<PlatformSettingsMap | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetchJson<{
          mode: 'supabase' | 'preview';
          settings: PlatformSettingsMap;
        }>('/api/v1/admin/settings');
        if (active) {
          setMode(res.mode);
          setSettings(res.settings);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load settings.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminFetchJson<{ settings: PlatformSettingsMap }>('/api/v1/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(settings),
      });
      setSettings(res.settings);
      setNotice('Platform settings saved and logged to audit_events.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Settings className="h-5 w-5 text-orange" aria-hidden="true" />
          <h1 className="font-heading text-2xl font-extrabold text-navy">Platform Settings</h1>
          <Badge tone={mode === 'supabase' ? 'success' : 'navy'}>
            {mode === 'supabase' ? 'PostgreSQL platform_settings' : 'Local Studio Preview'}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          Configure platform defaults, learner registration, practice behavior, and editorial policy
          notices.
        </p>
      </div>

      {error && (
        <Callout variant="error" title="Settings Error">
          <p>{error}</p>
        </Callout>
      )}
      {notice && (
        <Callout variant="success" title="Saved">
          <p>{notice}</p>
        </Callout>
      )}

      {settings && (
        <Card>
          <form onSubmit={handleSave} className="space-y-4">
            <label className="flex items-start gap-3 rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={settings.public_signup_enabled}
                onChange={(e) =>
                  setSettings({ ...settings, public_signup_enabled: e.target.checked })
                }
                className="mt-1 h-4 w-4 accent-orange"
              />
              <div>
                <p className="font-semibold">Allow Public Sign-Up</p>
                <p className="text-xs text-ink-muted">
                  Permits new learner accounts to register and receive the default <code>user</code>{' '}
                  role.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={settings.practice_immediate_feedback_enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    practice_immediate_feedback_enabled: e.target.checked,
                  })
                }
                className="mt-1 h-4 w-4 accent-orange"
              />
              <div>
                <p className="font-semibold">Practice Arena Explanations Enabled</p>
                <p className="text-xs text-ink-muted">
                  Show post-submission conceptual explanations and option breakdowns to learners.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={settings.require_lab_cleanup_verification}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    require_lab_cleanup_verification: e.target.checked,
                  })
                }
                className="mt-1 h-4 w-4 accent-orange"
              />
              <div>
                <p className="font-semibold">Enforce Guided Lab Cleanup Verification</p>
                <p className="text-xs text-ink-muted">
                  Require learners to check off critical AWS resource cleanup items before marking
                  guided labs complete.
                </p>
              </div>
            </label>

            <Input
              label="Default Practice Session Question Count"
              type="number"
              min={3}
              max={50}
              value={settings.default_practice_question_count}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  default_practice_question_count: Number(e.target.value),
                })
              }
            />

            <Textarea
              label="Editorial Compliance Policy Notice"
              required
              value={settings.editorial_policy_notice}
              onChange={(e) =>
                setSettings({ ...settings, editorial_policy_notice: e.target.value })
              }
            />

            <div className="flex justify-end">
              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" aria-hidden="true" />
                Save Settings
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
