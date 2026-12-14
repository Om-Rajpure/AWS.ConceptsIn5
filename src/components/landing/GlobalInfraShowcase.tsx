'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  Globe2,
  Layers,
  Server,
  User,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { cn } from '@/lib/utils';

type InfraNodeId = 'user' | 'edge' | 'region' | 'az-a' | 'az-b';

interface InfraNodeDetail {
  id: InfraNodeId;
  label: string;
  shortTag: string;
  icon: React.ComponentType<{ className?: string }>;
  whatItIs: string;
  whyItExists: string;
  howItWorks: string;
  realWorldExample: string;
  examRelevance: string;
}

const INFRA_NODES: Record<InfraNodeId, InfraNodeDetail> = {
  region: {
    id: 'region',
    label: 'AWS Region',
    shortTag: 'Geographic Cluster',
    icon: Globe2,
    whatItIs:
      'A physical geographic location worldwide (such as ap-south-1 in Mumbai or us-east-1 in N. Virginia) housing a cluster of three or more isolated Availability Zones.',
    whyItExists:
      'Allows you to place workloads close to users, isolate blast radius between geographies, and comply with national data-residency regulations.',
    howItWorks:
      'Most AWS services (EC2, RDS, VPC) are Region-scoped. Resources you create in one Region are not automatically replicated to other Regions unless you configure cross-Region replication.',
    realWorldExample:
      'A fintech startup in Bengaluru deploys customer payment records inside ap-south-1 (Mumbai) to keep financial data within India and maintain low latency.',
    examRelevance:
      'CLF-C02 frequently tests the 4 Region selection factors: Compliance/Governance, Proximity (Latency), Service Availability, and Pricing.',
  },
  'az-a': {
    id: 'az-a',
    label: 'Availability Zone A',
    shortTag: 'Isolated Data Center',
    icon: Server,
    whatItIs:
      'One or more discrete data centers within an AWS Region, equipped with independent power grids, cooling, and physical security.',
    whyItExists:
      'Protects applications from localized facility failures such as power outages, flooding, or fiber cuts without sacrificing fast intra-Region communication.',
    howItWorks:
      'Separated by meaningful geographic distance (typically tens of kilometers) inside the Region while staying close enough for synchronous, low-latency replication.',
    realWorldExample:
      'Your primary Amazon EC2 web server and attached Amazon EBS volume run inside Availability Zone A.',
    examRelevance:
      'Remember: EBS volumes are locked to a single Availability Zone, whereas Multi-AZ deployments provide High Availability inside one Region.',
  },
  'az-b': {
    id: 'az-b',
    label: 'Availability Zone B',
    shortTag: 'Multi-AZ Redundancy',
    icon: Layers,
    whatItIs:
      'A physically separate Availability Zone inside the same AWS Region, linked to AZ A over high-bandwidth, redundant private fiber.',
    whyItExists:
      'Enables automatic failover and load distribution so an application keeps serving traffic even if AZ A experiences maintenance or an outage.',
    howItWorks:
      'An Application Load Balancer routes traffic across healthy EC2 targets in both AZ A and AZ B, while Multi-AZ Amazon RDS maintains a synchronous standby replica.',
    realWorldExample:
      'During an unexpected rack failure in AZ A, an Elastic Load Balancer shifts incoming learner requests to healthy instances in AZ B within seconds.',
    examRelevance:
      'Distinguish Multi-AZ (High Availability within one Region) from Multi-Region (Disaster Recovery and global low latency).',
  },
  edge: {
    id: 'edge',
    label: 'Edge Location',
    shortTag: 'Global CDN & DNS POP',
    icon: Zap,
    whatItIs:
      'A globally distributed AWS Point of Presence (POP) located in major cities—even in countries without a full AWS Region.',
    whyItExists:
      'Delivers static media, APIs, and DNS responses from a server physically close to the user, cutting round-trip latency dramatically.',
    howItWorks:
      'Services like Amazon CloudFront cache files at Edge Locations, and Amazon Route 53 answers DNS queries at the edge before forwarding cache misses to your origin Region.',
    realWorldExample:
      'A learner in Pune downloads video diagrams cached at a nearby Mumbai/Pune Edge Location instead of waiting for a round-trip to an origin bucket in Europe.',
    examRelevance:
      'Edge Locations power CloudFront, Route 53, and AWS Shield/WAF—do not confuse them with full Regions that run EC2 or RDS.',
  },
  user: {
    id: 'user',
    label: 'End User',
    shortTag: 'Browser / Client App',
    icon: User,
    whatItIs:
      'Learners, web browsers, mobile apps, or external API consumers initiating requests over the public internet.',
    whyItExists:
      'Every architecture decision—from Region choice to Edge caching and Multi-AZ redundancy—exists to give end users fast, reliable, secure access.',
    howItWorks:
      'Client requests resolve via Route 53 DNS, pass through CloudFront Edge Locations and AWS WAF/Shield, and reach healthy regional endpoints inside your VPC.',
    realWorldExample:
      'Opening https://aws.os7.in from a phone routes your request through edge caching and TLS termination to serve lessons smoothly.',
    examRelevance:
      'Inbound data transfer from end users into AWS is generally free ($0/GB), whereas outbound data transfer to the internet is typically billed per GB.',
  },
};

const NODE_ORDER: InfraNodeId[] = ['user', 'edge', 'region', 'az-a', 'az-b'];

export function GlobalInfraShowcase() {
  const [selected, setSelected] = React.useState<InfraNodeId>('region');
  const active = INFRA_NODES[selected];

  return (
    <section
      id="interactive-preview"
      aria-labelledby="interactive-preview-heading"
      className="os7-charcoal-grain text-white"
    >
      <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeader
            inverted
            eyebrow="Interactive Learning Preview"
            titleId="interactive-preview-heading"
            title="Don't just read about AWS. Explore how it works."
            description="Click any component in the AWS Global Infrastructure topology below to inspect what it is, why it exists, and how CLF-C02 tests it."
          />
          <Link
            href="/concepts/aws-global-infrastructure"
            className={buttonClasses({
              variant: 'primary',
              size: 'md',
            })}
          >
            Open Full Lesson
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Interactive Topology Canvas */}
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4 sm:p-6 lg:col-span-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-soft-orange">
                  AWS Global Infrastructure
                </span>
                <span className="rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white/85">
                  Interactive Diagram
                </span>
              </div>

              <div className="rounded-xl border border-white/10 bg-surface p-3 sm:p-4 text-ink">
                <svg
                  viewBox="0 0 720 300"
                  role="img"
                  aria-label="Interactive AWS Global Infrastructure flow from End User through Edge Location into AWS Region with Availability Zone A and Availability Zone B"
                  className="mx-auto h-auto w-full"
                >
                  {/* Region outer frame */}
                  <g
                    onClick={() => setSelected('region')}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label="Select AWS Region"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected('region');
                      }
                    }}
                  >
                    <rect
                      x="360"
                      y="24"
                      width="338"
                      height="252"
                      rx="16"
                      fill={selected === 'region' ? '#FFF8F2' : '#FAF8F5'}
                      stroke={selected === 'region' ? '#C65D25' : '#1E4976'}
                      strokeWidth={selected === 'region' ? '2.5' : '1.75'}
                      strokeDasharray="6 4"
                    />
                    <text
                      x="380"
                      y="52"
                      fill="#1E2024"
                      fontSize="13.5"
                      fontWeight="700"
                      fontFamily="sans-serif"
                    >
                      AWS Region (e.g., ap-south-1)
                    </text>
                  </g>

                  {/* Traffic & replication paths */}
                  <line
                    x1="145"
                    y1="150"
                    x2="205"
                    y2="150"
                    stroke={selected === 'user' || selected === 'edge' ? '#C65D25' : '#1E4976'}
                    strokeWidth="2.2"
                    strokeDasharray="5 4"
                  />
                  <line
                    x1="335"
                    y1="150"
                    x2="395"
                    y2="112"
                    stroke={selected === 'edge' || selected === 'az-a' ? '#C65D25' : '#1E4976'}
                    strokeWidth="2.2"
                  />
                  <line
                    x1="335"
                    y1="150"
                    x2="395"
                    y2="208"
                    stroke={selected === 'edge' || selected === 'az-b' ? '#C65D25' : '#1E4976'}
                    strokeWidth="2.2"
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

                  {/* End User */}
                  <g
                    onClick={() => setSelected('user')}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label="Select End User"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected('user');
                      }
                    }}
                  >
                    <rect
                      x="18"
                      y="110"
                      width="127"
                      height="80"
                      rx="12"
                      fill={selected === 'user' ? '#FFF8F2' : '#FFFFFF'}
                      stroke={selected === 'user' ? '#C65D25' : '#E8E3DD'}
                      strokeWidth={selected === 'user' ? '2.5' : '1.5'}
                    />
                    <text x="81" y="145" textAnchor="middle" fill="#1E2024" fontSize="13" fontWeight="700">
                      End User
                    </text>
                    <text x="81" y="165" textAnchor="middle" fill="#716A63" fontSize="11">
                      Browser / Client
                    </text>
                  </g>

                  {/* Edge Location */}
                  <g
                    onClick={() => setSelected('edge')}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label="Select Edge Location"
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
                      fill={selected === 'edge' ? '#FFF8F2' : '#FFFFFF'}
                      stroke={selected === 'edge' ? '#C65D25' : '#1E4976'}
                      strokeWidth={selected === 'edge' ? '2.5' : '1.75'}
                    />
                    <text x="270" y="142" textAnchor="middle" fill="#1E4976" fontSize="13" fontWeight="700">
                      Edge Location
                    </text>
                    <text x="270" y="162" textAnchor="middle" fill="#716A63" fontSize="11">
                      CloudFront / DNS
                    </text>
                  </g>

                  {/* AZ A */}
                  <g
                    onClick={() => setSelected('az-a')}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label="Select Availability Zone A"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected('az-a');
                      }
                    }}
                  >
                    <rect
                      x="395"
                      y="72"
                      width="274"
                      height="78"
                      rx="12"
                      fill={selected === 'az-a' ? '#FFF8F2' : '#FFFFFF'}
                      stroke={selected === 'az-a' ? '#C65D25' : '#1E4976'}
                      strokeWidth={selected === 'az-a' ? '2.5' : '1.5'}
                    />
                    <text x="415" y="104" fill="#1E2024" fontSize="13" fontWeight="700">
                      Availability Zone A
                    </text>
                    <text x="415" y="124" fill="#716A63" fontSize="11">
                      Independent power, cooling &amp; security
                    </text>
                  </g>

                  {/* AZ B */}
                  <g
                    onClick={() => setSelected('az-b')}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label="Select Availability Zone B"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected('az-b');
                      }
                    }}
                  >
                    <rect
                      x="395"
                      y="170"
                      width="274"
                      height="78"
                      rx="12"
                      fill={selected === 'az-b' ? '#FFF8F2' : '#FFFFFF'}
                      stroke={selected === 'az-b' ? '#C65D25' : '#1E4976'}
                      strokeWidth={selected === 'az-b' ? '2.5' : '1.5'}
                    />
                    <text x="415" y="202" fill="#1E2024" fontSize="13" fontWeight="700">
                      Availability Zone B
                    </text>
                    <text x="415" y="222" fill="#716A63" fontSize="11">
                      Low-latency private fiber to AZ A
                    </text>
                  </g>
                </svg>
              </div>
            </div>

            {/* Selector Pills */}
            <div
              className="mt-4 flex flex-wrap gap-2"
              role="group"
              aria-label="Select AWS infrastructure component"
            >
              {NODE_ORDER.map((id) => {
                const node = INFRA_NODES[id];
                const isActive = selected === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelected(id)}
                    aria-pressed={isActive}
                    className={cn(
                      'inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-heading font-semibold transition-all duration-150 cursor-pointer',
                      isActive
                        ? 'border-orange bg-orange text-white shadow-xs'
                        : 'border-white/15 bg-white/8 text-white/80 hover:border-soft-orange/50 hover:text-white',
                    )}
                  >
                    {node.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Structured 5-Part Technical Breakdown */}
          <div className="rounded-2xl border border-white/12 bg-surface p-6 text-ink shadow-[0_20px_50px_rgba(0,0,0,0.28)] lg:col-span-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-icon-warm text-orange">
                    <active.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-orange">
                      {active.shortTag}
                    </p>
                    <h3 className="font-heading text-xl font-extrabold text-navy">
                      {active.label}
                    </h3>
                  </div>
                </div>
                <Badge tone="navy">CLF-C02 Domain 1</Badge>
              </div>

              <dl className="mt-5 space-y-4 text-sm">
                <div>
                  <dt className="font-mono text-[11px] font-bold uppercase tracking-wider text-navy">
                    What it is
                  </dt>
                  <dd className="mt-1 leading-relaxed text-ink-muted">{active.whatItIs}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] font-bold uppercase tracking-wider text-navy">
                    Why it exists
                  </dt>
                  <dd className="mt-1 leading-relaxed text-ink-muted">{active.whyItExists}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] font-bold uppercase tracking-wider text-navy">
                    How it works
                  </dt>
                  <dd className="mt-1 leading-relaxed text-ink-muted">{active.howItWorks}</dd>
                </div>
                <div className="rounded-xl border border-border-subtle bg-canvas p-3.5">
                  <dt className="font-mono text-[11px] font-bold uppercase tracking-wider text-cloud-blue">
                    Real-world example
                  </dt>
                  <dd className="mt-1 leading-relaxed text-ink">{active.realWorldExample}</dd>
                </div>
                <div className="rounded-xl border border-orange/25 bg-surface-warm p-3.5">
                  <dt className="font-mono text-[11px] font-bold uppercase tracking-wider text-orange">
                    CLF-C02 Exam Relevance
                  </dt>
                  <dd className="mt-1 leading-relaxed text-navy font-medium">
                    {active.examRelevance}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-4 text-xs">
              <span className="text-ink-muted">
                Includes flashcards &amp; checkpoint inside the full concept workspace
              </span>
              <Link
                href="/concepts/aws-global-infrastructure"
                className="inline-flex shrink-0 items-center gap-1 font-heading font-bold text-orange hover:underline"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Explore Lesson
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
