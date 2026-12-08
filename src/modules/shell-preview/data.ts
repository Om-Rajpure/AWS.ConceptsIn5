import type {
  ConceptPreviewRecord,
  LearningPathPreview,
  PracticeQuestionPreview,
} from './types';

/**
 * Phase 1 UI Shell structural data.
 * Clearly labeled as UI preview scaffolding pending Phase 2 database persistence
 * and Phase 3 editorial review of the ConceptsIn5 lecture documents.
 */
export const learningPathsPreview: LearningPathPreview[] = [
  {
    id: 'path-clf-c02',
    slug: 'aws-cloud-practitioner-clf-c02',
    title: 'AWS Certified Cloud Practitioner',
    certificationCode: 'CLF-C02',
    level: 'Beginner',
    description:
      'Structured foundation pathway covering cloud fundamentals, global infrastructure, IAM security, core compute/storage/networking services, and AWS pricing models.',
    availability: 'featured',
    domains: [
      {
        id: 'dom-1',
        slug: 'cloud-concepts',
        title: 'Domain 1 — Cloud Concepts',
        description:
          'Foundational cloud computing principles, virtualization, deployment models, and AWS value proposition.',
        topics: [
          {
            id: 'top-cloud-foundations',
            slug: 'cloud-computing-foundations',
            title: 'Cloud Computing Foundations & Virtualization',
            description:
              'Traditional vs cloud computing, hypervisors, service models (IaaS, PaaS, SaaS), and public/private/hybrid cloud.',
            status: 'in_progress',
            conceptCount: 3,
            availability: 'preview',
            concepts: [
              {
                slug: 'aws-global-infrastructure-preview',
                title: 'AWS Global Infrastructure (Shell Preview)',
                category: 'Foundations',
                status: 'in_progress',
                estimatedMinutes: null,
                availability: 'preview',
              },
              {
                slug: 'virtualization-and-hypervisors',
                title: 'Virtualization & Hypervisors',
                category: 'Foundations',
                status: 'not_started',
                estimatedMinutes: null,
                availability: 'pending_editorial',
              },
              {
                slug: 'cloud-service-models',
                title: 'Cloud Service & Deployment Models',
                category: 'Foundations',
                status: 'not_started',
                estimatedMinutes: null,
                availability: 'pending_editorial',
              },
            ],
          },
        ],
      },
      {
        id: 'dom-2',
        slug: 'security-and-compliance',
        title: 'Domain 2 — Security and Compliance',
        description:
          'AWS Identity and Access Management (IAM), account security, MFA, policies, and access methods.',
        topics: [
          {
            id: 'top-iam',
            slug: 'iam-identity-and-access',
            title: 'AWS IAM & Account Security',
            description:
              'Users, groups, roles, policies, authentication vs authorization, and credential hygiene.',
            status: 'not_started',
            conceptCount: 2,
            availability: 'pending_editorial',
            concepts: [
              {
                slug: 'aws-iam-overview',
                title: 'AWS Identity and Access Management (IAM)',
                category: 'Security',
                status: 'not_started',
                estimatedMinutes: null,
                availability: 'pending_editorial',
              },
              {
                slug: 'aws-account-setup-security',
                title: 'AWS Account Setup & Root Protection',
                category: 'Security',
                status: 'not_started',
                estimatedMinutes: null,
                availability: 'pending_editorial',
              },
            ],
          },
        ],
      },
      {
        id: 'dom-3',
        slug: 'cloud-technology-and-services',
        title: 'Domain 3 — Cloud Technology and Services',
        description:
          'Core AWS services including Amazon EC2, EBS, AMIs, Elastic Load Balancing, and Auto Scaling.',
        topics: [
          {
            id: 'top-compute-storage',
            slug: 'ec2-ebs-ami-elb-asg',
            title: 'EC2, EBS, AMI, Load Balancing & Auto Scaling',
            description:
              'Elastic compute, persistent block storage, reusable machine images, traffic distribution, and elasticity.',
            status: 'not_started',
            conceptCount: 4,
            availability: 'pending_editorial',
            concepts: [
              {
                slug: 'amazon-ec2',
                title: 'Amazon EC2',
                category: 'Compute',
                status: 'not_started',
                estimatedMinutes: null,
                availability: 'pending_editorial',
              },
              {
                slug: 'amazon-ebs',
                title: 'Amazon EBS & Snapshots',
                category: 'Storage',
                status: 'not_started',
                estimatedMinutes: null,
                availability: 'pending_editorial',
              },
              {
                slug: 'amazon-machine-images',
                title: 'Amazon Machine Images (AMI)',
                category: 'Compute',
                status: 'not_started',
                estimatedMinutes: null,
                availability: 'pending_editorial',
              },
              {
                slug: 'elb-and-auto-scaling',
                title: 'Elastic Load Balancing & Auto Scaling',
                category: 'Compute & Networking',
                status: 'not_started',
                estimatedMinutes: null,
                availability: 'pending_editorial',
              },
            ],
          },
        ],
      },
      {
        id: 'dom-4',
        slug: 'billing-pricing-support',
        title: 'Domain 4 — Billing, Pricing, and Support',
        description:
          'Pay-as-you-go drivers, purchasing models, cost tools, and support awareness.',
        topics: [
          {
            id: 'top-pricing',
            slug: 'aws-pricing-basics',
            title: 'AWS Pricing Fundamentals',
            description:
              'Compute, storage, and data transfer cost drivers along with On-Demand, Savings Plans, Reserved, and Spot options.',
            status: 'not_started',
            conceptCount: 1,
            availability: 'pending_editorial',
            concepts: [
              {
                slug: 'aws-pricing-models',
                title: 'AWS Cost Drivers & Pricing Options',
                category: 'Billing & Pricing',
                status: 'not_started',
                estimatedMinutes: null,
                availability: 'pending_editorial',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'path-saa-c03',
    slug: 'aws-solutions-architect-associate-saa-c03',
    title: 'AWS Solutions Architect Associate',
    certificationCode: 'SAA-C03',
    level: 'Intermediate',
    description:
      'Upcoming secondary pathway for deeper multi-tier architecture, networking, and resilience patterns after CLF-C02 foundation.',
    availability: 'upcoming',
    domains: [],
  },
];

export const sampleConceptPreview: ConceptPreviewRecord = {
  id: 'concept-preview-1',
  slug: 'aws-global-infrastructure-preview',
  title: 'AWS Global Infrastructure (UI Shell Preview)',
  category: 'Cloud Foundations',
  difficulty: 'beginner',
  estimatedMinutes: null,
  status: 'draft',
  isShellPreview: true,
  understandIntro:
    'This interactive workspace preview demonstrates how ConceptsIn5 structures every AWS concept across "Understand Completely" and "Revise for Exams" modes. Reviewed lesson content from your reference documents will be published here in Phase 3.',
  revisionSummary:
    'Concise exam-focused summary view: Regions provide geographic isolation; Availability Zones provide isolated fault domains within a Region; Edge Locations cache content close to users.',
  keywords: ['AWS Region', 'Availability Zone (AZ)', 'Edge Location', 'Fault Isolation', 'Multi-AZ'],
  sections: [
    {
      id: 'sec-overview',
      sectionKey: 'overview',
      title: '1. Workspace Preview: What & Why',
      modeVisibility: 'both',
      blocks: [
        {
          id: 'blk-1',
          blockType: 'callout',
          payload: {
            variant: 'info',
            title: 'Phase 1 Structural Shell Preview',
            text: 'This page demonstrates the typed block renderer, dual-mode learning switch, interactive SVG diagram viewer, and editorial provenance labels. Full verified lesson content will be authored through the editorial workflow in Phase 3.',
          },
        },
        {
          id: 'blk-2',
          blockType: 'paragraph',
          provenance: 'reference_content',
          payload: {
            text: 'AWS organizes its physical infrastructure into geographic Regions, isolated Availability Zones inside each Region, and Edge Locations closer to end users. Separating workloads across multiple Availability Zones helps applications stay available even if a single data center facility experiences power or network disruption.',
          },
        },
        {
          id: 'blk-3',
          blockType: 'analogy',
          payload: {
            title: 'Relatable Analogy (Labelled Analogy)',
            text: 'Think of an AWS Region as a major city, Availability Zones as separate buildings on opposite sides of the city with independent power grids connected by high-speed fiber roads, and Edge Locations as local neighbourhood pickup kiosks near customers.',
          },
        },
      ],
    },
    {
      id: 'sec-visual',
      sectionKey: 'visual-architecture',
      title: '2. Interactive Visual Architecture',
      modeVisibility: 'understand',
      blocks: [
        {
          id: 'blk-4',
          blockType: 'diagram',
          payload: {
            diagramId: 'region-az-preview',
            title: 'Conceptual Region, Availability Zone & Edge Location Flow',
            caption:
              'Click any node or step through the traffic path to inspect how Regions, AZs, and Edge Locations relate.',
          },
        },
      ],
    },
    {
      id: 'sec-comparison',
      sectionKey: 'comparisons',
      title: '3. Key Infrastructure Comparison',
      modeVisibility: 'both',
      blocks: [
        {
          id: 'blk-5',
          blockType: 'table',
          provenance: 'additional_knowledge',
          payload: {
            headers: ['Building Block', 'Primary Purpose', 'Typical Use Case'],
            rows: [
              ['AWS Region', 'Geographic location & data residency', 'Choosing where workloads & data live'],
              ['Availability Zone (AZ)', 'Fault-isolated data center cluster(s)', 'High availability across Multi-AZ'],
              ['Edge Location', 'Low-latency content caching & DNS', 'Amazon CloudFront & Route 53'],
            ],
          },
        },
        {
          id: 'blk-6',
          blockType: 'callout',
          payload: {
            variant: 'exam-tip',
            title: 'CLF-C02 Scenario Clue',
            text: 'When a scenario mentions protecting against a single data-center failure within the same geographic area, think Multi-AZ. When it mentions legal data residency or disaster recovery across continents, think Multi-Region.',
          },
        },
      ],
    },
    {
      id: 'sec-cli',
      sectionKey: 'practical-inspection',
      title: '4. Practical Verification Command',
      modeVisibility: 'understand',
      blocks: [
        {
          id: 'blk-7',
          blockType: 'list',
          payload: {
            ordered: true,
            items: [
              'Select an AWS Region close to your users and regulatory requirements.',
              'Deploy critical compute across at least two Availability Zones.',
              'Inspect available Regions and AZs safely using AWS CLI read-only commands.',
            ],
          },
        },
        {
          id: 'blk-8',
          blockType: 'code',
          payload: {
            language: 'bash',
            label: 'AWS CLI — List Availability Zones in active Region',
            code: 'aws ec2 describe-availability-zones --region ap-south-1',
          },
        },
      ],
    },
  ],
  relatedConcepts: [
    { slug: 'amazon-ec2', title: 'Amazon EC2', category: 'Compute' },
    { slug: 'amazon-ebs', title: 'Amazon EBS & Snapshots', category: 'Storage' },
    { slug: 'elb-and-auto-scaling', title: 'ELB & Auto Scaling', category: 'Networking' },
  ],
  references: [
    {
      label: 'Lecture 06 Reference Notes (Private Editorial Reference)',
      type: 'Reference-derived',
      note: 'Concepts and sequence aligned with editorial review.',
    },
    {
      label: 'AWS Global Infrastructure Official Overview',
      type: 'Official verification',
      note: 'Verify current Region and AZ counts on aws.amazon.com before publishing.',
    },
  ],
};

export const practiceSetsPreview = [
  {
    slug: 'clf-c02-shell-demo',
    title: 'CLF-C02 Practice Arena — Shell Demo',
    modeLabel: 'Topic Practice (UI Preview)',
    description:
      'Demonstrates single-select MCQ and multi-select MSQ interactions, accessibility states, and post-submit feedback layout. Production grading moves strictly server-side in Phase 5.',
    questionCount: 2,
    availability: 'preview' as const,
  },
  {
    slug: 'iam-security-practice',
    title: 'Domain 2: IAM & Account Security',
    modeLabel: 'Topic Practice',
    description: 'Question bank awaiting editorial publication in Phase 2/5.',
    questionCount: 0,
    availability: 'pending_editorial' as const,
  },
];

export const practiceQuestionsPreview: PracticeQuestionPreview[] = [
  {
    id: 'pq-demo-1',
    questionType: 'mcq_single',
    topicTitle: 'Cloud Foundations (Shell Preview)',
    difficulty: 'easy',
    stem: 'An engineering team wants to protect a web application against a single data-center power outage while keeping resources in the same geographic area. Which deployment approach meets this goal?',
    options: [
      { id: 'opt-1a', key: 'A', text: 'Deploy instances across multiple Availability Zones within one AWS Region' },
      { id: 'opt-1b', key: 'B', text: 'Place all instances in a single subnet inside one Availability Zone' },
      { id: 'opt-1c', key: 'C', text: 'Move all backend databases exclusively to Edge Locations' },
      { id: 'opt-1d', key: 'D', text: 'Disable health checks to reduce instance replacement' },
    ],
    demoCorrectKeys: ['A'],
    demoExplanation:
      'Deploying across multiple Availability Zones inside one Region provides physical fault isolation between separate data centers connected by low-latency links.',
  },
  {
    id: 'pq-demo-2',
    questionType: 'msq_multiple',
    topicTitle: 'Cloud Foundations (Shell Preview)',
    difficulty: 'medium',
    stem: 'Which TWO characteristics describe an AWS Availability Zone? (Select two)',
    options: [
      { id: 'opt-2a', key: 'A', text: 'Consists of one or more discrete data centers with redundant power and networking' },
      { id: 'opt-2b', key: 'B', text: 'Spans multiple continents to satisfy global data residency laws' },
      { id: 'opt-2c', key: 'C', text: 'Interconnected to other AZs in the same Region via high-bandwidth, low-latency links' },
      { id: 'opt-2d', key: 'D', text: 'Shares the exact same physical building and utility feed as every other AZ' },
    ],
    demoCorrectKeys: ['A', 'C'],
    demoExplanation:
      'Each Availability Zone contains one or more discrete data centers with independent power/cooling/security and low-latency links to other AZs in the same Region.',
  },
];

export const adminContentPreview = [
  {
    id: 'c-1',
    title: 'AWS Global Infrastructure (Shell Preview)',
    slug: 'aws-global-infrastructure-preview',
    type: 'Concept',
    category: 'Foundations',
    status: 'draft' as const,
    version: 1,
    updatedAt: '2026-12-08',
    owner: 'Editorial Lead',
  },
  {
    id: 'c-2',
    title: 'AWS Identity and Access Management (IAM)',
    slug: 'aws-iam-overview',
    type: 'Service',
    category: 'Security',
    status: 'in_review' as const,
    version: 1,
    updatedAt: '2026-12-08',
    owner: 'Editorial Lead',
  },
  {
    id: 'c-3',
    title: 'Amazon EC2',
    slug: 'amazon-ec2',
    type: 'Service',
    category: 'Compute',
    status: 'draft' as const,
    version: 1,
    updatedAt: '2026-12-08',
    owner: 'Editorial Lead',
  },
  {
    id: 'c-4',
    title: 'Amazon EBS & Snapshots',
    slug: 'amazon-ebs',
    type: 'Service',
    category: 'Storage',
    status: 'draft' as const,
    version: 1,
    updatedAt: '2026-12-08',
    owner: 'Editorial Lead',
  },
];
