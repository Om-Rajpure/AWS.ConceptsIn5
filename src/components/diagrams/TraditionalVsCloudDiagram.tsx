'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export function TraditionalVsCloudDiagram({
  title = 'Traditional Fixed Capacity vs Elastic Cloud Capacity',
  caption,
}: {
  title?: string;
  caption?: string;
}) {
  const [demand, setDemand] = React.useState<number>(65);
  const fixedCapacity = 60;

  const statusText =
    demand > fixedCapacity
      ? `Under-provisioning risk: Demand (${demand}%) exceeds fixed capacity (${fixedCapacity}%). Users experience slowdowns or errors, while Elastic Cloud scales out to match demand.`
      : demand < fixedCapacity - 15
        ? `Over-provisioning waste: Fixed capacity (${fixedCapacity}%) sits idle when demand is only ${demand}%. Elastic Cloud scales in so you pay closer to actual usage.`
        : `Balanced demand (${demand}%): Near the fixed server line, but real workloads (like a festive sale) rarely stay flat.`;

  return (
    <figure className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
      <figcaption className="mb-3 font-heading text-sm font-bold text-navy">{title}</figcaption>

      <div className="mb-4 flex flex-col gap-2 rounded-xl border border-border-subtle bg-canvas p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <label htmlFor="demand-slider" className="text-xs font-heading font-bold text-navy">
          Simulated Website Traffic Demand: <span className="font-mono text-orange">{demand}%</span>
        </label>
        <input
          id="demand-slider"
          type="range"
          min={15}
          max={95}
          step={5}
          value={demand}
          onChange={(e) => setDemand(Number(e.target.value))}
          className="w-full sm:w-56 accent-orange cursor-pointer"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border-subtle bg-canvas p-4">
          <p className="font-heading text-xs font-bold uppercase tracking-wider text-ink-muted">
            Traditional (Fixed Hardware)
          </p>
          <div className="mt-3 space-y-2">
            <div className="h-6 w-full overflow-hidden rounded-md bg-border-subtle relative">
              <div
                className="h-full bg-cloud-blue/30 border-r-2 border-cloud-blue"
                style={{ width: `${fixedCapacity}%` }}
              />
              <div
                className={cn(
                  'absolute inset-y-0 left-0 h-full opacity-75 transition-all',
                  demand > fixedCapacity ? 'bg-error/55' : 'bg-cloud-blue/65',
                )}
                style={{ width: `${demand}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-ink-muted font-mono">
              <span>Demand: {demand}%</span>
              <span>Bought Capacity: {fixedCapacity}%</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-canvas p-4">
          <p className="font-heading text-xs font-bold uppercase tracking-wider text-orange">
            Cloud (On-Demand &amp; Elastic)
          </p>
          <div className="mt-3 space-y-2">
            <div className="h-6 w-full overflow-hidden rounded-md bg-border-subtle relative">
              <div
                className="h-full bg-success/70 transition-all"
                style={{ width: `${Math.min(100, demand + 5)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-ink-muted font-mono">
              <span>Demand: {demand}%</span>
              <span>Provisioned: {Math.min(100, demand + 5)}%</span>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-3 rounded-lg border border-border-subtle bg-canvas p-3 text-xs sm:text-sm text-ink">
        {statusText}
      </p>
      {caption && <p className="mt-2 text-xs text-ink-muted">{caption}</p>}
    </figure>
  );
}
