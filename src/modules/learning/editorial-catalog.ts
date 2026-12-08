import type {
  CatalogConcept,
  CatalogDomain,
  CatalogPath,
  CatalogTopic,
} from './catalog.types';
import { foundationConcepts } from './catalog-foundations';
import { computeDraftConcepts } from './catalog-compute-drafts';

export const catalogPaths: CatalogPath[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'aws-cloud-practitioner-clf-c02',
    title: 'AWS Certified Cloud Practitioner',
    certificationCode: 'CLF-C02',
    level: 'beginner',
    availability: 'featured',
    description:
      'Beginner-first structured pathway covering Cloud Concepts (24%), Security & Compliance (30%), Cloud Technology & Services (34%), and Billing, Pricing & Support (12%).',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    slug: 'aws-solutions-architect-associate-saa-c03',
    title: 'AWS Solutions Architect Associate',
    certificationCode: 'SAA-C03',
    level: 'intermediate',
    availability: 'upcoming',
    description:
      'Upcoming secondary pathway for multi-tier architecture, networking, and resilience patterns after CLF-C02.',
  },
];

export const catalogDomains: CatalogDomain[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    slug: 'cloud-concepts',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    title: 'Domain 1 — Cloud Concepts',
    examWeight: '24% of CLF-C02',
    description:
      'Traditional vs cloud computing, virtualization, service/deployment models, and AWS global infrastructure.',
    sortOrder: 1,
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    slug: 'security-and-compliance',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    title: 'Domain 2 — Security and Compliance',
    examWeight: '30% of CLF-C02',
    description:
      'AWS account boundaries, Free Tier safety, root hardening, and Identity and Access Management (IAM).',
    sortOrder: 2,
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    slug: 'cloud-technology-and-services',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    title: 'Domain 3 — Cloud Technology and Services',
    examWeight: '34% of CLF-C02',
    description:
      'Core compute, block storage, machine images, load balancing, and Auto Scaling Groups.',
    sortOrder: 3,
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    slug: 'billing-pricing-support',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    title: 'Domain 4 — Billing, Pricing, and Support',
    examWeight: '12% of CLF-C02',
    description:
      'Pay-as-you-go drivers, data transfer direction, pricing models, and cost management tools.',
    sortOrder: 4,
  },
];

export const catalogTopics: CatalogTopic[] = [
  {
    id: '00000000-0000-4000-8000-000000000201',
    slug: 'cloud-computing-foundations',
    domainId: '00000000-0000-4000-8000-000000000101',
    title: 'Cloud Computing Foundations, Virtualization & Models (Lectures 1–4)',
    description:
      'Understand why traditional hardware struggles, how hypervisors power VMs, IaaS/PaaS/SaaS, and Public/Private/Hybrid Cloud.',
    learningObjectives: [
      'Contrast traditional upfront capacity with elastic cloud provisioning',
      'Explain Type 1 vs Type 2 hypervisors and Host vs Guest OS',
      'Classify scenarios by Service Model (IaaS/PaaS/SaaS) and Deployment Model',
    ],
    sortOrder: 1,
    conceptSlugs: [
      'traditional-vs-cloud-and-virtualization',
      'cloud-fundamentals-and-service-models',
    ],
  },
  {
    id: '00000000-0000-4000-8000-000000000202',
    slug: 'aws-global-infrastructure-topic',
    domainId: '00000000-0000-4000-8000-000000000101',
    title: 'AWS Global Infrastructure (Lecture 6)',
    description:
      'Explore AWS Regions, Availability Zones, Edge Locations, Local Zones, Wavelength, Outposts, and Multi-AZ vs Multi-Region.',
    learningObjectives: [
      'Explain why Multi-AZ improves availability within a Region',
      'Distinguish Edge Locations, Local Zones, Wavelength Zones, and Outposts',
    ],
    sortOrder: 2,
    conceptSlugs: ['aws-global-infrastructure'],
  },
  {
    id: '00000000-0000-4000-8000-000000000203',
    slug: 'iam-identity-and-access',
    domainId: '00000000-0000-4000-8000-000000000102',
    title: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    description:
      'AWS account boundaries, July 2025 Free Tier terms, root MFA hardening, IAM users/groups/roles/policies, and CLI/CloudShell.',
    learningObjectives: [
      'Apply day-one account security and verify current Free Tier rules',
      'Distinguish Authentication vs Authorization and IAM Users, Groups, Roles, and Policies',
    ],
    sortOrder: 1,
    conceptSlugs: ['aws-account-setup-and-free-tier', 'aws-iam-access-management'],
  },
  {
    id: '00000000-0000-4000-8000-000000000204',
    slug: 'ec2-ebs-ami-elb-asg',
    domainId: '00000000-0000-4000-8000-000000000103',
    title: 'EC2, EBS, AMI, Load Balancing & Auto Scaling (Lectures 9–12)',
    description:
      'Editorial Draft sequence covering EC2 compute, EBS block storage & snapshots, AMIs & Image Builder, and ELB + Auto Scaling Groups.',
    learningObjectives: [
      'Select appropriate EC2 instance families and purchasing models',
      'Distinguish EBS volumes, snapshots, AMIs, and Launch Templates',
      'Understand how ELB routes traffic while ASG scales EC2 capacity',
    ],
    sortOrder: 1,
    conceptSlugs: [
      'amazon-ec2',
      'amazon-ebs',
      'amazon-machine-images',
      'elb-and-auto-scaling',
    ],
  },
  {
    id: '00000000-0000-4000-8000-000000000205',
    slug: 'aws-pricing-basics',
    domainId: '00000000-0000-4000-8000-000000000104',
    title: 'AWS Pricing Fundamentals & Cost Tools (Lecture 5)',
    description:
      'Compute, storage, data transfer IN vs OUT, On-Demand/Savings Plans/Reserved/Spot, and Pricing Calculator vs Cost Explorer vs Budgets.',
    learningObjectives: [
      'Classify cloud costs by Compute, Storage, and Data Transfer IN vs OUT',
      'Choose between Pricing Calculator, Cost Explorer, and AWS Budgets',
    ],
    sortOrder: 1,
    conceptSlugs: ['aws-pricing-and-billing-basics'],
  },
];

export const allCatalogConcepts: CatalogConcept[] = [
  ...foundationConcepts,
  ...computeDraftConcepts,
];

export function getConceptFromCatalog(slug: string): CatalogConcept | undefined {
  return allCatalogConcepts.find((c) => c.slug === slug);
}
