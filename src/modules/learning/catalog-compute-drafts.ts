import type { CatalogConcept } from './catalog.types';

/**
 * Structured Editorial Drafts for Lectures 09–12.
 * Kept explicitly marked as `editorial_draft` so unreviewed items are transparent
 * and never presented as finalized published curriculum without your sign-off.
 */
export const computeDraftConcepts: CatalogConcept[] = [
  {
    id: '11111111-1111-4111-8111-000000000007',
    slug: 'amazon-ec2',
    title: 'Amazon EC2 (Elastic Compute Cloud)',
    conceptType: 'service',
    category: 'Compute',
    difficulty: 'beginner',
    readiness: 'editorial_draft',
    sourceLectures: 'Lecture 09',
    domainSlug: 'cloud-technology-and-services',
    topicSlug: 'ec2-ebs-ami-elb-asg',
    shortDescription:
      'Resizable virtual servers in AWS: SSH & Instance Connect access, stop/reboot/terminate lifecycle, instance families, purchasing options, and Security Groups.',
    understandIntro:
      'Editorial Draft — Organized from Lecture 09 notes. Covers how EC2 provides virtual compute capacity inside a VPC subnet, how to connect securely, and how to pick instance families and purchasing options.',
    revisionSummary:
      'EC2 = IaaS virtual servers. Connect via EC2 Instance Connect, SSH (TCP 22 + .pem key), or SSM Session Manager (no inbound port 22). Stop preserves EBS-backed instance for restart; Terminate deletes instance (check DeleteOnTermination). Security Groups are stateful virtual firewalls.',
    keywords: [
      'Amazon EC2',
      'EC2 Instance Connect',
      'SSH (Port 22)',
      'Stop vs Reboot vs Terminate',
      'Instance Families',
      'Security Group (Stateful)',
      'On-Demand / RI / Savings Plans / Spot / Dedicated',
    ],
    memoryTricks: [
      'AMI = starting blueprint. EBS = attached disk. Security Group = firewall. Key pair = login credential.',
      'Zonal RI can reserve capacity; Regional RI & Savings Plans are billing discounts.',
    ],
    scenarioClues: [
      {
        clue: 'Large in-memory Redis/SAP HANA cache',
        answer: 'Memory Optimized EC2 family',
      },
      {
        clue: 'Physical server control for BYOL per-socket/core licensing',
        answer: 'Dedicated Hosts',
      },
    ],
    correctionsLog: [
      {
        originalIssue: 'Tutorial console screenshot showed SSH port 22 open to 0.0.0.0/0.',
        correction:
          'Flagged as unsafe for production; restrict SSH to trusted IP CIDR or use AWS Systems Manager Session Manager.',
        source: 'Lecture 09 security clarification',
      },
      {
        originalIssue: 'Tutorial diagram grouped AMI/key pair visually near subnet layers.',
        correction:
          'Clarified that VPCs are regional, subnets belong to one AZ, while AMIs and key pairs are launch/auth resources rather than network layers.',
        source: 'Lecture 09 architecture clarification',
      },
    ],
    verificationPending: [
      'Verify current Free Tier eligible EC2 instance types in ap-south-1 before publishing lab steps.',
      'Confirm Windows PowerShell OpenSSH vs Linux chmod 400 guidance and lab cleanup steps.',
    ],
    relatedSlugs: ['amazon-ebs', 'amazon-machine-images', 'elb-and-auto-scaling'],
    references: [
      {
        label: 'Lecture 09 Editorial Reference Notes (Draft)',
        type: 'Reference-derived',
        note: 'EC2 lifecycle, families, purchasing options, SSH, and basic architecture.',
      },
    ],
    sections: [
      {
        id: 'sec-l9-overview',
        sectionKey: 'ec2-draft-overview',
        title: '1. EC2 Core Concepts & Lifecycle (Draft Outline)',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l9-1',
            blockType: 'callout',
            payload: {
              variant: 'warning',
              title: 'Editorial Draft — Pending Review Before Publication',
              text: 'This concept has been organized from Lecture 09 notes and verified for conceptual accuracy, but remains in Editorial Draft status pending final review of lab Free Tier instance types.',
            },
          },
          {
            id: 'b-l9-2',
            blockType: 'table',
            provenance: 'reference_content',
            payload: {
              headers: ['Action', 'Compute Billing', 'EBS Volumes', 'Reversible?'],
              rows: [
                ['Stop', 'Instance compute charges pause (EBS-backed)', 'Remain attached; storage billed', 'Yes — start again'],
                ['Reboot', 'Continues running', 'Remain attached', 'Yes — OS restarts'],
                ['Terminate', 'Instance deleted', 'Follows DeleteOnTermination setting per volume', 'No — permanent deletion'],
              ],
            },
          },
          {
            id: 'b-l9-3',
            blockType: 'table',
            provenance: 'reference_content',
            payload: {
              headers: ['Purchasing Option', 'Commitment', 'Capacity / Interruption Note'],
              rows: [
                ['On-Demand', 'None', 'Highest flexibility for short/unpredictable workloads'],
                ['Reserved Instances', '1 or 3 years (instance attributes)', 'Zonal RI reserves capacity; Regional RI is billing discount'],
                ['Savings Plans', '1 or 3 years ($/hour compute spend)', 'Flexible across families/services (Compute SP); pricing discount only'],
                ['Spot Instances', 'None (spare capacity)', 'Deep discount, but AWS can reclaim with short notice'],
                ['Dedicated Hosts / Instances', 'Single-tenant hardware', 'Hosts give physical socket/core visibility for BYOL licensing'],
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: '11111111-1111-4111-8111-000000000008',
    slug: 'amazon-ebs',
    title: 'Amazon EBS (Elastic Block Store)',
    conceptType: 'service',
    category: 'Storage',
    difficulty: 'beginner',
    readiness: 'editorial_draft',
    sourceLectures: 'Lecture 10',
    domainSlug: 'cloud-technology-and-services',
    topicSlug: 'ec2-ebs-ami-elb-asg',
    shortDescription:
      'Persistent AZ-scoped block storage for EC2: volume types (gp3, io2, st1, sc1), snapshots, AES-256 + KMS encryption, Data Lifecycle Manager, and Recycle Bin.',
    understandIntro:
      'Editorial Draft — Organized from Lecture 10 notes and verified against AWS EBS volume documentation. Explains persistent block storage, AZ boundaries, snapshots, encryption, DLM, and Recycle Bin.',
    revisionSummary:
      'EBS = virtual hard drive for EC2, locked to ONE Availability Zone. Move across AZs via Snapshot -> new volume in target AZ. Copy snapshots across Regions for DR. gp3 = latest balanced SSD (3,000 IOPS baseline); io2 = high IOPS mission-critical; st1/sc1 = HDD (non-boot). Encrypted via AES-256 + AWS KMS data keys. DLM automates lifecycle; Recycle Bin recovers accidental snapshot/AMI deletions.',
    keywords: [
      'Amazon EBS',
      'AZ-Specific Volume',
      'Delete on Termination',
      'gp3 / io2 / st1 / sc1',
      'EBS Snapshot',
      'AES-256 & AWS KMS',
      'Amazon DLM',
      'EBS Recycle Bin',
    ],
    memoryTricks: [
      'Snapshot = backup. DLM = automate backup schedule/retention. Recycle Bin = safety net after accidental delete.',
      'Detach keeps the volume and data; Delete destroys the volume.',
    ],
    scenarioClues: [
      {
        clue: 'Attach existing EBS data to an EC2 instance in another Availability Zone',
        answer: 'Take an EBS Snapshot, then create a new volume in the target AZ',
      },
      {
        clue: 'Automate daily EBS snapshots for volumes tagged ENV=PROD',
        answer: 'Amazon Data Lifecycle Manager (DLM)',
      },
    ],
    correctionsLog: [
      {
        originalIssue: 'Tutorial stated EBS persists even if an instance is terminated.',
        correction:
          'Clarified that attached volumes follow each volume’s DeleteOnTermination flag (typically true on root volumes, false on added data volumes).',
        source: 'Lecture 10 accuracy clarification',
      },
      {
        originalIssue: 'EBS built-in AZ replication could be mistaken for a backup.',
        correction:
          'AZ replication protects against hardware failure, NOT accidental file deletion or OS corruption—EBS Snapshots are still required.',
        source: 'Lecture 10 accuracy clarification',
      },
    ],
    verificationPending: [
      'Final editorial sign-off on OS-level filesystem resize notes (lsblk / growpart / resize2fs) before publishing lab.',
    ],
    relatedSlugs: ['amazon-ec2', 'amazon-machine-images'],
    references: [
      {
        label: 'Lecture 10 Editorial Reference Notes (Draft)',
        type: 'Reference-derived',
        note: 'EBS volumes, snapshots, KMS encryption, DLM, and Recycle Bin.',
      },
      {
        label: 'Amazon EBS Volume Types Documentation',
        type: 'Official verification',
        url: 'https://docs.aws.amazon.com/ebs/latest/userguide/ebs-volume-types.html',
        note: 'Verified gp3 baseline (3,000 IOPS, 125 MB/s), io2, st1, and sc1 specs.',
      },
    ],
    sections: [
      {
        id: 'sec-l10-draft',
        sectionKey: 'ebs-draft-summary',
        title: '1. EBS Volume Families & Snapshot Lifecycle (Draft Outline)',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l10-1',
            blockType: 'callout',
            payload: {
              variant: 'warning',
              title: 'Editorial Draft — Pending Review Before Publication',
              text: 'Volume specifications below were verified against official AWS EBS documentation, and the full lesson awaits final editorial sign-off.',
            },
          },
          {
            id: 'b-l10-2',
            blockType: 'table',
            provenance: 'additional_knowledge',
            payload: {
              headers: ['Volume Type', 'Media', 'Best-Fit Workload', 'Bootable?'],
              rows: [
                ['gp3', 'General Purpose SSD', 'Boot volumes, medium DBs, balanced workloads (3,000 IOPS baseline)', 'Yes'],
                ['io2 / io2 Block Express', 'Provisioned IOPS SSD', 'Mission-critical low-latency databases requiring high IOPS', 'Yes'],
                ['st1', 'Throughput Optimized HDD', 'Frequently accessed big data, Kafka, log processing', 'No'],
                ['sc1', 'Cold HDD', 'Lowest-cost infrequent sequential access data', 'No'],
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: '11111111-1111-4111-8111-000000000009',
    slug: 'amazon-machine-images',
    title: 'Amazon Machine Images (AMI) & EC2 Image Builder',
    conceptType: 'concept',
    category: 'Compute',
    difficulty: 'beginner',
    readiness: 'editorial_draft',
    sourceLectures: 'Lecture 11',
    domainSlug: 'cloud-technology-and-services',
    topicSlug: 'ec2-ebs-ami-elb-asg',
    shortDescription:
      'Reusable EC2 machine images vs Launch Templates vs EBS Snapshots, Public/Private/Marketplace AMIs, image hardening safety, and EC2 Image Builder pipelines.',
    understandIntro:
      'Editorial Draft — Organized from Lecture 11 notes. Explains how AMIs standardize OS and software baselines, how they differ from Launch Templates and EBS Snapshots, and how EC2 Image Builder automates Golden Image pipelines.',
    revisionSummary:
      'AMI = preconfigured EC2 machine image (OS + software + EBS snapshot mappings). Launch Template = reusable EC2 launch parameters (instance type, subnet, security group, AMI ID). Image Builder = automated build -> test -> distribute pipeline (no extra service fee; underlying EC2/EBS/S3 resources billed).',
    keywords: [
      'AMI',
      'Custom AMI',
      'Launch Template',
      'Golden Image',
      'EC2 Image Builder',
      'AWS Marketplace AMI',
    ],
    memoryTricks: [
      'AMI = machine image. Launch Template = launch settings. Snapshot = single EBS volume backup. Image Builder = automated image factory.',
    ],
    scenarioClues: [
      {
        clue: 'Automate monthly OS patching, validation testing, and multi-Region distribution of EC2 images',
        answer: 'EC2 Image Builder pipeline',
      },
      {
        clue: 'Save instance type, key pair, and subnet settings for repeated Auto Scaling launches',
        answer: 'EC2 Launch Template',
      },
    ],
    correctionsLog: [
      {
        originalIssue: 'Tutorial cleanup script ran blanket rm -rf on ~/.ssh/authorized_keys, /var/log/*, and /etc/nginx/nginx.conf.',
        correction:
          'Flagged with explicit destructive-command warning: blind execution can lock out access, delete audit trails, or break web-server configuration.',
        source: 'Lecture 11 safety clarification',
      },
    ],
    verificationPending: [
      'Review Image Builder pipeline lab prerequisites and deregistration/snapshot cleanup checklist before publishing.',
    ],
    relatedSlugs: ['amazon-ec2', 'amazon-ebs', 'elb-and-auto-scaling'],
    references: [
      {
        label: 'Lecture 11 Editorial Reference Notes (Draft)',
        type: 'Reference-derived',
        note: 'AMI types, Launch Templates, Image Builder, and Golden Image workflow.',
      },
    ],
    sections: [
      {
        id: 'sec-l11-draft',
        sectionKey: 'ami-comparisons-draft',
        title: '1. AMI vs Launch Template vs EBS Snapshot (Draft Outline)',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l11-1',
            blockType: 'callout',
            payload: {
              variant: 'warning',
              title: 'Editorial Draft — Pending Review Before Publication',
              text: 'Structured from Lecture 11 notes; awaiting final editorial sign-off before publishing.',
            },
          },
          {
            id: 'b-l11-2',
            blockType: 'table',
            provenance: 'reference_content',
            payload: {
              headers: ['Resource', 'What It Stores', 'When Used'],
              rows: [
                ['AMI', 'OS, software, and storage snapshot mappings', 'Bootstrapping new identical EC2 instances'],
                ['Launch Template', 'Versioned launch parameters (AMI ID, instance type, SG, subnet)', 'Repeatable launches and Auto Scaling Groups'],
                ['EBS Snapshot', 'Point-in-time backup of a single EBS volume', 'Volume backup, AZ copy, and regional DR'],
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: '11111111-1111-4111-8111-000000000010',
    slug: 'elb-and-auto-scaling',
    title: 'Elastic Load Balancing (ELB) & EC2 Auto Scaling Groups',
    conceptType: 'service',
    category: 'Networking & Scaling',
    difficulty: 'beginner',
    readiness: 'editorial_draft',
    sourceLectures: 'Lecture 12',
    domainSlug: 'cloud-technology-and-services',
    topicSlug: 'ec2-ebs-ami-elb-asg',
    shortDescription:
      'Distribute traffic across healthy targets with ALB/NLB/GWLB, automatically scale EC2 fleets with Auto Scaling Groups, and protect in-flight requests via deregistration delay.',
    understandIntro:
      'Editorial Draft — Organized from Lecture 12 notes. Demonstrates how Elastic Load Balancing and Auto Scaling Groups work together to provide high availability, horizontal scaling, and graceful instance replacement.',
    revisionSummary:
      'ELB distributes traffic (ALB = Layer 7 HTTP/HTTPS; NLB = Layer 4 TCP/UDP low latency; GWLB = Layer 3 virtual firewall/appliances). ASG adds/removes EC2 instances (Min <= Desired <= Max) using Launch Templates and Scaling Policies (e.g., Target Tracking). Deregistration delay (connection draining) lets in-flight requests finish before termination.',
    keywords: [
      'Elastic Load Balancing',
      'ALB / NLB / GWLB',
      'Target Group & Listener',
      'Auto Scaling Group (ASG)',
      'Min / Desired / Max Capacity',
      'Target Tracking',
      'Instance Warmup',
      'Deregistration Delay (Connection Draining)',
    ],
    memoryTricks: [
      'ELB routes traffic; ASG changes EC2 count. Neither replaces the other.',
      'MIN = floor, DESIRED = current target, MAX = ceiling.',
    ],
    scenarioClues: [
      {
        clue: 'Route HTTP/HTTPS web requests by URL path or hostname across healthy EC2 targets',
        answer: 'Application Load Balancer (ALB)',
      },
      {
        clue: 'Handle millions of ultra-low-latency TCP/UDP connections',
        answer: 'Network Load Balancer (NLB)',
      },
      {
        clue: 'Allow active checkout requests to complete when an ASG scales in an instance',
        answer: 'Deregistration delay (connection draining)',
      },
    ],
    correctionsLog: [
      {
        originalIssue: 'Attaching an ALB target group to an ASG can mislead learners into assuming ELB health checks trigger replacement automatically.',
        correction:
          'Clarified from AWS Auto Scaling docs: EC2 health checks are default; you must explicitly enable ELB health checks on the ASG for target health failures to trigger instance replacement.',
        source: 'Lecture 12 official documentation verification',
      },
      {
        originalIssue: 'Tutorial used older "Connection Draining" terminology alongside modern Target Groups.',
        correction:
          'Clarified that modern ALB/NLB documentation uses "Deregistration Delay" for the same graceful draining concept.',
        source: 'Lecture 12 terminology clarification',
      },
    ],
    verificationPending: [
      'Final editorial sign-off on ALB + ASG guided lab cleanup checklist and target-tracking example notes.',
    ],
    relatedSlugs: ['amazon-ec2', 'amazon-machine-images', 'aws-global-infrastructure'],
    references: [
      {
        label: 'Lecture 12 Editorial Reference Notes (Draft)',
        type: 'Reference-derived',
        note: 'ALB/NLB/GWLB, Target Groups, ASG capacity & policies, and Deregistration Delay.',
      },
    ],
    sections: [
      {
        id: 'sec-l12-interactive',
        sectionKey: 'elb-asg-interactive-flow',
        title: '1. How ELB & Auto Scaling Work Together (Draft Preview)',
        modeVisibility: 'both',
        blocks: [
          {
            id: 'b-l12-1',
            blockType: 'callout',
            payload: {
              variant: 'warning',
              title: 'Editorial Draft — Pending Review Before Publication',
              text: 'Core ELB/ASG architecture and health-check nuances are verified; full step-by-step lab awaits final editorial review.',
            },
          },
          {
            id: 'b-l12-2',
            blockType: 'diagram',
            payload: {
              diagramId: 'elb-asg-flow',
              title: 'Interactive Simulation: ALB + Multi-AZ Auto Scaling Group',
              caption:
                'Simulate a traffic spike or fail Instance 1’s health check to observe scaling and graceful draining.',
            },
          },
          {
            id: 'b-l12-3',
            blockType: 'analogy',
            payload: {
              title: 'Relatable Analogy — Supermarket Billing Counters & Floor Manager',
              text: 'At a busy supermarket, a host at the front directs shoppers only to open, working billing counters (the Load Balancer + Health Checks). When the queue grows long, the floor manager opens extra counters—and closes idle ones when the rush passes (the Auto Scaling Group).',
            },
          },
        ],
      },
    ],
  },
];
