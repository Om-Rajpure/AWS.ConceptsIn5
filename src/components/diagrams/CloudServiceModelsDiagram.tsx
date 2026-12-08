'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

type ModelId = 'on-prem' | 'iaas' | 'paas' | 'saas';

const layers = [
  'Data, Access & Configuration',
  'Applications',
  'Runtime & Middleware',
  'Operating System',
  'Virtualization & Hypervisor',
  'Physical Servers, Storage & Networking',
];

const modelData: Record<
  ModelId,
  {
    label: string;
    analogy: string;
    awsExample: string;
    customerUpToIndex: number; // inclusive index managed primarily by customer
    note: string;
  }
> = {
  'on-prem': {
    label: 'On-Premises',
    analogy: 'Own kitchen: grow ingredients, buy appliances, cook, and serve.',
    awsExample: 'Your own data center / server room',
    customerUpToIndex: 5,
    note: 'You own and manage every layer from physical hardware up to applications and data.',
  },
  iaas: {
    label: 'IaaS',
    analogy: 'Ingredients & stove provided — you cook the meal.',
    awsExample: 'Amazon EC2',
    customerUpToIndex: 3,
    note: 'Provider manages physical hardware and virtualization; you manage the guest OS, runtime, applications, and data.',
  },
  paas: {
    label: 'PaaS',
    analogy: 'Order prepared food — focus on enjoying/serving it.',
    awsExample: 'AWS Elastic Beanstalk',
    customerUpToIndex: 1,
    note: 'Provider manages OS and runtime; you focus on application code, configuration, and data.',
  },
  saas: {
    label: 'SaaS',
    analogy: 'Dine at a restaurant — use the ready-made service.',
    awsExample: 'Gmail, Microsoft 365, Salesforce',
    customerUpToIndex: 0,
    note: 'Provider delivers the application, while you still manage users, access permissions, and data settings.',
  },
};

export function CloudServiceModelsDiagram({
  title = 'Shared Responsibility Across On-Premises, IaaS, PaaS & SaaS',
  caption,
}: {
  title?: string;
  caption?: string;
}) {
  const [selected, setSelected] = React.useState<ModelId>('iaas');
  const active = modelData[selected];

  return (
    <figure className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
      <figcaption className="mb-3 font-heading text-sm font-bold text-navy">{title}</figcaption>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Select cloud service model">
        {(Object.keys(modelData) as ModelId[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setSelected(id)}
            aria-pressed={selected === id}
            className={cn(
              'min-h-[38px] rounded-lg border px-3.5 text-xs font-heading font-bold transition-colors cursor-pointer',
              selected === id
                ? 'border-orange bg-orange text-white'
                : 'border-border-subtle bg-canvas text-navy hover:border-cloud-blue/35',
            )}
          >
            {modelData[id].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="space-y-1.5 md:col-span-7">
          {layers.map((layer, idx) => {
            const customerManaged = idx <= active.customerUpToIndex;
            return (
              <div
                key={layer}
                className={cn(
                  'flex items-center justify-between rounded-lg border px-3.5 py-2 text-xs font-semibold',
                  customerManaged
                    ? 'border-orange/35 bg-orange/10 text-navy'
                    : 'border-cloud-blue/25 bg-cloud-blue/8 text-cloud-blue',
                )}
              >
                <span>{layer}</span>
                <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-bold">
                  {customerManaged ? 'Customer' : 'Provider'}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-border-subtle bg-canvas p-4 md:col-span-5">
          <div className="space-y-2.5 text-xs sm:text-sm">
            <p className="font-heading text-base font-bold text-navy">{active.label}</p>
            <p className="text-ink">{active.note}</p>
            <p className="text-ink-muted">
              <span className="font-semibold text-navy">Example:</span> {active.awsExample}
            </p>
            <p className="rounded-lg border border-soft-orange/60 bg-soft-orange/15 p-2.5 text-xs text-navy">
              <span className="font-bold">Analogy:</span> {active.analogy}
            </p>
          </div>
        </div>
      </div>

      {caption && <p className="mt-3 text-xs text-ink-muted">{caption}</p>}
    </figure>
  );
}
