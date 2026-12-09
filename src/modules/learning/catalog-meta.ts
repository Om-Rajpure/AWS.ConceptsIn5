import type { CatalogConcept } from './catalog.types';
import { allCatalogConcepts } from './editorial-catalog';

export interface ConceptStudyMeta {
  estimatedMinutes: number;
  topicGroup: string;
  iconKey: 'cloud' | 'globe' | 'shield' | 'cpu' | 'hard-drive' | 'network' | 'wallet';
  diagramId?: string;
  flashcards: { id: string; front: string; back: string }[];
  checkpoint: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  useCases: string[];
  mistakes: string[];
}

const META_BY_SLUG: Record<string, ConceptStudyMeta> = {
  'traditional-vs-cloud-and-virtualization': {
    estimatedMinutes: 15,
    topicGroup: 'Cloud Fundamentals',
    iconKey: 'cloud',
    diagramId: 'traditional-vs-cloud',
    flashcards: [
      {
        id: 'tvc-1',
        front: 'What problem did physical on-premises servers create for startups?',
        back: 'High upfront CapEx, slow hardware procurement, wasted idle capacity, or outages during sudden traffic spikes.',
      },
      {
        id: 'tvc-2',
        front: 'Type 1 vs Type 2 Hypervisor?',
        back: 'Type 1 (Bare Metal, e.g., Nitro/KVM/ESXi) runs directly on physical hardware for production clouds; Type 2 runs atop a Host OS for local labs.',
      },
      {
        id: 'tvc-3',
        front: 'Does virtualization alone equal cloud computing?',
        back: 'No. Virtualization abstracts hardware into VMs; cloud adds on-demand self-service, elasticity, metering, and API-driven automation.',
      },
    ],
    checkpoint: {
      question: 'Which statement accurately distinguishes Type 1 hypervisors from Type 2 hypervisors?',
      options: [
        'Type 1 runs directly on physical server hardware without a full host OS underneath.',
        'Type 1 requires Windows or macOS desktop software first.',
        'Type 2 is exclusively used inside AWS production Availability Zones.',
        'Type 1 cannot share CPU or memory across guest VMs.',
      ],
      correctIndex: 0,
      explanation:
        'Bare-metal (Type 1) hypervisors sit directly on the hardware layer, avoiding desktop OS overhead and delivering higher performance and isolation.',
    },
    useCases: [
      'Running unpredictable seasonal retail workloads without buying peak servers year-round',
      'Consolidating dozens of isolated application servers onto virtual machines',
      'Spinning up temporary test and staging environments in minutes',
    ],
    mistakes: [
      'Confusing VirtualBox on a laptop (Type 2) with cloud elasticity',
      'Assuming AWS lets you share raw un-virtualized physical RAM casually without hypervisor isolation',
    ],
  },
  'cloud-fundamentals-and-service-models': {
    estimatedMinutes: 14,
    topicGroup: 'Cloud Fundamentals',
    iconKey: 'cloud',
    diagramId: 'cloud-service-models',
    flashcards: [
      {
        id: 'cfsm-1',
        front: 'IaaS vs PaaS vs SaaS example?',
        back: 'IaaS = Amazon EC2 (you manage OS + runtime), PaaS = Elastic Beanstalk (you focus on code), SaaS = hosted business apps (vendor runs everything).',
      },
      {
        id: 'cfsm-2',
        front: 'Scalability vs Elasticity?',
        back: 'Scalability is the architectural ability to grow; Elasticity is automatically expanding and shrinking capacity on demand as load fluctuates.',
      },
    ],
    checkpoint: {
      question: 'When a team wants control over OS patching, custom Linux kernels, and storage mounts, which cloud model fits best?',
      options: ['IaaS (Infrastructure as a Service)', 'SaaS (Software as a Service)', 'Edge Caching', 'Zero-Management Serverless'],
      correctIndex: 0,
      explanation: 'IaaS gives full control over guest OS, runtime, and storage while the cloud provider manages physical servers and facilities.',
    },
    useCases: [
      'Deploying custom Linux workloads via IaaS (EC2)',
      'Accelerating app delivery without patching OS packages via PaaS (Elastic Beanstalk)',
      'Connecting on-premises healthcare databases with burst AWS analytics (Hybrid Cloud)',
    ],
    mistakes: [
      'Thinking PaaS relieves you from writing secure application code or managing app data',
      'Mixing up Private Cloud vs Hybrid Cloud',
    ],
  },
  'aws-global-infrastructure': {
    estimatedMinutes: 16,
    topicGroup: 'Global Infrastructure',
    iconKey: 'globe',
    diagramId: 'aws-global-infrastructure',
    flashcards: [
      {
        id: 'agi-1',
        front: 'What is an AWS Region vs an Availability Zone?',
        back: 'A Region is a geographically isolated cluster of 3+ independent Availability Zones; each AZ contains one or more physically separated data centers with independent power/cooling/networking.',
      },
      {
        id: 'agi-2',
        front: 'Where do CloudFront Edge Locations live?',
        back: 'Edge Locations sit in major cities worldwide—even outside full AWS Regions—to cache content close to end users for low latency.',
      },
      {
        id: 'agi-3',
        front: 'Multi-AZ vs Multi-Region primary purpose?',
        back: 'Multi-AZ delivers high availability inside one Region against single facility failures; Multi-Region handles regional disasters and global low latency/compliance.',
      },
    ],
    checkpoint: {
      question: 'A company needs single-digit millisecond latency for users across India and Europe while keeping EU customer data inside Frankfurt. What should it combine?',
      options: [
        'Deploy EU data workloads in eu-central-1, India workloads in ap-south-1, and distribute static assets via CloudFront Edge Locations.',
        'Put every server in one Availability Zone in us-east-1.',
        'Use AWS Outposts for public mobile CDN traffic.',
        'Deploy all customer tables into a single Local Zone without backups.',
      ],
      correctIndex: 0,
      explanation:
        'Selecting Regions per compliance/proximity and pairing them with CloudFront Edge Locations meets both data residency and low-latency goals.',
    },
    useCases: [
      'Hosting stateful databases across multiple Availability Zones for automatic failover',
      'Caching video and static frontend bundles at global Edge Locations',
      'Running low-latency 5G mobile edge workloads on AWS Wavelength',
    ],
    mistakes: [
      'Treating a single Availability Zone as sufficient for production high availability',
      'Confusing an Edge Location (CDN/DNS POP) with a full Region capable of running RDS',
    ],
  },
  'aws-account-setup-and-free-tier': {
    estimatedMinutes: 12,
    topicGroup: 'Security & Identity',
    iconKey: 'shield',
    diagramId: 'iam-access-flow',
    flashcards: [
      {
        id: 'asf-1',
        front: 'What is the #1 rule after creating a new AWS account?',
        back: 'Enable MFA on the Root user immediately, lock away root credentials, and create an administrative IAM user or IAM Identity Center user for daily work.',
      },
      {
        id: 'asf-2',
        front: 'Why verify AWS Free Tier limits before launching resources?',
        back: 'Always verify regional pricing, hours/usage caps, and updated Free Tier plan rules; stopped vs terminated resources behave differently for billing.',
      },
    ],
    checkpoint: {
      question: 'Which identity should you avoid using for everyday AWS CLI commands and application deployments?',
      options: [
        'The AWS Account Root User',
        'A scoped IAM Role',
        'AWS CloudShell under an IAM admin user',
        'Temporary STS session credentials',
      ],
      correctIndex: 0,
      explanation:
        'The Root User holds unrestricted account authority including billing closure and cannot be restricted by IAM permission policies.',
    },
    useCases: [
      'Securing personal/sandbox AWS accounts from day one with MFA and Billing Alarms',
      'Testing safe zero-cost CLI inspection workflows via AWS CloudShell',
    ],
    mistakes: [
      'Creating long-term Root access keys and pasting them into code or notebooks',
      'Stopping an EC2 instance and assuming associated EBS volumes or Elastic IPs stop costing money',
    ],
  },
  'aws-iam-access-management': {
    estimatedMinutes: 18,
    topicGroup: 'Security & Identity',
    iconKey: 'shield',
    diagramId: 'iam-access-flow',
    flashcards: [
      {
        id: 'iam-1',
        front: 'Authentication vs Authorization in AWS IAM?',
        back: 'Authentication verifies WHO you are (password/MFA/access key); Authorization checks WHAT you are permitted to do (evaluating JSON IAM policies).',
      },
      {
        id: 'iam-2',
        front: 'What does Explicit Deny do in an IAM policy evaluation?',
        back: 'An explicit Deny ALWAYS overrides any Allow across identity, resource, or SCP policies.',
      },
      {
        id: 'iam-3',
        front: 'Why assign an IAM Role to EC2 instead of storing Access Keys on disk?',
        back: 'IAM Roles issue short-lived temporary credentials automatically rotated by STS—preventing leaked static secrets.',
      },
    ],
    checkpoint: {
      question: 'An IAM user belongs to Group A (has AmazonS3FullAccess) and Group B (has an explicit Deny on s3:DeleteObject). Can the user delete S3 objects?',
      options: [
        'No — Explicit Deny always overrides every Allow.',
        'Yes — Group A has FullAccess.',
        'Yes — if the user accesses S3 from AWS CLI instead of Console.',
        'Only if MFA is enabled.',
      ],
      correctIndex: 0,
      explanation:
        'AWS IAM evaluates policies conservatively: Default is implicit deny -> any Explicit Deny stops access -> otherwise any Allow permits access.',
    },
    useCases: [
      'Granting EC2 instances least-privilege access to read from one specific S3 bucket via an IAM Role',
      'Organizing developer, QA, and billing teams into IAM Groups instead of attaching inline policies per person',
    ],
    mistakes: [
      'Hardcoding AWS_SECRET_ACCESS_KEY inside source files or public GitHub repos',
      'Attaching AdministratorAccess to application service roles instead of least privilege',
    ],
  },
  'aws-pricing-and-billing-basics': {
    estimatedMinutes: 14,
    topicGroup: 'Billing & Pricing',
    iconKey: 'wallet',
    diagramId: 'traditional-vs-cloud',
    flashcards: [
      {
        id: 'apb-1',
        front: 'Data Transfer IN vs Data Transfer OUT on AWS?',
        back: 'Inbound data transfer from the internet into AWS is generally free ($0/GB); outbound data transfer to the internet is typically charged per GB.',
      },
      {
        id: 'apb-2',
        front: 'Pricing Calculator vs Cost Explorer vs AWS Budgets?',
        back: 'Pricing Calculator = estimate BEFORE deploying; Cost Explorer = analyze HISTORICAL spend; AWS Budgets = trigger threshold ALERTS.',
      },
    ],
    checkpoint: {
      question: 'Which purchasing option gives the steepest discount (up to ~90%) for fault-tolerant, interruptible batch jobs?',
      options: ['EC2 Spot Instances', 'On-Demand Instances', 'Dedicated Hosts', 'Pay-per-hour Standard'],
      correctIndex: 0,
      explanation:
        'Spot Instances utilize spare EC2 capacity at major discounts, provided the workload handles a 2-minute interruption notice cleanly.',
    },
    useCases: [
      'Estimating monthly infrastructure costs ahead of launch using AWS Pricing Calculator',
      'Setting an automatic $5 email/SNS budget alert for student practice accounts',
      'Locking in 1- or 3-year Compute Savings Plans for steady production baseline load',
    ],
    mistakes: [
      'Forgetting to count NAT Gateway, cross-AZ traffic, and outbound Internet egress in estimates',
      'Using Reserved Instances for unpredictable short-lived experiments instead of On-Demand/Spot',
    ],
  },
  'amazon-ec2': {
    estimatedMinutes: 16,
    topicGroup: 'Compute',
    iconKey: 'cpu',
    diagramId: 'elb-asg-flow',
    flashcards: [
      {
        id: 'ec2-1',
        front: 'EC2 Stopped vs Terminated state?',
        back: 'Stopped releases the instance compute charge while retaining attached EBS root data; Terminated permanently shuts down and deletes root volumes by default.',
      },
      {
        id: 'ec2-2',
        front: 'Security Group vs Network ACL?',
        back: 'Security Groups are stateful instance-level virtual firewalls supporting Allow rules only; NACLs are stateless subnet-level firewalls supporting Allow & Deny.',
      },
    ],
    checkpoint: {
      question: 'You have an instance running stateful Linux workloads that must never be interrupted mid-day, with predictable usage for 24 months. Best pricing fit?',
      options: [
        'Compute Savings Plan or Reserved Instance (1- or 3-year commitment)',
        'Spot Instances only',
        'Creating 10 unattached Elastic IPs',
        'Dedicated Physical Rack without billing alerts',
      ],
      correctIndex: 0,
      explanation:
        'Steady, non-interruptible multi-year workloads benefit directly from Savings Plans or Reserved Instances compared to On-Demand rates.',
    },
    useCases: [
      'Hosting custom web APIs, backend workers, and legacy Linux/Windows applications',
      'Combining On-Demand baseline capacity with Spot worker nodes for cost-efficient scaling',
    ],
    mistakes: [
      'Opening SSH (port 22) or RDP (port 3389) to 0.0.0.0/0 instead of your IP or SSM Session Manager',
      'Assuming a Public IPv4 without an Elastic IP remains fixed across stop/start cycles',
    ],
  },
  'amazon-ebs': {
    estimatedMinutes: 13,
    topicGroup: 'Storage',
    iconKey: 'hard-drive',
    diagramId: 'aws-global-infrastructure',
    flashcards: [
      {
        id: 'ebs-1',
        front: 'Can an EBS volume attach to EC2 instances in a different Availability Zone?',
        back: 'No — EBS volumes are Availability Zone-locked. To move across AZs or Regions, create an EBS Snapshot (stored durably in S3 behind the scenes) and create a new volume.',
      },
    ],
    checkpoint: {
      question: 'Why must an EC2 instance and its primary Amazon EBS gp3 volume reside in the exact same Availability Zone?',
      options: [
        'EBS volumes are AZ-scoped network block storage for low-latency attachment within one AZ.',
        'AWS charges extra if they share an AZ.',
        'EBS is identical to Amazon S3 multi-region buckets.',
        'IAM restricts EBS to one Region globally.',
      ],
      correctIndex: 0,
      explanation:
        'EBS acts like a high-speed virtual hard drive tied to a specific Availability Zone; Snapshots enable cross-AZ or cross-Region portability.',
    },
    useCases: [
      'Persistent boot and database block volumes attached to EC2 instances',
      'Point-in-time incremental EBS Snapshots for backup and disaster recovery',
    ],
    mistakes: [
      'Assuming deleting an EC2 instance deletes manually attached extra data volumes unless DeleteOnTermination is checked',
      'Confusing ephemeral Instance Store with durable Amazon EBS',
    ],
  },
  'amazon-machine-images': {
    estimatedMinutes: 12,
    topicGroup: 'Compute',
    iconKey: 'cpu',
    diagramId: 'elb-asg-flow',
    flashcards: [
      {
        id: 'ami-1',
        front: 'What is inside an Amazon Machine Image (AMI)?',
        back: 'Root volume snapshot(s) with OS & pre-installed software, launch permissions, and block device mapping to launch identical EC2 instances rapidly.',
      },
    ],
    checkpoint: {
      question: 'Which AWS artifact makes Auto Scaling able to launch identical pre-configured EC2 web servers in seconds?',
      options: ['A Golden Amazon Machine Image (AMI) referenced in a Launch Template', 'An AWS Budgets threshold', 'A CloudFront Edge TTL rule', 'An IAM Password Policy'],
      correctIndex: 0,
      explanation:
        'Baking dependencies into an AMI and referencing it from a Launch Template avoids slow post-boot installs and speeds up Auto Scaling.',
    },
    useCases: [
      'Creating hardened Golden AMIs with EC2 Image Builder pipelines',
      'Copying custom AMIs across AWS Regions for multi-region disaster recovery',
    ],
    mistakes: [
      'Baking hardcoded secrets or temporary credentials directly inside a shared AMI',
    ],
  },
  'elb-and-auto-scaling': {
    estimatedMinutes: 16,
    topicGroup: 'Networking & Scaling',
    iconKey: 'network',
    diagramId: 'elb-asg-flow',
    flashcards: [
      {
        id: 'elbasg-1',
        front: 'How do Application Load Balancer (ALB) and Auto Scaling Group (ASG) complement each other?',
        back: 'ALB distributes incoming HTTP/HTTPS traffic across healthy instances in multiple AZs; ASG automatically adds/removes EC2 capacity and replaces failed targets.',
      },
      {
        id: 'elbasg-2',
        front: 'ALB vs NLB?',
        back: 'ALB operates at Layer 7 (HTTP/HTTPS host & path routing); NLB operates at Layer 4 (TCP/UDP, ultra-low latency, static IPs).',
      },
    ],
    checkpoint: {
      question: 'Your web app receives sudden flash-sale spikes every Friday evening and drops near zero overnight. What architecture handles traffic smoothly while controlling spend?',
      options: [
        'Application Load Balancer + Multi-AZ EC2 Auto Scaling Group with target tracking',
        'One oversized On-Demand EC2 instance running 24/7',
        'Disabling health checks and relying on manual SSH launches',
        'Putting users directly on root credentials',
      ],
      correctIndex: 0,
      explanation:
        'ALB + ASG pairs elastic horizontal scaling with automated health checks and even multi-AZ traffic distribution.',
    },
    useCases: [
      'Zero-downtime rolling updates and automatic unhealthy instance replacement',
      'Path-based microservice routing (`/api/*` vs `/static/*`) on one ALB',
    ],
    mistakes: [
      'Deploying Auto Scaling inside a single Availability Zone instead of spanning multiple AZs',
    ],
  },
};

export function getConceptStudyMeta(concept: CatalogConcept): ConceptStudyMeta {
  return (
    META_BY_SLUG[concept.slug] ?? {
      estimatedMinutes: 12,
      topicGroup: concept.category || 'Cloud Fundamentals',
      iconKey: 'cloud',
      flashcards: [
        {
          id: `${concept.slug}-fc-1`,
          front: `Key takeaway for ${concept.title}?`,
          back: concept.revisionSummary || concept.shortDescription,
        },
      ],
      checkpoint: {
        question: `Which description best summarizes ${concept.title}?`,
        options: [
          concept.shortDescription,
          'A physical hardware cable installed manually inside customer offices.',
          'An unrestricted root account sharing workflow.',
          'A billing penalty triggered on inbound data.',
        ],
        correctIndex: 0,
        explanation: concept.shortDescription,
      },
      useCases: ['Applying AWS well-architected best practices for beginner workloads'],
      mistakes: ['Treating starter drafts as final without official documentation checks'],
    }
  );
}

export interface CategoryOverviewGroup {
  name: string;
  description: string;
  iconKey: ConceptStudyMeta['iconKey'];
  concepts: CatalogConcept[];
}

export function buildCategoryGroups(): CategoryOverviewGroup[] {
  const map = new Map<string, CatalogConcept[]>();
  for (const concept of allCatalogConcepts) {
    const meta = getConceptStudyMeta(concept);
    const list = map.get(meta.topicGroup) ?? [];
    list.push(concept);
    map.set(meta.topicGroup, list);
  }

  const descriptions: Record<string, { desc: string; iconKey: ConceptStudyMeta['iconKey'] }> = {
    'Cloud Fundamentals': {
      desc: 'Traditional vs elastic cloud computing, hypervisors, IaaS/PaaS/SaaS, and deployment models.',
      iconKey: 'cloud',
    },
    'Global Infrastructure': {
      desc: 'Regions, Availability Zones, CloudFront Edge Locations, Local Zones, and Multi-AZ resilience.',
      iconKey: 'globe',
    },
    'Security & Identity': {
      desc: 'Root MFA hardening, AWS Free Tier safety, IAM users, groups, roles, policies, and CLI/CloudShell.',
      iconKey: 'shield',
    },
    Compute: {
      desc: 'Amazon EC2 instances, security groups, purchasing options, and golden Amazon Machine Images.',
      iconKey: 'cpu',
    },
    Storage: {
      desc: 'Amazon EBS persistent block volumes, performance families, and incremental Snapshot backups.',
      iconKey: 'hard-drive',
    },
    'Networking & Scaling': {
      desc: 'Application Load Balancing, Layer-7 routing, health checks, and Elastic Auto Scaling Groups.',
      iconKey: 'network',
    },
    'Billing & Pricing': {
      desc: 'Cost drivers, inbound vs outbound data transfer, Savings Plans, Pricing Calculator, and Budgets.',
      iconKey: 'wallet',
    },
  };

  return Array.from(map.entries()).map(([name, concepts]) => ({
    name,
    description:
      descriptions[name]?.desc ?? `Explore ${concepts.length} structured AWS concepts in ${name}.`,
    iconKey: descriptions[name]?.iconKey ?? 'cloud',
    concepts,
  }));
}
