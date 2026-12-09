'use client';

import * as React from 'react';
import { Globe, Router, Server, Shield } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

type VpcNodeKey = 'igw' | 'route-table' | 'public-subnet' | 'private-subnet';

const NODE_DETAILS: Record<
  VpcNodeKey,
  { title: string; badge: string; explanation: string; routeRule: string }
> = {
  igw: {
    title: 'Internet Gateway (IGW)',
    badge: 'VPC Edge',
    explanation:
      'Horizontally scaled, redundant VPC gateway connecting your virtual network to the public Internet.',
    routeRule: 'Attached at the VPC level (1 IGW per VPC).',
  },
  'route-table': {
    title: 'Public Subnet Route Table',
    badge: 'Traffic Director',
    explanation:
      'Determines where subnet network traffic travels. Local CIDR stays inside the VPC; 0.0.0.0/0 routes internet-bound traffic to the IGW.',
    routeRule: '10.0.0.0/16 -> local | 0.0.0.0/0 -> igw-0abc1234',
  },
  'public-subnet': {
    title: 'Public Subnet (10.0.1.0/24)',
    badge: 'Internet-Facing',
    explanation:
      'Hosts Application Load Balancers or NAT Gateways that require direct inbound/outbound Internet reachability via an IGW route.',
    routeRule: 'Security Group allows HTTPS (443) from 0.0.0.0/0 to ALB.',
  },
  'private-subnet': {
    title: 'Private Subnet (10.0.2.0/24)',
    badge: 'Isolated Backend',
    explanation:
      'Has NO direct route to the Internet Gateway. Databases and backend EC2 servers accept requests strictly from internal VPC tiers.',
    routeRule: '10.0.0.0/16 -> local (outbound patches via NAT Gateway only).',
  },
};

export function VpcNetworkingDiagram({
  title = 'Interactive AWS VPC, Subnets & Route Table Flow',
  caption = 'Select any VPC component below to inspect its routing rule and isolation boundary.',
}: {
  title?: string;
  caption?: string;
}) {
  const [selected, setSelected] = React.useState<VpcNodeKey>('public-subnet');
  const detail = NODE_DETAILS[selected];

  const nodes: { key: VpcNodeKey; label: string; sub: string; icon: typeof Globe }[] = [
    { key: 'igw', label: 'Internet Gateway', sub: 'igw-0abc1234', icon: Globe },
    { key: 'route-table', label: 'Route Table', sub: '0.0.0.0/0 -> IGW', icon: Router },
    { key: 'public-subnet', label: 'Public Subnet', sub: 'ALB / Web Tier', icon: Shield },
    { key: 'private-subnet', label: 'Private Subnet', sub: 'App / RDS Tier', icon: Server },
  ];

  return (
    <Card variant="warm" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Badge tone="orange">Interactive Networking Diagram</Badge>
          <h3 className="mt-1.5 font-heading text-base font-bold text-navy sm:text-lg">{title}</h3>
        </div>
      </div>

      <div className="rounded-2xl border border-dashed border-cloud-blue/35 bg-surface p-4 space-y-4">
        <div className="flex items-center justify-between text-xs font-mono text-cloud-blue">
          <span>Amazon VPC (10.0.0.0/16)</span>
          <span>Multi-AZ Isolation</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {nodes.map((node) => {
            const Icon = node.icon;
            const active = selected === node.key;
            return (
              <button
                key={node.key}
                type="button"
                onClick={() => setSelected(node.key)}
                aria-pressed={active}
                className={cn(
                  'flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                  active
                    ? 'border-orange bg-[#FFF3E8] shadow-xs'
                    : 'border-border-subtle bg-canvas hover:border-orange/50',
                )}
              >
                <span
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-lg',
                    active ? 'bg-orange text-white' : 'bg-surface text-cloud-blue',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="mt-2 font-heading text-sm font-bold text-navy">{node.label}</p>
                <p className="mt-0.5 font-mono text-[11px] text-ink-muted">{node.sub}</p>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-border-subtle bg-canvas p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-heading text-sm font-bold text-navy">{detail.title}</span>
            <Badge tone="navy">{detail.badge}</Badge>
          </div>
          <p className="mt-1 text-sm text-ink">{detail.explanation}</p>
          <p className="mt-2 rounded-lg bg-surface px-2.5 py-1.5 font-mono text-xs text-cloud-blue border border-border-subtle">
            {detail.routeRule}
          </p>
        </div>
      </div>

      <p className="text-xs text-ink-muted">{caption}</p>
    </Card>
  );
}
