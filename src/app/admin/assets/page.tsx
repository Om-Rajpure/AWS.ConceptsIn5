'use client';

import * as React from 'react';
import { Image as ImageIcon, ShieldAlert, Trash2, UploadCloud } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { Badge } from '@/components/ui/Badge';
import { Callout } from '@/components/ui/Callout';
import { Modal } from '@/components/ui/Modal';
import { adminFetchJson } from '@/lib/api/admin-client';
import type { StudioAssetRecord } from '@/modules/content-admin/studio.types';

export default function AdminAssetsPage() {
  const [items, setItems] = React.useState<StudioAssetRecord[]>([]);
  const [mode, setMode] = React.useState<'supabase' | 'preview'>('preview');
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const [bucketName, setBucketName] = React.useState<
    'public-learning-assets' | 'private-source-material'
  >('public-learning-assets');
  const [assetType, setAssetType] = React.useState<'diagram' | 'image' | 'document' | 'audio'>(
    'diagram',
  );
  const [originalFilename, setOriginalFilename] = React.useState('');
  const [mimeType, setMimeType] = React.useState('image/png');
  const [fileSizeBytes, setFileSizeBytes] = React.useState(245000);
  const [altText, setAltText] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [attested, setAttested] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<StudioAssetRecord | null>(null);

  const load = React.useCallback(async () => {
    const res = await adminFetchJson<{ mode: 'supabase' | 'preview'; items: StudioAssetRecord[] }>(
      '/api/v1/admin/assets',
    );
    setMode(res.mode);
    setItems(res.items);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetchJson<{ mode: 'supabase' | 'preview'; items: StudioAssetRecord[] }>(
          '/api/v1/admin/assets',
        );
        if (active) {
          setMode(res.mode);
          setItems(res.items);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load assets.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOriginalFilename(file.name);
    if (file.type) setMimeType(file.type);
    setFileSizeBytes(file.size);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await adminFetchJson('/api/v1/admin/assets', {
        method: 'POST',
        body: JSON.stringify({
          bucketName,
          assetType,
          originalFilename,
          mimeType,
          fileSizeBytes: Number(fileSizeBytes),
          altText,
          description: description || undefined,
          noYoutubeScreenshotsAttested: attested,
        }),
      });
      setOriginalFilename('');
      setAltText('');
      setDescription('');
      setAttested(false);
      await load();
      setNotice('Asset registered cleanly with compliance attestation.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Asset upload failed.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setError(null);
    try {
      await adminFetchJson(`/api/v1/admin/assets/${pendingDelete.id}`, { method: 'DELETE' });
      setNotice(`Removed asset "${pendingDelete.originalFilename}".`);
      setPendingDelete(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
      setPendingDelete(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <ImageIcon className="h-5 w-5 text-orange" aria-hidden="true" />
          <h1 className="font-heading text-2xl font-extrabold text-navy">Media & Asset Library</h1>
          <Badge tone={mode === 'supabase' ? 'success' : 'navy'}>
            {mode === 'supabase' ? 'Supabase Storage Buckets' : 'Local Studio Preview'}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          Upload original diagrams, illustrations, documents, and audio assets. Keep private source
          materials isolated from public learner buckets.
        </p>
      </div>

      <Callout variant="warning" title="Original Visual Compliance Policy">
        <p className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Never upload copied, cropped, or traced screenshots from third-party YouTube tutorials.
            Every asset must be original ConceptsIn5 artwork or verified documentation media.
          </span>
        </p>
      </Callout>

      {error && (
        <Callout variant="error" title="Asset Error">
          <p>{error}</p>
        </Callout>
      )}
      {notice && (
        <Callout variant="success" title="Saved">
          <p>{notice}</p>
        </Callout>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <h2 className="mb-4 font-heading text-lg font-bold text-navy">Register New Asset</h2>
          <form onSubmit={handleUpload} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Storage Bucket"
                value={bucketName}
                onChange={(e) =>
                  setBucketName(
                    e.target.value as 'public-learning-assets' | 'private-source-material',
                  )
                }
                options={[
                  { value: 'public-learning-assets', label: 'Public Learning Assets' },
                  { value: 'private-source-material', label: 'Private Source Material' },
                ]}
              />
              <Select
                label="Category"
                value={assetType}
                onChange={(e) =>
                  setAssetType(e.target.value as 'diagram' | 'image' | 'document' | 'audio')
                }
                options={[
                  { value: 'diagram', label: 'Architecture Diagram' },
                  { value: 'image', label: 'Image / Illustration' },
                  { value: 'document', label: 'Document (PDF / DOCX / TXT)' },
                  { value: 'audio', label: 'Audio Narration' },
                ]}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="asset-file-input" className="text-sm font-semibold text-navy">
                Pick Local File (optional metadata auto-fill)
              </label>
              <input
                id="asset-file-input"
                type="file"
                onChange={handleFilePicked}
                className="text-xs text-ink-muted"
              />
            </div>

            <Input
              label="Filename"
              required
              value={originalFilename}
              onChange={(e) => setOriginalFilename(e.target.value)}
              placeholder="e.g., vpc-subnet-architecture.png"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="MIME Type"
                required
                value={mimeType}
                onChange={(e) => setMimeType(e.target.value)}
              />
              <Input
                label="Size (Bytes)"
                type="number"
                required
                min={1}
                value={fileSizeBytes}
                onChange={(e) => setFileSizeBytes(Number(e.target.value))}
              />
            </div>

            <Input
              label="Accessible Alt Text"
              required
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Describe what the diagram or image teaches"
            />

            <Textarea
              label="Editorial Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <label className="flex items-start gap-2 rounded-lg border border-border-subtle bg-canvas p-3 text-xs text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={attested}
                onChange={(e) => setAttested(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-orange"
              />
              <span>
                I confirm this asset is original or properly licensed and contains zero embedded
                YouTube tutorial screenshots.
              </span>
            </label>

            <Button type="submit" loading={saving} className="w-full">
              <UploadCloud className="h-4 w-4" aria-hidden="true" />
              Save Asset Record
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7">
          <h2 className="mb-4 font-heading text-lg font-bold text-navy">
            Registered Assets ({items.length})
          </h2>
          {items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border-subtle bg-canvas p-6 text-sm text-ink-muted">
              No uploaded assets yet. Register an original architecture diagram, document, or audio
              asset using the form.
            </p>
          ) : (
            <div className="space-y-3">
              {items.map((asset) => (
                <div
                  key={asset.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-canvas p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={asset.visibility === 'public' ? 'success' : 'warning'}>
                        {asset.visibility}
                      </Badge>
                      <Badge tone="neutral">{asset.assetType}</Badge>
                      <span className="font-mono text-xs text-ink-muted">
                        {(asset.fileSizeBytes / 1024).toFixed(1)} KB
                      </span>
                    </div>
                    <p className="truncate font-heading font-bold text-navy">
                      {asset.originalFilename}
                    </p>
                    <p className="text-xs text-ink-muted">Alt: {asset.altText}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${asset.originalFilename}`}
                    onClick={() => setPendingDelete(asset)}
                  >
                    <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Delete Media Asset"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink">
            Delete <strong>{pendingDelete?.originalFilename}</strong>? Concepts embedding this
            asset ID will need an updated diagram reference.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void confirmDelete()}>
              Delete Asset
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
