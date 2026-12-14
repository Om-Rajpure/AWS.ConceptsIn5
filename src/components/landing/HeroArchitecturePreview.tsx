'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Cpu,
  Globe2,
  Layers,
  Network,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

type HeroNodeId = 'region' | 'az-a' | 'az-b' | 'services';

interface HeroNodeInfo {
  id: HeroNodeId;
  label: string;
  tag: string;
  title: string;
  summary: string;
  services: string[];
  href: string;
  linkLabel: string;
}

const heroNodes: Record<HeroNodeId, HeroNodeInfo> = {
  region: {
    id: 'region',
    label: 'AWS Region',
    tag: 'ap-south-1 • Geographic Cluster',
    title: 'AWS Region (e.g., Asia Pacific Mumbai)',
    summary:
      'A physically isolated geographic area containing 3+ independent Availability Zones. You select a Region based on user latency, data residency/compliance, service availability, and regional pricing.',
    services: ['Regional VPC', 'CloudFront Origin', 'Data Residency'],
    href: '/concepts/aws-global-infrastructure',
    linkLabel: 'Study Global Infrastructure',
  },
  'az-a': {
    id: 'az-a',
    label: 'Availability Zone A',
    tag: 'Independent Data Center(s)',
    title: 'Availability Zone A — Compute & Block Storage',
    summary:
      'One or more discrete data centers with independent power, cooling, and physical security. Amazon EC2 instances attach directly to Amazon EBS volumes inside the same Availability Zone.',
    services: ['Amazon EC2', 'Amazon EBS', 'Private Subnet'],
    href: '/concepts/amazon-ec2',
    linkLabel: 'Explore EC2 & EBS',
  },
  'az-b': {
    id: 'az-b',
    label: 'Availability Zone B',
    tag: 'Fault-Isolated Redundancy',
    title: 'Availability Zone B — Load Balancing & Multi-AZ Failover',
    summary:
      'Connected to AZ A via low-latency private fiber. Distributing targets across multiple AZs with Elastic Load Balancing and Auto Scaling prevents a single facility issue from taking down your app.',
    services: ['Elastic Load Balancing', 'Auto Scaling Group', 'Multi-AZ'],
    href: '/concepts/elb-and-auto-scaling',
    linkLabel: 'Explore ELB & Auto Scaling',
  },
  services: {
    id: 'services',
    label: 'Edge & Security Layer',
    tag: 'Global + Regional Controls',
    title: 'IAM Boundaries & Global Edge Delivery',
    summary:
      'Every API call is authenticated and evaluated against least-privilege AWS IAM policies, while Edge Locations cache static content closer to learners worldwide.',
    services: ['AWS IAM', 'Amazon S3', 'Amazon CloudFront'],
    href: '/concepts/aws-iam-access-management',
    linkLabel: 'Explore AWS IAM',
  },
};

export function HeroArchitecturePreview() {
  const [selected, setSelected] = React.useState<HeroNodeId>('region');
  const active = heroNodes[selected];

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-[0_14px_40px_rgba(32,32,32,0.06)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3.5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-icon-warm text-orange">
            <Layers className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-navy">
              Interactive Concept Workspace
            </p>
            <p className="font-mono text-[11px] text-ink-muted">
              AWS Region &rarr; Availability Zones &rarr; Services
            </p>
          </div>
        </div>
        <Badge tone="orange">CLF-C02</Badge>
      </div>

      {/* Interactive AWS Topology Frame */}
      <div className="mt-4 rounded-xl border border-border-subtle bg-canvas p-3.5 sm:p-4">
        {/* Edge & IAM Top Bar */}
        <button
          type="button"
          onClick={() => setSelected('services')}
          aria-pressed={selected === 'services'}
          className={cn(
            'flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-150 cursor-pointer',
            selected === 'services'
              ? 'border-orange bg-surface shadow-[0_6px_18px_rgba(198,93,37,0.12)] ring-1 ring-orange/25'
              : 'border-border-subtle bg-surface hover:border-orange/45',
          )}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
                selected === 'services'
                  ? 'bg-orange text-white'
                  : 'bg-icon-warm text-orange',
              )}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-heading text-xs font-bold text-navy sm:text-sm">
                Global Edge &amp; AWS IAM Security Boundary
              </span>
              <span className="block truncate text-[11px] text-ink-muted">
                CloudFront Edge Caching &bull; IAM Policies &bull; S3 Storage
              </span>
            </span>
          </span>
          <span
            className={cn(
              'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
              selected === 'services'
                ? 'bg-orange text-white'
                : 'bg-canvas text-ink-muted',
            )}
          >
            Inspect
          </span>
        </button>

        {/* Connector */}
        <div className="flex justify-center py-1.5" aria-hidden="true">
          <div className="h-4 w-px border-l-2 border-dashed border-orange/45" />
        </div>

        {/* Region Container */}
        <div
          className={cn(
            'rounded-xl border-2 border-dashed p-3 transition-all duration-150',
            selected === 'region'
              ? 'border-orange bg-surface shadow-[0_6px_20px_rgba(198,93,37,0.1)]'
              : 'border-cloud-blue/35 bg-surface/65',
          )}
        >
          <button
            type="button"
            onClick={() => setSelected('region')}
            aria-pressed={selected === 'region'}
            className="flex w-full items-center justify-between gap-2 pb-2.5 text-left cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Globe2
                className={cn(
                  'h-4 w-4 shrink-0',
                  selected === 'region' ? 'text-orange' : 'text-cloud-blue',
                )}
                aria-hidden="true"
              />
              <span className="font-heading text-xs font-bold text-navy sm:text-sm">
                AWS Region <span className="font-mono font-medium text-ink-muted">(ap-south-1)</span>
              </span>
            </span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                selected === 'region'
                  ? 'bg-orange text-white'
                  : 'bg-canvas text-ink-muted border border-border-subtle',
              )}
            >
              Region
            </span>
          </button>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {/* AZ A */}
            <button
              type="button"
              onClick={() => setSelected('az-a')}
              aria-pressed={selected === 'az-a'}
              className={cn(
                'flex flex-col justify-between rounded-xl border p-3 text-left transition-all duration-150 cursor-pointer',
                selected === 'az-a'
                  ? 'border-orange bg-surface-warm shadow-[0_6px_16px_rgba(198,93,37,0.12)] ring-1 ring-orange/25'
                  : 'border-border-subtle bg-surface hover:border-orange/45',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-navy">
                  Availability Zone A
                </span>
                <Cpu
                  className={cn(
                    'h-4 w-4 shrink-0',
                    selected === 'az-a' ? 'text-orange' : 'text-cloud-blue',
                  )}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <span className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-navy">
                  Amazon EC2
                </span>
                <span className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-navy">
                  Amazon EBS
                </span>
              </div>
            </button>

            {/* AZ B */}
            <button
              type="button"
              onClick={() => setSelected('az-b')}
              aria-pressed={selected === 'az-b'}
              className={cn(
                'flex flex-col justify-between rounded-xl border p-3 text-left transition-all duration-150 cursor-pointer',
                selected === 'az-b'
                  ? 'border-orange bg-surface-warm shadow-[0_6px_16px_rgba(198,93,37,0.12)] ring-1 ring-orange/25'
                  : 'border-border-subtle bg-surface hover:border-orange/45',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-navy">
                  Availability Zone B
                </span>
                <Network
                  className={cn(
                    'h-4 w-4 shrink-0',
                    selected === 'az-b' ? 'text-orange' : 'text-cloud-blue',
                  )}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <span className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-navy">
                  ELB / ALB
                </span>
                <span className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-navy">
                  Auto Scaling
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Contextual Explanation Panel */}
      <div className="mt-4 rounded-xl border border-border-subtle bg-surface-tinted p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-orange">
            {active.tag}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {active.services.map((svc) => (
              <span
                key={svc}
                className="rounded-full bg-surface px-2 py-0.5 font-mono text-[10px] font-semibold text-navy border border-border-subtle"
              >
                {svc}
              </span>
            ))}
          </div>
        </div>
        <h3 className="mt-1.5 font-heading text-base font-bold text-navy">{active.title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">{active.summary}</p>
        <div className="mt-3 flex items-center justify-between border-t border-border-subtle/80 pt-2.5">
          <span className="text-xs text-ink-muted">Click any node above to inspect</span>
          <Link
            href={active.href}
            className="inline-flex items-center gap-1 font-heading text-xs font-bold text-orange hover:text-orange-hover hover:underline"
          >
            {active.linkLabel}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
