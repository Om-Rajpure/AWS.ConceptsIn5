'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  HardDrive,
  Network,
  Shield,
} from 'lucide-react';
import { buttonClasses } from '@/components/ui/Button';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { cn } from '@/lib/utils';

export type ServiceCategory =
  | 'All'
  | 'Compute'
  | 'Storage'
  | 'Networking'
  | 'Database'
  | 'Security'
  | 'Monitoring';

interface AwsServiceItem {
  name: string;
  category: Exclude<ServiceCategory, 'All'>;
  description: string;
  href: string;
}

const categoryIconMap: Record<
  Exclude<ServiceCategory, 'All'>,
  React.ComponentType<{ className?: string }>
> = {
  Compute: Cpu,
  Storage: HardDrive,
  Networking: Network,
  Database: Database,
  Security: Shield,
  Monitoring: Activity,
};

const AWS_SERVICES: AwsServiceItem[] = [
  // COMPUTE
  {
    name: 'Amazon EC2',
    category: 'Compute',
    description: 'Resizable virtual servers in the cloud with full OS and capacity control.',
    href: '/concepts/amazon-ec2',
  },
  {
    name: 'AWS Lambda',
    category: 'Compute',
    description: 'Event-driven serverless compute that runs code without managing servers.',
    href: '/concepts/cloud-fundamentals-and-service-models',
  },
  {
    name: 'AWS Elastic Beanstalk',
    category: 'Compute',
    description: 'Platform-as-a-Service orchestration for deploying and scaling web apps.',
    href: '/concepts/cloud-fundamentals-and-service-models',
  },
  {
    name: 'Amazon ECS',
    category: 'Compute',
    description: 'Fully managed container orchestration service for running Docker workloads.',
    href: '/concepts?q=compute',
  },
  // STORAGE
  {
    name: 'Amazon S3',
    category: 'Storage',
    description: 'Highly durable object storage for static assets, backups, and data lakes.',
    href: '/concepts?q=S3',
  },
  {
    name: 'Amazon EBS',
    category: 'Storage',
    description: 'High-performance, Availability Zone-scoped block storage for EC2 instances.',
    href: '/concepts/amazon-ebs',
  },
  {
    name: 'Amazon EFS',
    category: 'Storage',
    description: 'Elastic serverless NFS file system shared across multiple EC2 instances.',
    href: '/concepts/amazon-ebs',
  },
  {
    name: 'Amazon S3 Glacier',
    category: 'Storage',
    description: 'Low-cost archival object storage classes for long-term compliance backups.',
    href: '/concepts/aws-pricing-and-billing-basics',
  },
  // NETWORKING
  {
    name: 'Amazon VPC',
    category: 'Networking',
    description: 'Logically isolated virtual network with subnets, route tables, and gateways.',
    href: '/concepts/aws-global-infrastructure',
  },
  {
    name: 'Amazon Route 53',
    category: 'Networking',
    description: 'Scalable cloud DNS web service and domain routing with health checks.',
    href: '/concepts/aws-global-infrastructure',
  },
  {
    name: 'Amazon CloudFront',
    category: 'Networking',
    description: 'Global content delivery network caching content at AWS Edge Locations.',
    href: '/concepts/aws-global-infrastructure',
  },
  {
    name: 'Elastic Load Balancing',
    category: 'Networking',
    description: 'Automatically distributes incoming traffic across healthy multi-AZ targets.',
    href: '/concepts/elb-and-auto-scaling',
  },
  // DATABASE
  {
    name: 'Amazon RDS',
    category: 'Database',
    description: 'Managed relational databases supporting PostgreSQL, MySQL, and Multi-AZ failover.',
    href: '/concepts/aws-global-infrastructure',
  },
  {
    name: 'Amazon DynamoDB',
    category: 'Database',
    description: 'Serverless key-value and document NoSQL database with single-digit ms latency.',
    href: '/concepts?q=database',
  },
  {
    name: 'Amazon Aurora',
    category: 'Database',
    description: 'Cloud-native MySQL- and PostgreSQL-compatible database built for high resilience.',
    href: '/concepts?q=Multi-AZ',
  },
  // SECURITY
  {
    name: 'AWS IAM',
    category: 'Security',
    description: 'Centralized authentication, roles, policies, and least-privilege access control.',
    href: '/concepts/aws-iam-access-management',
  },
  {
    name: 'AWS KMS',
    category: 'Security',
    description: 'Managed service for creating and controlling cryptographic encryption keys.',
    href: '/concepts/aws-iam-access-management',
  },
  {
    name: 'AWS Shield',
    category: 'Security',
    description: 'Managed Distributed Denial of Service (DDoS) protection for AWS workloads.',
    href: '/concepts/aws-account-setup-and-free-tier',
  },
  {
    name: 'AWS WAF',
    category: 'Security',
    description: 'Web application firewall filtering common HTTP exploits and malicious bots.',
    href: '/concepts/elb-and-auto-scaling',
  },
  // MONITORING
  {
    name: 'Amazon CloudWatch',
    category: 'Monitoring',
    description: 'Metrics, logs, alarms, and automated billing or capacity triggers.',
    href: '/labs/aws-account-setup-and-navigation',
  },
  {
    name: 'AWS CloudTrail',
    category: 'Monitoring',
    description: 'Records AWS account API activity and governance audit logs across services.',
    href: '/concepts/aws-iam-access-management',
  },
  {
    name: 'AWS Config',
    category: 'Monitoring',
    description: 'Continuously tracks resource configuration history and compliance rules.',
    href: '/concepts/aws-account-setup-and-free-tier',
  },
];

const CATEGORIES: ServiceCategory[] = [
  'All',
  'Compute',
  'Storage',
  'Networking',
  'Database',
  'Security',
  'Monitoring',
];

export function ServicesExplorerSection() {
  const [activeCategory, setActiveCategory] = React.useState<ServiceCategory>('All');

  const visibleServices = React.useMemo(() => {
    if (activeCategory === 'All') return AWS_SERVICES;
    return AWS_SERVICES.filter((svc) => svc.category === activeCategory);
  }, [activeCategory]);

  return (
    <section
      id="aws-services"
      aria-labelledby="aws-services-heading"
      className="border-y border-border-subtle bg-surface"
    >
      <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeader
            eyebrow="AWS Ecosystem"
            titleId="aws-services-heading"
            title="Explore the AWS ecosystem."
            description="Navigate essential AWS services grouped by architectural role—with plain-language explanations and direct concept links."
          />
          <Link
            href="/concepts"
            className={buttonClasses({ variant: 'outline', size: 'md' })}
          >
            View All Services
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter AWS services by category"
          className="mt-8 flex flex-wrap gap-2"
        >
          {CATEGORIES.map((category) => {
            const active = activeCategory === category;
            const count =
              category === 'All'
                ? AWS_SERVICES.length
                : AWS_SERVICES.filter((s) => s.category === category).length;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(category)}
                className={cn(
                  'inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 text-xs font-heading font-semibold transition-all duration-150 cursor-pointer sm:text-sm',
                  active
                    ? 'border-orange bg-orange text-white shadow-[0_6px_16px_rgba(198,93,37,0.22)]'
                    : 'border-border-subtle bg-surface-tinted text-ink-muted hover:border-orange/45 hover:bg-surface hover:text-navy',
                )}
              >
                <span>{category}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 font-mono text-[10px]',
                    active ? 'bg-white/20 text-white' : 'bg-surface text-ink-muted',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Service Cards */}
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibleServices.map((svc) => {
            const Icon = categoryIconMap[svc.category];
            return (
              <Link
                key={svc.name}
                href={svc.href}
                className="group flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface-tinted p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-orange/45 hover:bg-surface hover:shadow-[0_14px_30px_rgba(32,32,32,0.06)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-icon-warm text-orange transition-colors duration-200 group-hover:bg-orange group-hover:text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted border border-border-subtle">
                      {svc.category}
                    </span>
                  </div>
                  <h3 className="mt-4 font-heading text-base font-bold text-navy group-hover:text-orange transition-colors">
                    {svc.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {svc.description}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 font-heading text-xs font-bold text-navy group-hover:text-orange">
                  Explore
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
