'use client';

import * as React from 'react';
import { ArrowDown, ArrowUp, Eye, FlaskConical, Plus, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { Badge, EditorialStatusBadge, type EditorialStatus } from '@/components/ui/Badge';
import { Callout } from '@/components/ui/Callout';
import { Modal } from '@/components/ui/Modal';
import { adminFetchJson } from '@/lib/api/admin-client';
import type { LabVerificationStatus, StudioLabRecord } from '@/modules/content-admin/studio.types';

interface StepDraft {
  id: string;
  stepNumber: number;
  stepKey: string;
  title: string;
  whatToDo: string;
  whereToDoIt: string;
  whyItMatters: string;
  howToVerify: string;
  expectedOutcome: string;
  cliCommand: string;
  cliOutput: string;
  warningNote: string;
}

function emptyStep(num: number): StepDraft {
  return {
    id: `step-${num}`,
    stepNumber: num,
    stepKey: `step-${num}`,
    title: `Step ${num}`,
    whatToDo: '',
    whereToDoIt: 'AWS Management Console',
    whyItMatters: '',
    howToVerify: '',
    expectedOutcome: '',
    cliCommand: '',
    cliOutput: '',
    warningNote: '',
  };
}

export default function AdminLabsPage() {
  const [labs, setLabs] = React.useState<StudioLabRecord[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Modal state
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [summary, setSummary] = React.useState('');
  const [domainSlug, setDomainSlug] = React.useState('security-and-compliance');
  const [topicSlug, setTopicSlug] = React.useState('iam-identity-and-access');
  const [servicesText, setServicesText] = React.useState('IAM');
  const [resourcesText, setResourcesText] = React.useState('1 IAM User\n1 IAM Policy');
  const [difficulty, setDifficulty] = React.useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [estimatedMinutes, setEstimatedMinutes] = React.useState(20);
  const [hasPotentialCharges, setHasPotentialCharges] = React.useState(false);
  const [costSummary, setCostSummary] = React.useState('Free Tier eligible when cleaned up after completion.');
  const [safetyRulesText, setSafetyRulesText] = React.useState('Never use root credentials for daily lab tasks.');
  const [cleanupText, setCleanupText] = React.useState('Delete temporary lab resources before closing.');
  const [verificationStatus, setVerificationStatus] =
    React.useState<LabVerificationStatus>('draft_pending_lab_test');
  const [manualAwsConfirmed, setManualAwsConfirmed] = React.useState(false);
  const [steps, setSteps] = React.useState<StepDraft[]>([emptyStep(1)]);
  const [saving, setSaving] = React.useState(false);

  const [previewLab, setPreviewLab] = React.useState<StudioLabRecord | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<StudioLabRecord | null>(null);

  const load = React.useCallback(async () => {
    const res = await adminFetchJson<{ items: StudioLabRecord[] }>('/api/v1/admin/labs');
    setLabs(res.items);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetchJson<{ items: StudioLabRecord[] }>('/api/v1/admin/labs');
        if (active) setLabs(res.items);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load labs.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const openNew = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setSummary('');
    setDomainSlug('security-and-compliance');
    setTopicSlug('iam-identity-and-access');
    setServicesText('IAM');
    setResourcesText('1 IAM User');
    setDifficulty('beginner');
    setEstimatedMinutes(20);
    setHasPotentialCharges(false);
    setCostSummary('No charges expected under AWS Free Tier.');
    setSafetyRulesText('Never use root credentials for routine labs.');
    setCleanupText('Delete test resources once verification succeeds.');
    setVerificationStatus('draft_pending_lab_test');
    setManualAwsConfirmed(false);
    setSteps([emptyStep(1)]);
    setEditorOpen(true);
  };

  const openEdit = (lab: StudioLabRecord) => {
    setEditingId(lab.id);
    setTitle(lab.title);
    setSlug(lab.slug);
    setSummary(lab.summary);
    setDomainSlug(lab.domainSlug);
    setTopicSlug(lab.topicSlug);
    setServicesText(lab.awsServices.join(', '));
    setResourcesText(lab.requiredResources.join('\n'));
    setDifficulty(lab.difficulty);
    setEstimatedMinutes(lab.estimatedMinutes);
    setHasPotentialCharges(lab.costWarning.hasPotentialCharges);
    setCostSummary(lab.costWarning.potentialChargesSummary);
    setSafetyRulesText(lab.safetyRules.join('\n'));
    setCleanupText(lab.cleanupChecklist.map((c) => c.label).join('\n'));
    setVerificationStatus(lab.verificationStatus);
    setManualAwsConfirmed(lab.verificationStatus === 'verified_tested');
    setSteps(
      lab.steps.map((s, idx) => ({
        id: s.id,
        stepNumber: idx + 1,
        stepKey: s.stepKey,
        title: s.title,
        whatToDo: s.whatToDo,
        whereToDoIt: s.whereToDoIt,
        whyItMatters: s.whyItMatters,
        howToVerify: s.howToVerify,
        expectedOutcome: s.expectedOutcome,
        cliCommand: s.commands[0]?.command ?? '',
        cliOutput: s.commands[0]?.illustrativeOutput ?? '',
        warningNote: s.warningNote ?? '',
      })),
    );
    setEditorOpen(true);
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    setSteps((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      if (!moved) return prev;
      copy.splice(target, 0, moved);
      return copy.map((s, i) => ({ ...s, stepNumber: i + 1, stepKey: `step-${i + 1}` }));
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const formattedSteps = steps.map((s, idx) => ({
        id: s.id,
        stepNumber: idx + 1,
        stepKey: s.stepKey || `step-${idx + 1}`,
        title: s.title,
        whatToDo: s.whatToDo,
        whereToDoIt: s.whereToDoIt,
        whyItMatters: s.whyItMatters,
        howToVerify: s.howToVerify,
        expectedOutcome: s.expectedOutcome,
        warningNote: s.warningNote.trim() || null,
        commands: s.cliCommand.trim()
          ? [
              {
                id: `${s.stepKey}-cmd-1`,
                label: 'AWS CLI Example',
                explanationBeforeCommand: 'Run this command to inspect or verify the step state.',
                language: 'bash' as const,
                command: s.cliCommand.trim(),
                illustrativeOutput: s.cliOutput.trim(),
                outputDisclaimer:
                  'Illustrative CLI output for conceptual reference; live ARNs and IDs vary.',
              },
            ]
          : [],
      }));

      const cleanupChecklist = cleanupText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((label, idx) => ({
          id: `cleanup-${idx + 1}`,
          label,
          verificationHint: 'Confirm in the AWS Console that zero active resources remain.',
          isCritical: true,
        }));

      const sharedPayload = {
        title,
        summary,
        domainSlug,
        topicSlug,
        awsServices: servicesText.split(',').map((s) => s.trim()).filter(Boolean),
        requiredResources: resourcesText.split('\n').map((s) => s.trim()).filter(Boolean),
        difficulty,
        estimatedMinutes: Number(estimatedMinutes),
        costWarning: {
          hasPotentialCharges,
          potentialChargesSummary: costSummary,
          chargeableResources: hasPotentialCharges ? ['Check AWS Console resource termination'] : [],
          freeTierEligibility: 'Verify AWS Free Tier eligibility in your target Region.',
          regionConsiderations: 'Stay in one Region (e.g. us-east-1) so cleanup checks stay simple.',
          durationAndDrivers: 'Charges scale with active duration if left running.',
          cleanupGuaranteeNote: 'Follow the cleanup checklist before ending your session.',
        },
        safetyRules: safetyRulesText.split('\n').map((s) => s.trim()).filter(Boolean),
        learningObjectives: [`Complete "${title}" safely and clean up all AWS resources.`],
        steps: formattedSteps,
        cleanupChecklist,
      };

      if (editingId) {
        await adminFetchJson(`/api/v1/admin/labs/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            ...sharedPayload,
            verificationStatus,
            manualAwsExecutionConfirmed: manualAwsConfirmed,
          }),
        });
        setNotice(`Saved changes to lab "${title}".`);
      } else {
        await adminFetchJson('/api/v1/admin/labs', {
          method: 'POST',
          body: JSON.stringify({
            slug,
            ...sharedPayload,
            verificationStatus:
              verificationStatus === 'verified_reference_pending_lab_test'
                ? 'verified_reference_pending_lab_test'
                : 'draft_pending_lab_test',
          }),
        });
        setNotice(`Created guided lab draft "${title}".`);
      }
      setEditorOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save guided lab.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (lab: StudioLabRecord) => {
    setError(null);
    const nextStatus = lab.status === 'published' ? 'draft' : 'published';
    try {
      await adminFetchJson(`/api/v1/admin/labs/${lab.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await load();
      setNotice(`Lab "${lab.title}" moved to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setError(null);
    try {
      await adminFetchJson(`/api/v1/admin/labs/${pendingDelete.id}`, { method: 'DELETE' });
      setNotice(`Deleted lab "${pendingDelete.title}".`);
      setPendingDelete(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
      setPendingDelete(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-orange" aria-hidden="true" />
            <h1 className="font-heading text-2xl font-extrabold text-navy">
              Guided Labs Studio
            </h1>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Manage step-by-step AWS labs, CLI examples, cost warnings, safety guardrails, and
            cleanup checklists. Labs never default to tested until explicitly verified in AWS.
          </p>
        </div>

        <Button onClick={openNew}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Guided Lab
        </Button>
      </div>

      {error && (
        <Callout variant="error" title="Guided Lab Error">
          <p>{error}</p>
        </Callout>
      )}
      {notice && (
        <Callout variant="success" title="Updated">
          <p>{notice}</p>
        </Callout>
      )}

      <div className="space-y-3">
        {labs.map((lab) => (
          <Card key={lab.id}>
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <EditorialStatusBadge status={(lab.status as EditorialStatus) ?? 'draft'} />
                  <Badge
                    tone={lab.verificationStatus === 'verified_tested' ? 'success' : 'warning'}
                  >
                    {lab.verificationStatus}
                  </Badge>
                  <Badge tone="neutral">{lab.steps.length} steps</Badge>
                  <Badge tone="neutral">{lab.estimatedMinutes} min</Badge>
                </div>
                <h2 className="font-heading text-lg font-bold text-navy">{lab.title}</h2>
                <p className="text-sm text-ink-muted">{lab.summary}</p>
              </div>

              <div className="flex flex-wrap shrink-0 items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setPreviewLab(lab)}>
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  Preview
                </Button>
                <Button variant="outline" size="sm" onClick={() => openEdit(lab)}>
                  Edit Lab
                </Button>
                <Button
                  variant={lab.status === 'published' ? 'outline' : 'primary'}
                  size="sm"
                  onClick={() => void togglePublish(lab)}
                >
                  {lab.status === 'published' ? 'Unpublish' : 'Publish'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${lab.title}`}
                  onClick={() => setPendingDelete(lab)}
                >
                  <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Create / Edit Lab Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? 'Edit Guided Lab' : 'Create Guided Lab'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Lab Title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              label="Slug"
              required
              disabled={Boolean(editingId)}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g., s3-bucket-encryption-lab"
            />
          </div>

          <Textarea
            label="Summary"
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <Select
              label="Domain"
              value={domainSlug}
              onChange={(e) => setDomainSlug(e.target.value)}
              options={[
                { value: 'cloud-concepts', label: 'Domain 1' },
                { value: 'security-and-compliance', label: 'Domain 2' },
                { value: 'cloud-technology-and-services', label: 'Domain 3' },
                { value: 'billing-pricing-support', label: 'Domain 4' },
              ]}
            />
            <Input
              label="Topic Slug"
              required
              value={topicSlug}
              onChange={(e) => setTopicSlug(e.target.value)}
            />
            <Select
              label="Difficulty"
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as 'beginner' | 'intermediate' | 'advanced')
              }
              options={[
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' },
              ]}
            />
            <Input
              label="Minutes"
              type="number"
              min={5}
              max={300}
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="AWS Services (comma-separated)"
              required
              value={servicesText}
              onChange={(e) => setServicesText(e.target.value)}
            />
            <Textarea
              label="Required Resources (one per line)"
              required
              value={resourcesText}
              onChange={(e) => setResourcesText(e.target.value)}
            />
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas p-4 space-y-3">
            <h3 className="font-heading text-sm font-bold text-navy">
              Verification Status & Cost Safety Guardrails
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Verification Status"
                value={verificationStatus}
                onChange={(e) => setVerificationStatus(e.target.value as LabVerificationStatus)}
                options={[
                  { value: 'draft_pending_lab_test', label: 'Draft — Pending AWS Lab Test' },
                  {
                    value: 'verified_reference_pending_lab_test',
                    label: 'Reference Checked — Pending AWS Test',
                  },
                  ...(editingId
                    ? [{ value: 'verified_tested', label: 'Verified & Live-Tested in AWS' }]
                    : []),
                ]}
              />
              <Input
                label="Cost Warning Summary"
                required
                value={costSummary}
                onChange={(e) => setCostSummary(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={hasPotentialCharges}
                onChange={(e) => setHasPotentialCharges(e.target.checked)}
                className="h-4 w-4 accent-orange"
              />
              This lab creates billable AWS resources outside Zero-Cost / Free Tier if left running.
            </label>
            {editingId && verificationStatus === 'verified_tested' && (
              <label className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-xs font-semibold text-navy cursor-pointer">
                <input
                  type="checkbox"
                  checked={manualAwsConfirmed}
                  onChange={(e) => setManualAwsConfirmed(e.target.checked)}
                  className="h-4 w-4 accent-orange"
                />
                I confirm every step and cleanup verification above was manually tested in a live AWS account.
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Textarea
              label="Safety Rules (one per line)"
              required
              value={safetyRulesText}
              onChange={(e) => setSafetyRulesText(e.target.value)}
            />
            <Textarea
              label="Cleanup Checklist (one per line)"
              required
              value={cleanupText}
              onChange={(e) => setCleanupText(e.target.value)}
            />
          </div>

          {/* Ordered Step Editor */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-navy">
                Lab Steps ({steps.length})
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSteps((prev) => [...prev, emptyStep(prev.length + 1)])}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Step
              </Button>
            </div>

            {steps.map((step, idx) => (
              <div
                key={step.id}
                className="rounded-xl border border-border-subtle bg-canvas p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading text-sm font-bold text-navy">
                    Step {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={idx === 0}
                      aria-label={`Move step ${idx + 1} up`}
                      onClick={() => moveStep(idx, -1)}
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={idx === steps.length - 1}
                      aria-label={`Move step ${idx + 1} down`}
                      onClick={() => moveStep(idx, 1)}
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Step Title"
                    required
                    value={step.title}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s)),
                      )
                    }
                  />
                  <Input
                    label="Where To Do It"
                    required
                    value={step.whereToDoIt}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, whereToDoIt: e.target.value } : s)),
                      )
                    }
                  />
                </div>
                <Textarea
                  label="What To Do"
                  required
                  value={step.whatToDo}
                  onChange={(e) =>
                    setSteps((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, whatToDo: e.target.value } : s)),
                    )
                  }
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Input
                    label="Why It Matters"
                    required
                    value={step.whyItMatters}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, whyItMatters: e.target.value } : s)),
                      )
                    }
                  />
                  <Input
                    label="How To Verify"
                    required
                    value={step.howToVerify}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, howToVerify: e.target.value } : s)),
                      )
                    }
                  />
                  <Input
                    label="Expected Outcome"
                    required
                    value={step.expectedOutcome}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s, i) =>
                          i === idx ? { ...s, expectedOutcome: e.target.value } : s,
                        ),
                      )
                    }
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Optional CLI Command"
                    value={step.cliCommand}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, cliCommand: e.target.value } : s)),
                      )
                    }
                    placeholder="aws iam list-users"
                  />
                  <Input
                    label="Illustrative CLI Output"
                    value={step.cliOutput}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, cliOutput: e.target.value } : s)),
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Guided Lab
            </Button>
          </div>
        </form>
      </Modal>

      {/* Lab Preview Modal */}
      <Modal
        open={Boolean(previewLab)}
        onClose={() => setPreviewLab(null)}
        title={`Lab Preview • ${previewLab?.title ?? ''}`}
      >
        {previewLab && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge tone="warning">{previewLab.verificationStatus}</Badge>
              <Badge tone="navy">{previewLab.estimatedMinutes} min</Badge>
            </div>
            <p className="text-sm text-ink">{previewLab.summary}</p>
            <Callout variant="warning" title="Cost & Safety Notice">
              <p>{previewLab.costWarning.potentialChargesSummary}</p>
            </Callout>
            <div className="space-y-2">
              {previewLab.steps.map((s) => (
                <div key={s.id} className="rounded-xl border border-border-subtle bg-canvas p-3">
                  <p className="font-heading font-bold text-navy">
                    Step {s.stepNumber}: {s.title}
                  </p>
                  <p className="mt-1 text-sm text-ink">{s.whatToDo}</p>
                  <p className="mt-1 text-xs text-ink-muted">Verify: {s.howToVerify}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Delete Guided Lab"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink">
            Permanently delete guided lab <strong>{pendingDelete?.title}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void confirmDelete()}>
              Confirm Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
