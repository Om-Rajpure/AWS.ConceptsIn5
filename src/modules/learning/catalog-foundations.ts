import type { CatalogConcept } from './catalog.types';

/**
 * Verified starter curriculum concepts derived from Lectures 1–8.
 * All explanations are written in original ConceptsIn5 wording; zero tutorial screenshots are reused.
 */
export const foundationConcepts: CatalogConcept[] = [
  {
    id: '11111111-1111-4111-8111-000000000001',
    slug: 'traditional-vs-cloud-and-virtualization',
    title: 'Traditional Computing, Virtualization & Hypervisors',
    conceptType: 'concept',
    category: 'Cloud Foundations',
    difficulty: 'beginner',
    readiness: 'reviewed_ready',
    sourceLectures: 'Lectures 01–02',
    domainSlug: 'cloud-concepts',
    topicSlug: 'cloud-computing-foundations',
    shortDescription:
      'Why owning physical servers creates capacity guesswork, and how virtualization and hypervisors let one physical machine run multiple isolated Virtual Machines.',
    understandIntro:
      'Before jumping into AWS services, it helps to understand why cloud computing emerged. Traditional infrastructure forces teams to buy hardware before knowing real traffic, while virtualization makes it possible to slice physical servers into flexible Virtual Machines.',
    revisionSummary:
      'Traditional computing requires upfront hardware, space, power, cooling, and IT maintenance, risking over-provisioning (wasted idle capacity) or under-provisioning (slowdowns). Virtualization uses a hypervisor (Type 1 bare-metal or Type 2 hosted) to share physical CPU, RAM, and disk across multiple isolated VMs.',
    keywords: [
      'Traditional Computing',
      'Over-provisioning',
      'Under-provisioning',
      'Virtual Machine (VM)',
      'Hypervisor',
      'Type 1 (Bare-metal)',
      'Type 2 (Hosted)',
      'Host OS vs Guest OS',
    ],
    memoryTricks: [
      'Over = too much capacity bought (money wasted). Under = not enough capacity (site crashes).',
      'Type 1 runs directly on hardware (data centers); Type 2 runs on top of a Host OS (laptops).',
    ],
    scenarioClues: [
      {
        clue: 'Server capacity sits 80% idle because traffic was lower than forecast',
        answer: 'Over-provisioning',
      },
      {
        clue: 'Festival sale traffic overwhelms fixed servers and drops user requests',
        answer: 'Under-provisioning',
      },
      {
        clue: 'Software layer allocating physical RAM and CPU to isolated guest OS environments',
        answer: 'Hypervisor',
      },
    ],
    correctionsLog: [
      {
        originalIssue: 'Simplified analogy could suggest cloud removes all customer responsibility.',
        correction:
          'Cloud providers manage underlying physical hardware, while customers remain responsible for OS/application security, identity configuration, and data handling.',
        source: 'Lectures 1–3 accuracy note & AWS Shared Responsibility overview',
      },
      {
        originalIssue: 'VM snapshots can be mistaken for full independent backups.',
        correction:
          'A VM snapshot helps capture a rollback point, but is not a substitute for an independently stored backup.',
        source: 'Lecture 2 accuracy clarification',
      },
    ],
    verificationPending: [],
    relatedSlugs: ['cloud-fundamentals-and-service-models', 'aws-global-infrastructure'],
    references: [
      {
        label: 'Lectures 01–02 Editorial Reference Notes',
        type: 'Reference-derived',
        note: 'Traditional vs cloud capacity challenges, virtualization, and Type 1/Type 2 hypervisors.',
      },
    ],
    sections: [
      {
        id: 'sec-l1-problem',
        sectionKey: 'traditional-computing-challenges',
        title: '1. What Traditional Computing Required & Why It Struggled',
        modeVisibility: 'understand',
        blocks: [
          {
            id: 'b-l1-1',
            blockType: 'paragraph',
            provenance: 'reference_content',
            payload: {
              text: 'Running a website on traditional self-managed infrastructure meant purchasing physical servers upfront, securing a cooled server room with reliable power and internet, hiring administrators to repair hardware, and guessing traffic months in advance.',
            },
          },
          {
            id: 'b-l1-2',
            blockType: 'analogy',
            payload: {
              title: 'Relatable Indian Analogy — Buying Wedding Catering Plates Upfront',
              text: 'Guessing server capacity is like ordering 1,000 fixed meal plates days before an event. If only 250 guests arrive, 750 plates go to waste (over-provisioning). If 1,500 guests arrive, people wait hungry outside (under-provisioning). Cloud computing lets you pay closer to the guests who actually arrive.',
            },
          },
          {
            id: 'b-l1-3',
            blockType: 'diagram',
            payload: {
              diagramId: 'traditional-vs-cloud',
              title: 'Interactive Capacity Simulator: Traditional Fixed Servers vs Cloud Elasticity',
              caption:
                'Drag the traffic demand slider to observe how fixed hardware suffers from both idle waste and overload.',
            },
          },
        ],
      },
      {
        id: 'sec-l2-virt',
        sectionKey: 'virtualization-and-hypervisors',
        title: '2. Virtualization, Virtual Machines & Hypervisors',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l2-1',
            blockType: 'paragraph',
            provenance: 'reference_content',
            payload: {
              text: 'Virtualization enables a single physical computer (the host) to run multiple software-defined computers called Virtual Machines (VMs). Each VM runs its own Guest OS and applications in isolation, managed by a software layer called a hypervisor.',
            },
          },
          {
            id: 'b-l2-2',
            blockType: 'callout',
            payload: {
              variant: 'info',
              title: 'Hypervisors Share — They Do Not Invent Hardware',
              text: 'A hypervisor divides existing physical CPU, RAM, and disk across VMs (for example, 4 GB and 6 GB out of 16 GB host RAM). It cannot create extra physical RAM beyond what the host machine owns.',
            },
          },
          {
            id: 'b-l2-3',
            blockType: 'table',
            provenance: 'reference_content',
            payload: {
              headers: ['Attribute', 'Type 1 (Bare-Metal Hypervisor)', 'Type 2 (Hosted Hypervisor)'],
              rows: [
                ['Where it runs', 'Directly on physical server hardware', 'As software on top of a Host OS (Windows/macOS/Linux)'],
                ['Common use', 'Enterprise servers and cloud data centers', 'Personal laptops, learning, and local testing'],
                ['Examples', 'VMware ESXi, Xen-based hypervisors', 'Oracle VirtualBox'],
              ],
            },
          },
          {
            id: 'b-l2-4',
            blockType: 'callout',
            payload: {
              variant: 'exam-tip',
              title: 'Do Not Confuse Virtualization with Cloud Computing',
              text: 'Virtualization is the technology that creates virtual resources on physical hardware. Cloud computing is the on-demand delivery model over the internet. Cloud providers use virtualization under the hood, but the terms are not interchangeable.',
            },
          },
        ],
      },
    ],
  },
  {
    id: '11111111-1111-4111-8111-000000000002',
    slug: 'cloud-fundamentals-and-service-models',
    title: 'Cloud Fundamentals, Service Models & Deployment Models',
    conceptType: 'concept',
    category: 'Cloud Foundations',
    difficulty: 'beginner',
    readiness: 'reviewed_ready',
    sourceLectures: 'Lectures 03–04',
    domainSlug: 'cloud-concepts',
    topicSlug: 'cloud-computing-foundations',
    shortDescription:
      'Understand on-demand cloud delivery, scalability vs elasticity, IaaS/PaaS/SaaS responsibility boundaries, and Public/Private/Hybrid cloud deployment models.',
    understandIntro:
      'Cloud computing is the on-demand delivery of IT resources over the internet with pay-as-you-go pricing. Two core classifications clarify every cloud architecture: Service Models (how much of the stack you manage) and Deployment Models (where and for whom the infrastructure runs).',
    revisionSummary:
      'Service models classify stack control: IaaS (EC2 — you manage OS+), PaaS (Elastic Beanstalk — you manage app/data), SaaS (Gmail — ready software, you still manage users/access/data). Deployment models classify arrangement: Public (shared provider infra, isolated tenants), Private (dedicated to one org), Hybrid (connected private + public via Direct Connect or VPN).',
    keywords: [
      'On-demand delivery',
      'Pay-as-you-go',
      'Scalability vs Elasticity',
      'IaaS',
      'PaaS',
      'SaaS',
      'Public Cloud',
      'Private Cloud',
      'Hybrid Cloud',
    ],
    memoryTricks: [
      'Food analogy: On-prem = own kitchen; IaaS = cook with provided ingredients; PaaS = order prepared food; SaaS = eat at restaurant.',
      'Deployment analogy: Public = hotel (many guests, locked rooms); Private = own house; Hybrid = own space + connected rented space.',
    ],
    scenarioClues: [
      {
        clue: 'Developers want to push application code without patching the OS or runtime',
        answer: 'PaaS (e.g., AWS Elastic Beanstalk)',
      },
      {
        clue: 'Team needs full control over the guest OS and installed packages on virtual servers',
        answer: 'IaaS (e.g., Amazon EC2)',
      },
      {
        clue: 'Hospital keeps sensitive patient records on-premises and bursts analytics to AWS over VPN',
        answer: 'Hybrid Cloud',
      },
    ],
    correctionsLog: [
      {
        originalIssue: 'Beginners sometimes assume SaaS means the customer has zero security responsibilities.',
        correction:
          'Even in SaaS, customers retain responsibility for managing user accounts, permissions, configuration, and data classification.',
        source: 'Lecture 3 accuracy clarification',
      },
      {
        originalIssue: 'Private subnet in a VPC is occasionally confused with Private Cloud.',
        correction:
          'A private subnet is an AWS VPC networking construct inside Public Cloud—not a Private Cloud deployment model.',
        source: 'Lecture 4 common confusions note',
      },
    ],
    verificationPending: [],
    relatedSlugs: ['traditional-vs-cloud-and-virtualization', 'aws-pricing-and-billing-basics'],
    references: [
      {
        label: 'Lectures 03–04 Editorial Reference Notes',
        type: 'Reference-derived',
        note: 'Cloud computing definition, IaaS/PaaS/SaaS, and Public/Private/Hybrid cloud models.',
      },
    ],
    sections: [
      {
        id: 'sec-l3-models',
        sectionKey: 'service-models-iaas-paas-saas',
        title: '1. Cloud Service Models: IaaS, PaaS & SaaS',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l3-1',
            blockType: 'paragraph',
            provenance: 'reference_content',
            payload: {
              text: 'Service models define how management responsibility is divided between the Cloud Service Provider (CSP) and the customer. Moving from On-Premises to IaaS, PaaS, and SaaS trades low-level infrastructure control for higher operational speed.',
            },
          },
          {
            id: 'b-l3-2',
            blockType: 'diagram',
            payload: {
              diagramId: 'cloud-service-models',
              title: 'Interactive Stack Explorer: Who Manages What?',
              caption:
                'Select On-Premises, IaaS, PaaS, or SaaS to compare provider vs customer responsibilities.',
            },
          },
          {
            id: 'b-l3-3',
            blockType: 'callout',
            payload: {
              variant: 'warning',
              title: 'Accuracy Check on SaaS',
              text: 'Using SaaS does not remove all customer obligations. You still manage who gets user access, permission levels, MFA enforcement, and what data you upload.',
            },
          },
        ],
      },
      {
        id: 'sec-l4-deploy',
        sectionKey: 'deployment-models-public-private-hybrid',
        title: '2. Deployment Models: Public, Private & Hybrid Cloud',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l4-1',
            blockType: 'table',
            provenance: 'reference_content',
            payload: {
              headers: ['Deployment Model', 'Infrastructure Arrangement', 'Key Strength', 'Common Misconception to Avoid'],
              rows: [
                [
                  'Public Cloud',
                  'Provider-owned infrastructure shared across customers with logical isolation',
                  'Speed, global reach, and elasticity',
                  'Does NOT mean customer data is publicly readable',
                ],
                [
                  'Private Cloud',
                  'Dedicated to a single organization (on-premises or dedicated third party)',
                  'Organization-specific control and governance',
                  'A single dedicated AWS resource alone does not define a full private cloud',
                ],
                [
                  'Hybrid Cloud',
                  'Private/on-premises environment connected to public cloud (e.g., VPN or Direct Connect)',
                  'Keep local workloads while scaling/integrating with AWS',
                  'AWS Direct Connect and Site-to-Site VPN are connectivity options, not deployment models',
                ],
              ],
            },
          },
          {
            id: 'b-l4-2',
            blockType: 'callout',
            payload: {
              variant: 'exam-tip',
              title: 'Scalability vs Elasticity',
              text: 'Scalability is the ability to increase or decrease capacity. Elasticity specifically emphasizes automatically matching capacity to changing demand in real time (scaling out during a spike and scaling back in when traffic drops).',
            },
          },
        ],
      },
    ],
  },
  {
    id: '11111111-1111-4111-8111-000000000003',
    slug: 'aws-global-infrastructure',
    title: 'AWS Global Infrastructure: Regions, AZs & Edge Network',
    conceptType: 'concept',
    category: 'Global Infrastructure',
    difficulty: 'beginner',
    readiness: 'reviewed_ready',
    sourceLectures: 'Lecture 06',
    domainSlug: 'cloud-concepts',
    topicSlug: 'aws-global-infrastructure-topic',
    shortDescription:
      'How AWS structures geographic Regions, fault-isolated Availability Zones, Edge Locations, Local Zones, Wavelength Zones, and Outposts.',
    understandIntro:
      'AWS runs global infrastructure so you can deploy applications close to users, isolate failures, and comply with regional data-residency rules. Understanding the difference between Regions, Availability Zones, and Edge Locations is essential for designing resilient architectures.',
    revisionSummary:
      'Region = distinct geographic area (e.g., ap-south-1 Mumbai). Availability Zone (AZ) = isolated data-center cluster inside a Region linked by low-latency fiber. Multi-AZ = high availability within one Region. Multi-Region = cross-continent disaster recovery or compliance. Edge Location = CDN caching/DNS; Local Zone = metro low latency; Wavelength = 5G telecom edge; Outposts = AWS hardware on-premises.',
    keywords: [
      'AWS Region',
      'Availability Zone (AZ)',
      'Edge Location',
      'Local Zones',
      'Wavelength Zones',
      'AWS Outposts',
      'Multi-AZ vs Multi-Region',
    ],
    memoryTricks: [
      'Region = city/geographic area. AZ = separate buildings on independent power grids. Edge = neighborhood pickup kiosks.',
      'Multi-AZ = resilience inside ONE Region. Multi-Region = resilience/reach ACROSS Regions.',
    ],
    scenarioClues: [
      {
        clue: 'Protect an app against a single data-center failure within India (Mumbai)',
        answer: 'Multi-AZ deployment inside ap-south-1',
      },
      {
        clue: 'Keep copies of data in two separate countries for legal compliance and regional DR',
        answer: 'Multi-Region architecture',
      },
      {
        clue: 'Ultra-low latency for 5G mobile gaming devices at a telecom edge',
        answer: 'AWS Wavelength Zones',
      },
    ],
    correctionsLog: [
      {
        originalIssue: 'Tutorial slide included a Q2 2024 CRN cloud market-share chart (AWS 32%, Azure 23%, GCP 12%).',
        correction:
          'Marked strictly as a dated historical snapshot from the lecture; market share is not static and is not a CLF-C02 exam objective.',
        source: 'Lecture 06 editorial audit',
      },
    ],
    verificationPending: [],
    relatedSlugs: ['aws-account-setup-and-free-tier', 'elb-and-auto-scaling'],
    references: [
      {
        label: 'Lecture 06 Editorial Reference Notes',
        type: 'Reference-derived',
        note: 'Regions, AZs, Edge Locations, Local Zones, Wavelength Zones, Outposts, and Multi-AZ vs Multi-Region.',
      },
      {
        label: 'AWS Global Infrastructure Official Documentation',
        type: 'Official verification',
        url: 'https://docs.aws.amazon.com/global-infrastructure/latest/regions/aws-regions-availability-zones.html',
        note: 'Verified Region and Availability Zone definitions.',
      },
    ],
    sections: [
      {
        id: 'sec-l6-diagram',
        sectionKey: 'global-infrastructure-visual',
        title: '1. Regions, Availability Zones & Edge Locations Visually',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l6-1',
            blockType: 'paragraph',
            provenance: 'reference_content',
            payload: {
              text: 'Every AWS Region (such as Asia Pacific (Mumbai) ap-south-1 or US East (N. Virginia) us-east-1) is a physically separate geographic area. Inside each Region sit multiple Availability Zones—isolated facilities with independent power, cooling, and security, linked by high-bandwidth low-latency fiber.',
            },
          },
          {
            id: 'b-l6-2',
            blockType: 'diagram',
            payload: {
              diagramId: 'aws-global-infrastructure',
              title: 'Interactive Region, Availability Zone & Edge Location Explorer',
              caption:
                'Click any component below or open the expanded viewer to inspect fault isolation and traffic flow.',
            },
          },
          {
            id: 'b-l6-3',
            blockType: 'analogy',
            payload: {
              title: 'Relatable Indian Analogy — Delivery Hubs Across Cities',
              text: 'Think of an AWS Region as Mumbai, Availability Zones as separate fulfillment warehouses in Navi Mumbai, Thane, and Bhiwandi with independent electricity and expressways between them, and Edge Locations as local quick-commerce dark stores right in your neighborhood.',
            },
          },
        ],
      },
      {
        id: 'sec-l6-compare',
        sectionKey: 'specialized-zones-and-multi-az',
        title: '2. Edge Extensions & Multi-AZ vs Multi-Region',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l6-4',
            blockType: 'table',
            provenance: 'reference_content',
            payload: {
              headers: ['Infrastructure Component', 'Primary Purpose', 'Best-Fit Use Case'],
              rows: [
                ['Region', 'Separate geographic area', 'Choosing where workloads & data live (latency, compliance, cost)'],
                ['Availability Zone (AZ)', 'Fault-isolated location inside a Region', 'Multi-AZ high availability'],
                ['Edge Location', 'Content delivery & DNS caching close to users', 'Amazon CloudFront & Route 53'],
                ['AWS Local Zones', 'Extend selected AWS services closer to metro cities', 'Single-digit ms local rendering/gaming'],
                ['AWS Wavelength', 'Embed AWS compute/storage at 5G telecom edge', 'Ultra-low latency 5G mobile applications'],
                ['AWS Outposts', 'AWS hardware racks inside your own data center', 'On-premises low-latency hybrid workloads'],
              ],
            },
          },
          {
            id: 'b-l6-5',
            blockType: 'callout',
            payload: {
              variant: 'info',
              title: 'Selecting an AWS Region: 4 Key Factors',
              text: 'Choose a Region based on: (1) Legal/data-residency compliance, (2) Proximity/latency to your users, (3) Availability of the specific AWS services you need, and (4) Regional pricing differences.',
            },
          },
        ],
      },
    ],
  },
  {
    id: '11111111-1111-4111-8111-000000000004',
    slug: 'aws-account-setup-and-free-tier',
    title: 'AWS Account Setup, Root Protection & Current Free Tier',
    conceptType: 'concept',
    category: 'Security & Governance',
    difficulty: 'beginner',
    readiness: 'reviewed_ready',
    sourceLectures: 'Lecture 07',
    domainSlug: 'security-and-compliance',
    topicSlug: 'iam-identity-and-access',
    shortDescription:
      'How an AWS account acts as a security and billing boundary, root user hardening, Region selection, and the updated July 2025 AWS Free Tier structure.',
    understandIntro:
      'An AWS account is the foundational isolation boundary for your cloud resources, identities, permissions, and billing. Setting up your account safely from day one prevents unexpected bills and protects the highly privileged root user.',
    revisionSummary:
      'Root user = email/password created at signup; enable MFA immediately and avoid using root for routine tasks. AWS updated Free Tier in July 2025: Free account plan offers up to $200 in credits ($100 signup + up to $100 earned via activities) for up to 6 months or credit depletion, plus 30+ Always Free services with monthly limits.',
    keywords: [
      'AWS Account Boundary',
      'Root User',
      'MFA on Root',
      'AWS Free Tier (2025 Plan)',
      'Always Free',
      'Global vs Regional Services',
    ],
    memoryTricks: [
      'Root user is like the bank vault master key — lock it with MFA and use IAM roles/users for daily work.',
      'Free Tier ≠ everything is free: check service plan, credit balance, and billing alerts.',
    ],
    scenarioClues: [
      {
        clue: 'Older tutorial mentions a 12-month Free Tier email while signing up today',
        answer: 'Verify current AWS Free Tier terms (6-month Free plan / up to $200 credits + Always Free services)',
      },
      {
        clue: 'New AWS account created; what is the very first security step?',
        answer: 'Enable MFA on the root user and create an IAM administrative identity for routine work',
      },
    ],
    correctionsLog: [
      {
        originalIssue:
          'Lecture 07 tutorial screenshot displayed an older signup email referencing a "12-month Free Tier" offer and Stockholm (eu-north-1) selected in the console.',
        correction:
          'AWS updated the Free Tier program on 16 July 2025 to provide a Free account plan lasting up to 6 months (or until up to $200 in credits are depleted: $100 at signup + up to $100 earned from exploration activities), alongside 30+ Always Free services. Also, Stockholm (eu-north-1) was simply the instructor’s console choice—select a Region (such as Mumbai ap-south-1) based on your workload.',
        source: 'Verified against official aws.amazon.com/free/ documentation',
      },
    ],
    verificationPending: [],
    relatedSlugs: ['aws-iam-access-management', 'aws-pricing-and-billing-basics'],
    references: [
      {
        label: 'Lecture 07 Editorial Reference Notes',
        type: 'Reference-derived',
        note: 'Account signup sequence, identity/payment verification safety, and console Region selector.',
      },
      {
        label: 'AWS Free Tier Official Overview',
        type: 'Official verification',
        url: 'https://aws.amazon.com/free/',
        note: 'Verified July 2025 Free Tier credits ($100 + $100), 6-month Free plan, and Always Free services.',
      },
    ],
    sections: [
      {
        id: 'sec-l7-freetier',
        sectionKey: 'free-tier-update-correction',
        title: '1. Account Boundary & Updated AWS Free Tier (Important Correction)',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l7-1',
            blockType: 'callout',
            payload: {
              variant: 'warning',
              title: 'Correction to Older Tutorial Screenshots (12-Month Offer vs July 2025 Free Tier)',
              text: 'Older tutorial screenshots often display a legacy "12-month Free Tier" email. AWS updated the Free Tier in July 2025: new customers on the Free account plan receive $100 in credits at signup (and can earn up to $100 more by completing eligible activities) for up to 6 months or until credits are depleted—plus ongoing monthly allowances on 30+ Always Free services. Always check aws.amazon.com/free/ before launching resources.',
            },
          },
          {
            id: 'b-l7-2',
            blockType: 'paragraph',
            provenance: 'reference_content',
            payload: {
              text: 'During signup, AWS requires contact, identity, and payment-method verification (some banks show a temporary authorization hold such as $1 or local equivalent). Never share card numbers, OTPs, CVVs, or verification codes in notes or screenshots.',
            },
          },
        ],
      },
      {
        id: 'sec-l7-hardening',
        sectionKey: 'first-day-security-checklist',
        title: '2. Day-One Account Security & Region Selection',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l7-3',
            blockType: 'list',
            payload: {
              ordered: true,
              items: [
                'Enable Multi-Factor Authentication (MFA) on the root user immediately.',
                'Do not use the root user for daily learning or administration; create a separate IAM administrative user or IAM Identity Center identity.',
                'Configure billing alerts / AWS Budgets before launching paid resources.',
                'Check the top-right Region selector (e.g., ap-south-1 Mumbai) before creating regional services like EC2 or EBS. Global services like IAM are not tied to one Region.',
                'Clean up temporary lab resources afterward—stopping a compute instance does not automatically remove attached storage charges.',
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: '11111111-1111-4111-8111-000000000005',
    slug: 'aws-iam-access-management',
    title: 'AWS Identity and Access Management (IAM)',
    conceptType: 'service',
    category: 'Security & Identity',
    difficulty: 'beginner',
    readiness: 'reviewed_ready',
    sourceLectures: 'Lecture 08',
    domainSlug: 'security-and-compliance',
    topicSlug: 'iam-identity-and-access',
    shortDescription:
      'Control who can access AWS and what actions they can perform using IAM Users, Groups, Roles, Policies, MFA, CLI, CloudShell, and Least Privilege.',
    understandIntro:
      'AWS IAM is the central service that governs authentication (who are you?) and authorization (what are you allowed to do?) across your AWS account. It is a global service offered at no extra charge.',
    revisionSummary:
      'IAM is global and free to use. User = individual identity; Group = collection of users (attach policies to groups, not individual users); Role = assumed identity issuing temporary credentials (best for EC2/services); Policy = JSON permissions document. Follow Least Privilege, enforce MFA (Passkey/TOTP/Hardware), audit with IAM Credential Report, and never hardcode Access Keys.',
    keywords: [
      'AWS IAM',
      'IAM User',
      'IAM Group',
      'IAM Role',
      'IAM Policy',
      'Authentication vs Authorization',
      'Least Privilege',
      'MFA',
      'Access Keys',
      'AWS CLI & CloudShell',
      'IAM Credential Report',
    ],
    memoryTricks: [
      'User = person/app badge. Group = department list. Role = temporary visitor pass assumed when needed. Policy = rulebook.',
      'AuthN = Who are you? AuthZ = What can you do?',
    ],
    scenarioClues: [
      {
        clue: 'An application running on EC2 needs permission to read objects from an S3 bucket without storing keys on disk',
        answer: 'Attach an IAM Role with a least-privilege S3 policy to the EC2 instance',
      },
      {
        clue: 'Administrator wants to audit password ages, MFA status, and access-key rotation for all IAM users',
        answer: 'IAM Credential Report',
      },
      {
        clue: 'Learner wants to run AWS CLI commands directly in the browser without installing local tools',
        answer: 'AWS CloudShell',
      },
    ],
    correctionsLog: [
      {
        originalIssue:
          'Source question bank Q28 listed Option A (Cost Explorer) as the printed answer key instead of Option B (IAM Credential Report).',
        correction:
          'Corrected answer key to Option B (IAM Credential Report) and flagged Q1/Q14 option-letter typos from Lecture 06–08 practice bank.',
        source: 'Lecture 08 editorial review',
      },
      {
        originalIssue:
          'Tutorial showed AdministratorAccess in a demo and Homebrew (brew install awscli) on macOS.',
        correction:
          'Clarified that AdministratorAccess violates Least Privilege for ordinary workloads, and noted Windows users should use the official AWS CLI v2 MSI/install script rather than macOS Homebrew.',
        source: 'Lecture 08 practical notes',
      },
    ],
    verificationPending: [],
    relatedSlugs: ['aws-account-setup-and-free-tier', 'amazon-ec2'],
    references: [
      {
        label: 'Lecture 08 Editorial Reference Notes',
        type: 'Reference-derived',
        note: 'IAM users, groups, roles, policies, MFA options, access keys, CLI, CloudShell, and Credential Report.',
      },
      {
        label: 'AWS IAM User Guide',
        type: 'Official verification',
        url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html',
        note: 'Verified IAM core concepts and security best practices.',
      },
    ],
    sections: [
      {
        id: 'sec-l8-blocks',
        sectionKey: 'iam-building-blocks',
        title: '1. Core IAM Building Blocks & Office Analogy',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l8-1',
            blockType: 'analogy',
            payload: {
              title: 'Relatable Indian Analogy — Tech Park Office Access Card',
              text: 'At a Bengaluru or Pune tech park, security verifies your ID badge and biometric scan at the gate (Authentication). Your access card permissions decide whether you can enter only the 3rd-floor cafeteria and developer bay—not the finance vault (Authorization & Least Privilege).',
            },
          },
          {
            id: 'b-l8-2',
            blockType: 'table',
            provenance: 'reference_content',
            payload: {
              headers: ['Component', 'Purpose', 'Best Practice'],
              rows: [
                ['IAM User', 'Long-term identity for a person or workload', 'Put users in groups; enable MFA for human sign-in'],
                ['IAM Group', 'Collection of IAM users (cannot contain other groups)', 'Attach policies at group level (e.g., Developers, Auditors)'],
                ['IAM Role', 'Assumable identity providing temporary credentials', 'Use for EC2 instances, Lambda, or cross-account access instead of static keys'],
                ['IAM Policy', 'Document defining Allow/Deny actions on resources', 'Grant Least Privilege — only the actions and resources required'],
              ],
            },
          },
          {
            id: 'b-l8-3',
            blockType: 'diagram',
            payload: {
              diagramId: 'iam-access-flow',
              title: 'Interactive Flow: Authentication vs Authorization',
              caption:
                'Toggle scenarios to see how IAM separates identity verification from policy evaluation.',
            },
          },
        ],
      },
      {
        id: 'sec-l8-access',
        sectionKey: 'access-methods-and-security',
        title: '2. Accessing AWS & Protecting Credentials',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l8-4',
            blockType: 'table',
            provenance: 'reference_content',
            payload: {
              headers: ['Access Method', 'How It Works', 'Primary Use'],
              rows: [
                ['AWS Management Console', 'Browser-based graphical UI', 'Visual learning and interactive administration'],
                ['AWS CLI / CloudShell', 'Terminal commands (local CLI v2 or browser-based CloudShell)', 'Repeatable commands and automation scripts'],
                ['AWS SDKs / APIs', 'Language libraries (Python boto3, JS/TS, Java, etc.)', 'Calling AWS programmatically from application code'],
              ],
            },
          },
          {
            id: 'b-l8-5',
            blockType: 'code',
            payload: {
              language: 'bash',
              label: 'AWS CLI / CloudShell — Safe Identity Verification Commands',
              code: 'aws --version\naws sts get-caller-identity',
            },
          },
          {
            id: 'b-l8-6',
            blockType: 'callout',
            payload: {
              variant: 'error',
              title: 'Never Commit Access Keys or Share MFA Setup Material',
              text: 'An Access Key ID + Secret Access Key grants programmatic access. Never paste secret keys into source code, public GitHub repositories, chat messages, or screenshots. Prefer IAM roles (temporary credentials) over long-lived access keys, deactivate unused keys, and audit with the IAM Credential Report.',
            },
          },
        ],
      },
    ],
  },
  {
    id: '11111111-1111-4111-8111-000000000006',
    slug: 'aws-pricing-and-billing-basics',
    title: 'AWS Pricing Drivers, Purchasing Options & Billing Tools',
    conceptType: 'concept',
    category: 'Billing & Pricing',
    difficulty: 'beginner',
    readiness: 'reviewed_ready',
    sourceLectures: 'Lecture 05',
    domainSlug: 'billing-pricing-support',
    topicSlug: 'aws-pricing-basics',
    shortDescription:
      'Master AWS pay-as-you-go fundamentals: Compute, Storage, Data Transfer IN vs OUT, On-Demand/Savings Plans/Reserved/Spot, and Pricing Calculator vs Cost Explorer vs Budgets.',
    understandIntro:
      'AWS pricing is built around paying for the resources you consume, but beginners often miss hidden cost drivers like Data Transfer OUT, unattached storage, or running load balancers. Knowing the three primary cost drivers and the three core billing tools keeps both exam scenarios and lab bills under control.',
    revisionSummary:
      'Three core drivers: Compute (processing), Storage (data kept), Data Transfer (IN to AWS is generally free; OUT to internet may incur charges). Purchasing options: On-Demand (no commitment), Savings Plans / Reserved (1- or 3-year commitment for steady load), Spot (spare capacity, steep discount, interruptible). Billing tools: Pricing Calculator = Estimate; Cost Explorer = Analyze; Budgets = Alert/Monitor.',
    keywords: [
      'Pay-as-you-go',
      'Compute / Storage / Data Transfer',
      'Data Transfer IN vs OUT',
      'On-Demand',
      'Savings Plans',
      'Reserved Instances',
      'Spot Instances',
      'AWS Pricing Calculator',
      'AWS Cost Explorer',
      'AWS Budgets',
    ],
    memoryTricks: [
      'Calculator = Estimate before building. Cost Explorer = Analyze past/current spend. Budgets = Alert when thresholds approach.',
      'Judge Data Transfer from AWS’s viewpoint: upload INTO AWS = IN (generally free); download OUT from AWS = OUT (chargeable).',
    ],
    scenarioClues: [
      {
        clue: 'Estimate monthly cost of a planned AWS architecture before deploying',
        answer: 'AWS Pricing Calculator',
      },
      {
        clue: 'Visualize which service or Region caused last month’s spend spike',
        answer: 'AWS Cost Explorer',
      },
      {
        clue: 'Send an email alert if monthly spend exceeds 80% of $20',
        answer: 'AWS Budgets',
      },
      {
        clue: 'Fault-tolerant batch job that can pause/restart for maximum discount',
        answer: 'Spot Instances',
      },
    ],
    correctionsLog: [
      {
        originalIssue: 'Simple rule "data transfer in is free, out is paid" can mislead learners about inter-AZ or cross-Region transfers.',
        correction:
          'Qualified the rule: inbound from the internet is generally free, while cross-Region, cross-AZ, and specialized networking transfers have service-specific pricing.',
        source: 'Lecture 05 qualification note',
      },
    ],
    verificationPending: [],
    relatedSlugs: ['aws-account-setup-and-free-tier', 'amazon-ec2'],
    references: [
      {
        label: 'Lecture 05 Editorial Reference Notes',
        type: 'Reference-derived',
        note: 'Pay-as-you-go drivers, Data Transfer IN/OUT, On-Demand/Savings Plans/Spot, and billing tools.',
      },
    ],
    sections: [
      {
        id: 'sec-l5-drivers',
        sectionKey: 'fundamental-cost-drivers',
        title: '1. Three Fundamental Cost Drivers & Data Transfer Direction',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l5-1',
            blockType: 'table',
            provenance: 'reference_content',
            payload: {
              headers: ['Cost Driver', 'What You Pay For', 'Website Example', 'Beginner Caution'],
              rows: [
                ['Compute', 'Processing time/capacity', 'Running an EC2 web server', 'Instance size, OS, Region, and duration all affect rate'],
                ['Storage', 'Capacity, class, and retention duration', 'Storing images in S3 or EBS volumes', 'Stopping an EC2 instance does NOT remove EBS storage charges'],
                ['Data Transfer', 'Volume & direction of data movement', 'Visitors downloading videos/images', 'Transfer IN from internet is generally free; transfer OUT may be charged'],
              ],
            },
          },
          {
            id: 'b-l5-2',
            blockType: 'callout',
            payload: {
              variant: 'warning',
              title: 'Additional Cost Dimensions Beyond the Big Three',
              text: 'Bills can also include API request counts (e.g., S3 GET/PUT), database read/write operations, snapshot storage, log ingestion, commercial OS licenses, and public IPv4 address usage.',
            },
          },
        ],
      },
      {
        id: 'sec-l5-tools',
        sectionKey: 'pricing-options-and-billing-tools',
        title: '2. Purchasing Options & AWS Cost Management Tools',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l5-3',
            blockType: 'table',
            provenance: 'reference_content',
            payload: {
              headers: ['AWS Tool', 'When to Use It', 'Question Answered'],
              rows: [
                ['AWS Pricing Calculator', 'Before deployment', 'What might this planned architecture cost per month?'],
                ['AWS Cost Explorer', 'During/after usage', 'Where did my AWS spend go across services and Regions?'],
                ['AWS Budgets', 'Ongoing governance', 'Notify me before spend crosses my threshold'],
              ],
            },
          },
          {
            id: 'b-l5-4',
            blockType: 'analogy',
            payload: {
              title: 'Relatable Analogy — Hotel Booking vs Annual Gym Plan',
              text: 'On-Demand is booking a hotel room for tonight with zero long-term commitment. Savings Plans / Reserved pricing is like an annual membership discount when you know you will use capacity steadily for 1 or 3 years. Spot Instances are like standby airline seats—much cheaper, but you can be bumped if a full-fare passenger needs the seat.',
            },
          },
        ],
      },
    ],
  },
];
