'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function ElbAsgFlowDiagram({
  title = 'Application Load Balancer + Auto Scaling Group Flow',
  caption,
}: {
  title?: string;
  caption?: string;
}) {
  const [desired, setDesired] = React.useState(2);
  const [instance1Healthy, setInstance1Healthy] = React.useState(true);

  return (
    <figure className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <figcaption className="font-heading text-sm font-bold text-navy">{title}</figcaption>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDesired((d) => (d === 2 ? 3 : 2))}
          >
            {desired === 2 ? 'Simulate Traffic Spike (Scale Out)' : 'Return to Normal Load (Scale In)'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setInstance1Healthy((h) => !h)}
          >
            {instance1Healthy ? 'Fail Instance 1 Health Check' : 'Restore Health Check'}
          </Button>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-border-subtle bg-canvas p-4">
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
          <div className="rounded-lg border border-cloud-blue/30 bg-surface px-4 py-2.5 text-center">
            <p className="font-heading text-xs font-bold text-navy">Application Load Balancer (ALB)</p>
            <p className="text-[11px] text-ink-muted">Single HTTP/HTTPS entry point &bull; Distributes traffic</p>
          </div>
          <span className="font-mono text-xs text-ink-muted">&rarr; Target Group &rarr;</span>
          <div className="rounded-lg border border-orange/30 bg-surface px-4 py-2.5 text-center">
            <p className="font-heading text-xs font-bold text-navy">Auto Scaling Group (Min 1 / Max 3)</p>
            <p className="text-[11px] text-ink-muted">Desired Capacity: {desired} instances across AZs</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border-subtle bg-surface p-3">
            <div className="flex items-center justify-between">
              <span className="font-heading text-xs font-bold text-navy">EC2 #1 (AZ-A)</span>
              <Badge tone={instance1Healthy ? 'success' : 'error'}>
                {instance1Healthy ? 'Healthy' : 'Draining / Replace'}
              </Badge>
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">
              {instance1Healthy
                ? 'Receiving traffic from Target Group'
                : 'ALB stops sending new requests; ASG replaces unhealthy instance.'}
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface p-3">
            <div className="flex items-center justify-between">
              <span className="font-heading text-xs font-bold text-navy">EC2 #2 (AZ-B)</span>
              <Badge tone="success">Healthy</Badge>
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">Receiving traffic across separate AZ</p>
          </div>

          {desired >= 3 && (
            <div className="rounded-lg border border-orange/35 bg-orange/5 p-3">
              <div className="flex items-center justify-between">
                <span className="font-heading text-xs font-bold text-navy">EC2 #3 (AZ-C)</span>
                <Badge tone="orange">Scaled Out</Badge>
              </div>
              <p className="mt-1 text-[11px] text-ink-muted">
                Launched from Launch Template &amp; registered automatically
              </p>
            </div>
          )}
        </div>
      </div>

      {caption && <p className="mt-2.5 text-xs text-ink-muted">{caption}</p>}
    </figure>
  );
}
