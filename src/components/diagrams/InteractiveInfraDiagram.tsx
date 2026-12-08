'use client';

import * as React from 'react';
import { Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';

type NodeId = 'user' | 'edge' | 'region' | 'az1' | 'az2';

interface NodeInfo {
  id: NodeId;
  title: string;
  summary: string;
}

const nodeDetails: Record<NodeId, NodeInfo> = {
  user: {
    id: 'user',
    title: 'End User / Browser',
    summary:
      'Requests originate from learners or customers across the internet and route toward the nearest Edge Location or regional endpoint.',
  },
  edge: {
    id: 'edge',
    title: 'AWS Edge Location',
    summary:
      'Caches static assets and routes DNS queries close to end users to reduce round-trip latency before requests ever reach the Region.',
  },
  region: {
    id: 'region',
    title: 'AWS Region (e.g., ap-south-1)',
    summary:
      'A distinct geographic area where you deploy your workloads, chosen for latency, compliance/data residency, and service availability.',
  },
  az1: {
    id: 'az1',
    title: 'Availability Zone A',
    summary:
      'One or more discrete data centers with independent power, cooling, and physical security—isolated from failures in Availability Zone B.',
  },
  az2: {
    id: 'az2',
    title: 'Availability Zone B',
    summary:
      'Connected to Availability Zone A via high-bandwidth, low-latency fiber so workloads can stay resilient across multiple AZs.',
  },
};

interface InteractiveInfraDiagramProps {
  title?: string;
  caption?: string;
  compact?: boolean;
}

export function InteractiveInfraDiagram({
  title = 'Conceptual Region, Availability Zone & Edge Location Flow',
  caption,
  compact = false,
}: InteractiveInfraDiagramProps) {
  const [selected, setSelected] = React.useState<NodeId>('region');
  const [expanded, setExpanded] = React.useState(false);
  const [zoom, setZoom] = React.useState(1);

  const activeInfo = nodeDetails[selected];

  const renderSvg = (inModal = false) => (
    <div
      className={cn(
        'overflow-auto rounded-xl border border-border-subtle bg-canvas p-3 sm:p-5',
        inModal ? 'min-h-[340px]' : '',
      )}
    >
      <div
        style={{
          transform: inModal ? `scale(${zoom})` : undefined,
          transformOrigin: 'top center',
        }}
        className="transition-transform duration-200"
      >
        <svg
          viewBox="0 0 720 300"
          role="img"
          aria-label="Diagram showing user traffic flowing through an Edge Location into an AWS Region containing Availability Zone A and Availability Zone B"
          className="mx-auto h-auto w-full max-w-[700px]"
        >
          {/* Region outer frame */}
          <g
            onClick={() => setSelected('region')}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="Inspect AWS Region"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelected('region');
              }
            }}
          >
            <rect
              x="365"
              y="26"
              width="330"
              height="248"
              rx="16"
              fill={selected === 'region' ? '#FFFFFF' : '#F7F8FA'}
              stroke={selected === 'region' ? '#C65D25' : '#173B63'}
              strokeWidth={selected === 'region' ? '2.5' : '2'}
              strokeDasharray="6 4"
            />
            <text
              x="385"
              y="52"
              fill="#101C2C"
              fontSize="14"
              fontWeight="700"
              fontFamily="sans-serif"
            >
              AWS Region (Geographic Area)
            </text>
          </g>

          {/* Connecting lines */}
          <line
            x1="145"
            y1="150"
            x2="205"
            y2="150"
            stroke="#173B63"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <line
            x1="335"
            y1="150"
            x2="395"
            y2="115"
            stroke="#173B63"
            strokeWidth="2"
          />
          <line
            x1="335"
            y1="150"
            x2="395"
            y2="205"
            stroke="#173B63"
            strokeWidth="2"
          />
          <line
            x1="530"
            y1="150"
            x2="530"
            y2="170"
            stroke="#C65D25"
            strokeWidth="2"
            strokeDasharray="3 3"
          />

          {/* End user node */}
          <g
            onClick={() => setSelected('user')}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="Inspect End User"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelected('user');
              }
            }}
          >
            <rect
              x="20"
              y="112"
              width="125"
              height="76"
              rx="12"
              fill="#FFFFFF"
              stroke={selected === 'user' ? '#C65D25' : '#E4E8ED'}
              strokeWidth={selected === 'user' ? '2.5' : '1.5'}
            />
            <text x="82" y="146" textAnchor="middle" fill="#101C2C" fontSize="13" fontWeight="700">
              End User
            </text>
            <text x="82" y="166" textAnchor="middle" fill="#66717D" fontSize="11">
              Browser / App
            </text>
          </g>

          {/* Edge Location node */}
          <g
            onClick={() => setSelected('edge')}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="Inspect Edge Location"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelected('edge');
              }
            }}
          >
            <rect
              x="205"
              y="108"
              width="130"
              height="84"
              rx="12"
              fill="#FFFFFF"
              stroke={selected === 'edge' ? '#C65D25' : '#173B63'}
              strokeWidth={selected === 'edge' ? '2.5' : '1.5'}
            />
            <text x="270" y="142" textAnchor="middle" fill="#173B63" fontSize="13" fontWeight="700">
              Edge Location
            </text>
            <text x="270" y="162" textAnchor="middle" fill="#66717D" fontSize="11">
              Nearby Cache / DNS
            </text>
          </g>

          {/* AZ 1 */}
          <g
            onClick={() => setSelected('az1')}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="Inspect Availability Zone A"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelected('az1');
              }
            }}
          >
            <rect
              x="395"
              y="72"
              width="270"
              height="78"
              rx="12"
              fill="#FFFFFF"
              stroke={selected === 'az1' ? '#C65D25' : '#173B63'}
              strokeWidth={selected === 'az1' ? '2.5' : '1.5'}
            />
            <text x="415" y="104" fill="#101C2C" fontSize="13" fontWeight="700">
              Availability Zone A
            </text>
            <text x="415" y="124" fill="#66717D" fontSize="11">
              Independent power, cooling &amp; security
            </text>
          </g>

          {/* AZ 2 */}
          <g
            onClick={() => setSelected('az2')}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="Inspect Availability Zone B"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelected('az2');
              }
            }}
          >
            <rect
              x="395"
              y="170"
              width="270"
              height="78"
              rx="12"
              fill="#FFFFFF"
              stroke={selected === 'az2' ? '#C65D25' : '#173B63'}
              strokeWidth={selected === 'az2' ? '2.5' : '1.5'}
            />
            <text x="415" y="202" fill="#101C2C" fontSize="13" fontWeight="700">
              Availability Zone B
            </text>
            <text x="415" y="222" fill="#66717D" fontSize="11">
              Low-latency private fiber link to AZ A
            </text>
          </g>
        </svg>
      </div>
    </div>
  );

  return (
    <figure className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <figcaption className="font-heading text-sm font-bold text-navy">{title}</figcaption>
        {!compact && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpanded(true)}
            aria-label="Open expanded diagram viewer"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            Expand
          </Button>
        )}
      </div>

      {renderSvg(false)}

      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Select diagram component">
        {(Object.keys(nodeDetails) as NodeId[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setSelected(key)}
            aria-pressed={selected === key}
            className={cn(
              'min-h-[34px] rounded-full border px-3 py-1 text-xs font-heading font-semibold transition-colors cursor-pointer',
              selected === key
                ? 'border-orange bg-orange/10 text-orange'
                : 'border-border-subtle bg-canvas text-ink-muted hover:text-navy',
            )}
          >
            {nodeDetails[key].title}
          </button>
        ))}
      </div>

      <div className="mt-3 rounded-lg border border-border-subtle bg-canvas p-3 text-sm">
        <p className="font-heading text-xs font-bold uppercase tracking-wide text-cloud-blue">
          Selected node: {activeInfo.title}
        </p>
        <p className="mt-1 text-ink">{activeInfo.summary}</p>
      </div>

      {caption && <p className="mt-2.5 text-xs text-ink-muted">{caption}</p>}

      <Modal open={expanded} onClose={() => setExpanded(false)} title={title}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-muted">
            Click any node or use the selector buttons to inspect each component.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setZoom(1)}
              aria-label="Reset zoom"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>
        </div>
        {renderSvg(true)}
        <div className="mt-4 rounded-xl border border-border-subtle bg-canvas p-4 text-sm">
          <p className="font-heading font-bold text-navy">{activeInfo.title}</p>
          <p className="mt-1 text-ink">{activeInfo.summary}</p>
        </div>
      </Modal>
    </figure>
  );
}
