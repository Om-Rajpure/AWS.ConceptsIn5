'use client';

import * as React from 'react';
import Link from 'next/link';
import { Check, Copy, ArrowUpRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Callout, type CalloutVariant } from '@/components/ui/Callout';
import { DiagramRenderer } from '@/components/diagrams/DiagramRenderer';
import type { CatalogBlock } from '@/modules/learning/catalog.types';
import type { ContentBlock } from '@/modules/shell-preview/types';

type RenderableBlock = ContentBlock | CatalogBlock;

function ProvenanceTag({
  provenance,
}: {
  provenance?: RenderableBlock['provenance'];
}) {
  if (!provenance) return null;
  const labelMap = {
    reference_content: 'Reference-derived',
    correction: 'Correction / clarification',
    additional_knowledge: 'Additional knowledge',
    unverified: 'Unverified — pending review',
  };
  return (
    <div className="mb-1.5">
      <Badge tone={provenance === 'correction' || provenance === 'unverified' ? 'warning' : 'navy'}>
        {labelMap[provenance]}
      </Badge>
    </div>
  );
}

function CodeBlockPanel({
  code,
  label,
  language,
}: {
  code: string;
  label?: string;
  language?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border-subtle bg-navy text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-xs text-white/80">
        <span className="font-mono">{label ?? language ?? 'snippet'}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code snippet"
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-white/90 hover:bg-white/10 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-soft-orange" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-xs sm:text-sm leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function ContentBlockRenderer({ block }: { block: RenderableBlock }) {
  const p = block.payload;

  switch (block.blockType) {
    case 'heading': {
      const text = typeof p.text === 'string' ? p.text : '';
      return <h3 className="font-heading text-lg font-bold text-navy">{text}</h3>;
    }

    case 'paragraph': {
      const text = typeof p.text === 'string' ? p.text : '';
      return (
        <div>
          <ProvenanceTag provenance={block.provenance} />
          <p className="text-[16px] leading-[1.7] text-ink">{text}</p>
        </div>
      );
    }

    case 'list': {
      const items = Array.isArray(p.items)
        ? p.items.filter((x): x is string => typeof x === 'string')
        : [];
      const ordered = Boolean(p.ordered);
      const ListTag = ordered ? 'ol' : 'ul';
      return (
        <ListTag
          className={
            ordered
              ? 'list-decimal space-y-2 pl-5 text-ink'
              : 'list-disc space-y-2 pl-5 text-ink'
          }
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {item}
            </li>
          ))}
        </ListTag>
      );
    }

    case 'callout': {
      const variant = (typeof p.variant === 'string' ? p.variant : 'info') as CalloutVariant;
      const title = typeof p.title === 'string' ? p.title : undefined;
      const text = typeof p.text === 'string' ? p.text : '';
      return (
        <Callout variant={variant} title={title}>
          <p>{text}</p>
        </Callout>
      );
    }

    case 'analogy': {
      const title = typeof p.title === 'string' ? p.title : 'Real-World Analogy';
      const text = typeof p.text === 'string' ? p.text : '';
      return (
        <Callout variant="analogy" title={title}>
          <p>{text}</p>
        </Callout>
      );
    }

    case 'table': {
      const headers = Array.isArray(p.headers)
        ? p.headers.filter((x): x is string => typeof x === 'string')
        : [];
      const rows = Array.isArray(p.rows)
        ? p.rows.filter((r): r is string[] => Array.isArray(r))
        : [];
      return (
        <div>
          <ProvenanceTag provenance={block.provenance} />
          <div className="overflow-x-auto rounded-xl border border-border-subtle bg-surface">
            <table className="w-full min-w-[480px] border-collapse text-left text-sm">
              <thead className="bg-canvas text-xs font-heading uppercase tracking-wide text-navy">
                <tr>
                  {headers.map((head, idx) => (
                    <th key={idx} className="border-b border-border-subtle px-4 py-3 font-bold">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-canvas/60">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-3 text-ink">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    case 'code': {
      const code = typeof p.code === 'string' ? p.code : '';
      const label = typeof p.label === 'string' ? p.label : undefined;
      const language = typeof p.language === 'string' ? p.language : undefined;
      return <CodeBlockPanel code={code} label={label} language={language} />;
    }

    case 'diagram': {
      const diagramId = typeof p.diagramId === 'string' ? p.diagramId : undefined;
      const title = typeof p.title === 'string' ? p.title : undefined;
      const caption = typeof p.caption === 'string' ? p.caption : undefined;
      return <DiagramRenderer diagramId={diagramId} title={title} caption={caption} />;
    }

    case 'related_links': {
      const links = Array.isArray(p.links) ? p.links : [];
      return (
        <ul className="space-y-2">
          {links.map((raw, idx) => {
            if (!raw || typeof raw !== 'object') return null;
            const item = raw as { label?: unknown; conceptSlug?: unknown; url?: unknown };
            const label = typeof item.label === 'string' ? item.label : 'Related resource';
            const conceptSlug = typeof item.conceptSlug === 'string' ? item.conceptSlug : null;
            const url = typeof item.url === 'string' ? item.url : null;

            if (conceptSlug) {
              return (
                <li key={idx}>
                  <Link
                    href={`/concepts/${conceptSlug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-cloud-blue hover:text-orange"
                  >
                    {label}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </li>
              );
            }
            if (url && (url.startsWith('https://') || url.startsWith('http://'))) {
              return (
                <li key={idx}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-cloud-blue hover:text-orange"
                  >
                    {label}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              );
            }
            return null;
          })}
        </ul>
      );
    }

    default:
      return null;
  }
}
