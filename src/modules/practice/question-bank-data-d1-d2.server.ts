import type { PracticeDifficulty, PracticeQuestionType } from './practice.types';

export interface ServerQuestionOption {
  id: string;
  key: 'A' | 'B' | 'C' | 'D' | 'E';
  text: string;
  isCorrect: boolean;
  optionExplanation: string;
  sortOrder: number;
}

export interface ServerQuestionRecord {
  questionId: string;
  questionVersionId: string;
  versionNumber: number;
  questionCode: string;
  questionType: PracticeQuestionType;
  stem: string;
  scenarioContext: string | null;
  difficulty: PracticeDifficulty;
  pathSlug: string;
  domainSlug: string;
  domainTitle: string;
  topicSlug: string;
  topicTitle: string;
  conceptSlug: string;
  examDomainTag: string;
  explanation: string;
  sourceNote: string;
  editorialStatus: 'reviewed_ready' | 'needs_aws_verification';
  verificationNote: string | null;
  isOriginalPractice: true;
  options: ServerQuestionOption[];
}

function qId(num: number): string {
  return `55555555-0000-4000-8000-${String(num).padStart(12, '0')}`;
}

function qVerId(num: number, version = 1): string {
  return `55555555-${String(version).padStart(4, '0')}-4000-8000-${String(num).padStart(12, '0')}`;
}

function optId(qNum: number, optIdx: number): string {
  return `66666666-${String(qNum).padStart(4, '0')}-4000-8000-${String(optIdx).padStart(12, '0')}`;
}

export { qId, qVerId, optId };

export const domain1And2Questions: ServerQuestionRecord[] = [
  // =========================================================
  // DOMAIN 1: CLOUD CONCEPTS (8 questions — 24.2% of 33)
  // =========================================================
  {
    questionId: qId(1),
    questionVersionId: qVerId(1),
    versionNumber: 1,
    questionCode: 'CLF-D1-01',
    questionType: 'mcq_single',
    stem: 'An e-commerce startup expects traffic to jump 6x during a three-day seasonal sale and return to normal afterward. Which cloud capacity problem did buying fixed on-premises servers for that peak create during the other 362 days of the year?',
    scenarioContext: 'Comparing traditional upfront server sizing against elastic cloud capacity.',
    difficulty: 'easy',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-concepts',
    domainTitle: 'Domain 1 — Cloud Concepts',
    topicSlug: 'cloud-computing-foundations',
    topicTitle: 'Cloud Computing Foundations, Virtualization & Models (Lectures 1–4)',
    conceptSlug: 'traditional-vs-cloud-and-virtualization',
    examDomainTag: 'D1: Benefits of AWS Cloud',
    explanation:
      'Buying fixed physical hardware sized for an annual peak leaves most of that CPU, RAM, and rack power sitting idle during normal days—this is over-provisioning. Cloud elasticity lets capacity scale up for the sale and shrink afterward.',
    sourceNote: 'Original ConceptsIn5 scenario based on Lecture 01 capacity concepts.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(1, 1),
        key: 'A',
        text: 'Over-provisioning, leading to paid idle hardware during low-traffic periods',
        isCorrect: true,
        optionExplanation:
          'Correct: purchasing peak capacity permanently results in paying for unused capacity on normal days.',
        sortOrder: 0,
      },
      {
        id: optId(1, 2),
        key: 'B',
        text: 'Under-provisioning, because servers run too slowly on normal days',
        isCorrect: false,
        optionExplanation:
          'Incorrect: under-provisioning means lacking enough capacity during peak demand, causing outages or slowdowns.',
        sortOrder: 1,
      },
      {
        id: optId(1, 3),
        key: 'C',
        text: 'Dedicated hosting isolation, because hardware is shared globally',
        isCorrect: false,
        optionExplanation:
          'Incorrect: dedicated vs shared tenancy is a hardware isolation choice, not an idle-capacity sizing mistake.',
        sortOrder: 2,
      },
      {
        id: optId(1, 4),
        key: 'D',
        text: 'Horizontal connection draining across multiple Regions',
        isCorrect: false,
        optionExplanation:
          'Incorrect: connection draining/deregistration delay applies to load balancers removing targets gracefully.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(2),
    questionVersionId: qVerId(2),
    versionNumber: 1,
    questionCode: 'CLF-D1-02',
    questionType: 'mcq_single',
    stem: 'Which statement accurately distinguishes a Type 1 (bare-metal) hypervisor from a Type 2 (hosted) hypervisor?',
    scenarioContext: 'Virtualization architecture in cloud data centers vs developer laptops.',
    difficulty: 'medium',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-concepts',
    domainTitle: 'Domain 1 — Cloud Concepts',
    topicSlug: 'cloud-computing-foundations',
    topicTitle: 'Cloud Computing Foundations, Virtualization & Models (Lectures 1–4)',
    conceptSlug: 'traditional-vs-cloud-and-virtualization',
    examDomainTag: 'D1: Cloud Architecture & Virtualization',
    explanation:
      'A Type 1 hypervisor runs directly on physical server hardware with no general-purpose host OS in between, giving data-center efficiency and low overhead. A Type 2 hypervisor runs as an application on top of an existing Host OS (such as Windows or macOS).',
    sourceNote: 'Original ConceptsIn5 question based on Lecture 02 virtualization notes.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(2, 1),
        key: 'A',
        text: 'Type 1 runs directly on physical hardware; Type 2 runs on top of an existing Host OS',
        isCorrect: true,
        optionExplanation:
          'Correct: bare-metal hypervisors manage hardware directly, whereas hosted hypervisors sit above a host OS.',
        sortOrder: 0,
      },
      {
        id: optId(2, 2),
        key: 'B',
        text: 'Type 1 requires a desktop OS like Windows first; Type 2 boots directly onto bare metal',
        isCorrect: false,
        optionExplanation: 'Incorrect: this reverses Type 1 and Type 2.',
        sortOrder: 1,
      },
      {
        id: optId(2, 3),
        key: 'C',
        text: 'Type 1 only supports Linux guests, while Type 2 only supports Windows guests',
        isCorrect: false,
        optionExplanation:
          'Incorrect: hypervisors can run various supported Guest OS environments regardless of Type 1 vs Type 2.',
        sortOrder: 2,
      },
      {
        id: optId(2, 4),
        key: 'D',
        text: 'Type 1 replaces backups completely by taking automatic VM snapshots',
        isCorrect: false,
        optionExplanation:
          'Incorrect: VM snapshots provide rollback points but are not a substitute for independent backups.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(3),
    questionVersionId: qVerId(3),
    versionNumber: 1,
    questionCode: 'CLF-D1-03',
    questionType: 'msq_multiple',
    stem: 'Which TWO scenarios best match Infrastructure as a Service (IaaS) and Software as a Service (SaaS) respectively? (Select TWO.)',
    scenarioContext: 'Classifying workloads by who manages hardware, OS/runtime, and application software.',
    difficulty: 'medium',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-concepts',
    domainTitle: 'Domain 1 — Cloud Concepts',
    topicSlug: 'cloud-computing-foundations',
    topicTitle: 'Cloud Computing Foundations, Virtualization & Models (Lectures 1–4)',
    conceptSlug: 'cloud-fundamentals-and-service-models',
    examDomainTag: 'D1: Cloud Service Models',
    explanation:
      'Renting virtual compute, storage, and networking while managing your own guest OS and software is IaaS (e.g., Amazon EC2). Using a complete browser-delivered application where the vendor manages hardware, OS, runtime, and app updates is SaaS (e.g., cloud CRM or email).',
    sourceNote: 'Original ConceptsIn5 MSQ based on Lecture 03 IaaS/PaaS/SaaS concepts.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(3, 1),
        key: 'A',
        text: 'IaaS: Provisioning Amazon EC2 virtual servers where the customer manages the OS patches and web server software',
        isCorrect: true,
        optionExplanation:
          'Correct: EC2 is classic IaaS—AWS operates the physical host and virtualization, while the customer controls the OS and application stack.',
        sortOrder: 0,
      },
      {
        id: optId(3, 2),
        key: 'B',
        text: 'SaaS: Employees signing in via browser to a vendor-managed email and calendar suite with no server management',
        isCorrect: true,
        optionExplanation:
          'Correct: end-user software consumed directly without managing servers or runtime represents SaaS.',
        sortOrder: 1,
      },
      {
        id: optId(3, 3),
        key: 'C',
        text: 'IaaS: Uploading application code to a managed runtime platform without patching the underlying OS',
        isCorrect: false,
        optionExplanation:
          'Incorrect: abstracting OS management so developers deploy code directly describes PaaS, not IaaS.',
        sortOrder: 2,
      },
      {
        id: optId(3, 4),
        key: 'D',
        text: 'SaaS: Purchasing physical server racks and cooling equipment for a private basement server room',
        isCorrect: false,
        optionExplanation:
          'Incorrect: owning and operating local physical hardware is traditional on-premises computing, not SaaS.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(4),
    questionVersionId: qVerId(4),
    versionNumber: 1,
    questionCode: 'CLF-D1-04',
    questionType: 'mcq_single',
    stem: 'A hospital must keep sensitive patient diagnostic hardware inside its own on-premises data center for regulatory control, while bursting non-sensitive analytics workloads into AWS over an encrypted VPN. Which deployment model does this describe?',
    scenarioContext: null,
    difficulty: 'easy',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-concepts',
    domainTitle: 'Domain 1 — Cloud Concepts',
    topicSlug: 'cloud-computing-foundations',
    topicTitle: 'Cloud Computing Foundations, Virtualization & Models (Lectures 1–4)',
    conceptSlug: 'cloud-fundamentals-and-service-models',
    examDomainTag: 'D1: Cloud Deployment Models',
    explanation:
      'Connecting private on-premises infrastructure with public cloud services such as AWS into a unified operating environment is the Hybrid Cloud deployment model.',
    sourceNote: 'Original ConceptsIn5 scenario based on Lecture 04 deployment models.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(4, 1),
        key: 'A',
        text: 'Hybrid Cloud',
        isCorrect: true,
        optionExplanation:
          'Correct: Hybrid Cloud combines on-premises/private infrastructure with public cloud resources.',
        sortOrder: 0,
      },
      {
        id: optId(4, 2),
        key: 'B',
        text: 'Pure Public Cloud',
        isCorrect: false,
        optionExplanation:
          'Incorrect: pure Public Cloud runs all workloads on shared provider infrastructure without on-premises integration.',
        sortOrder: 1,
      },
      {
        id: optId(4, 3),
        key: 'C',
        text: 'Edge-Only Computing',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Edge Locations cache/deliver low-latency traffic near end users; they do not define an on-prem + AWS architecture model.',
        sortOrder: 2,
      },
      {
        id: optId(4, 4),
        key: 'D',
        text: 'Dedicated Multi-Region Active-Active',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Multi-Region refers to running workloads across two or more AWS Regions, not bridging on-premises and AWS.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(5),
    questionVersionId: qVerId(5),
    versionNumber: 1,
    questionCode: 'CLF-D1-05',
    questionType: 'mcq_single',
    stem: 'What is the primary architectural difference between deploying across multiple Availability Zones (Multi-AZ) versus multiple AWS Regions (Multi-Region)?',
    scenarioContext: 'Designing resilience and geographic reach on AWS Global Infrastructure.',
    difficulty: 'medium',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-concepts',
    domainTitle: 'Domain 1 — Cloud Concepts',
    topicSlug: 'aws-global-infrastructure-topic',
    topicTitle: 'AWS Global Infrastructure (Lecture 6)',
    conceptSlug: 'aws-global-infrastructure',
    examDomainTag: 'D1: AWS Global Infrastructure',
    explanation:
      'Availability Zones are isolated data-center clusters within the same AWS Region connected by low-latency links (Multi-AZ protects against single facility outages). AWS Regions are separate geographic areas worldwide (Multi-Region supports disaster recovery across distant geographies, data residency, and serving global users closer to home).',
    sourceNote: 'Original ConceptsIn5 question based on Lecture 06 global infrastructure notes.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(5, 1),
        key: 'A',
        text: 'Multi-AZ builds high availability within one Region against local facility failure; Multi-Region spans separate geographic areas for regional DR or global user proximity',
        isCorrect: true,
        optionExplanation:
          'Correct: AZs isolate faults within a Region, while separate Regions span independent geographies.',
        sortOrder: 0,
      },
      {
        id: optId(5, 2),
        key: 'B',
        text: 'An AWS Region sits inside a single Availability Zone so all AZs share one power grid',
        isCorrect: false,
        optionExplanation:
          'Incorrect: an AWS Region contains multiple physically separated Availability Zones with independent power, cooling, and networking.',
        sortOrder: 1,
      },
      {
        id: optId(5, 3),
        key: 'C',
        text: 'Multi-Region eliminates all data transfer costs compared with single-AZ hosting',
        isCorrect: false,
        optionExplanation:
          'Incorrect: inter-Region replication/data transfer typically incurs cross-Region data transfer charges.',
        sortOrder: 2,
      },
      {
        id: optId(5, 4),
        key: 'D',
        text: 'Availability Zones are CDN caching locations placed in end-user cities outside AWS Regions',
        isCorrect: false,
        optionExplanation:
          'Incorrect: CDN caching POPs describe Edge Locations (used by Amazon CloudFront), not Availability Zones.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(6),
    questionVersionId: qVerId(6),
    versionNumber: 1,
    questionCode: 'CLF-D1-06',
    questionType: 'mcq_single',
    stem: 'A manufacturing plant needs AWS compute and storage hardware installed directly inside its own factory building to keep factory-floor latency near zero and process local data on-site. Which AWS Global Infrastructure offering fits best?',
    scenarioContext: 'Comparing Edge Locations, Local Zones, Wavelength Zones, and AWS Outposts.',
    difficulty: 'medium',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-concepts',
    domainTitle: 'Domain 1 — Cloud Concepts',
    topicSlug: 'aws-global-infrastructure-topic',
    topicTitle: 'AWS Global Infrastructure (Lecture 6)',
    conceptSlug: 'aws-global-infrastructure',
    examDomainTag: 'D1: Edge & Hybrid Infrastructure',
    explanation:
      'AWS Outposts brings AWS-managed hardware racks physically onto the customer’s on-premises site. Local Zones extend an AWS Region into metro cities, Wavelength Zones embed compute inside 5G telecom networks, and Edge Locations cache content globally.',
    sourceNote: 'Original ConceptsIn5 question based on Lecture 06 infrastructure options.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(6, 1),
        key: 'A',
        text: 'AWS Outposts',
        isCorrect: true,
        optionExplanation:
          'Correct: AWS Outposts deploys AWS infrastructure physically on-premises inside the customer facility.',
        sortOrder: 0,
      },
      {
        id: optId(6, 2),
        key: 'B',
        text: 'Amazon CloudFront Edge Location',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Edge Locations are AWS points of presence for CDN caching and DNS, not customer factory-floor server racks.',
        sortOrder: 1,
      },
      {
        id: optId(6, 3),
        key: 'C',
        text: 'AWS Wavelength Zone',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Wavelength Zones embed AWS compute inside telecommunications 5G carrier networks for mobile edge apps.',
        sortOrder: 2,
      },
      {
        id: optId(6, 4),
        key: 'D',
        text: 'AWS Local Zone',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Local Zones reside in AWS-operated metro facilities, not physically inside the customer’s own factory.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(7),
    questionVersionId: qVerId(7),
    versionNumber: 1,
    questionCode: 'CLF-D1-07',
    questionType: 'msq_multiple',
    stem: 'Which THREE factors should an engineering team in Mumbai evaluate when choosing an AWS Region for a new customer-facing application? (Select THREE.)',
    scenarioContext: 'Evaluating AWS Region selection criteria beyond default console settings.',
    difficulty: 'easy',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-concepts',
    domainTitle: 'Domain 1 — Cloud Concepts',
    topicSlug: 'aws-global-infrastructure-topic',
    topicTitle: 'AWS Global Infrastructure (Lecture 6)',
    conceptSlug: 'aws-global-infrastructure',
    examDomainTag: 'D1: Region Selection',
    explanation:
      'AWS Region selection depends on four primary pillars: data compliance/governance requirements, latency proximity to users, availability of needed AWS services in that Region, and regional pricing differences.',
    sourceNote: 'Original ConceptsIn5 MSQ from Lecture 06 Region selection guide.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(7, 1),
        key: 'A',
        text: 'Data residency and local compliance regulations',
        isCorrect: true,
        optionExplanation:
          'Correct: customer data stays within the chosen Region unless you explicitly replicate or transfer it.',
        sortOrder: 0,
      },
      {
        id: optId(7, 2),
        key: 'B',
        text: 'Network latency to target users (e.g., ap-south-1 Mumbai)',
        isCorrect: true,
        optionExplanation:
          'Correct: placing compute closer to end users reduces round-trip network latency.',
        sortOrder: 1,
      },
      {
        id: optId(7, 3),
        key: 'C',
        text: 'Whether the specific AWS services and instance families required are offered in that Region, plus pricing',
        isCorrect: true,
        optionExplanation:
          'Correct: service availability and per-hour/GB rates vary across AWS Regions.',
        sortOrder: 2,
      },
      {
        id: optId(7, 4),
        key: 'D',
        text: 'Whatever Region happened to appear selected in an online tutorial video',
        isCorrect: false,
        optionExplanation:
          'Incorrect: a tutorial’s chosen Region reflects the author’s setup, not your workload requirements.',
        sortOrder: 3,
      },
      {
        id: optId(7, 5),
        key: 'E',
        text: 'Which Region runs AWS IAM exclusively, because IAM only works in one Region',
        isCorrect: false,
        optionExplanation:
          'Incorrect: AWS IAM is a global service rather than bound to a single customer workload Region.',
        sortOrder: 4,
      },
    ],
  },
  {
    questionId: qId(8),
    questionVersionId: qVerId(8),
    versionNumber: 1,
    questionCode: 'CLF-D1-08',
    questionType: 'mcq_single',
    stem: 'Which pillar of the AWS Well-Architected Framework focuses primarily on automatically recovering from infrastructure failures, testing recovery procedures, and scaling horizontally to maintain availability?',
    scenarioContext: 'Well-Architected Framework concepts aligned with CLF-C02 Domain 1 objectives.',
    difficulty: 'medium',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-concepts',
    domainTitle: 'Domain 1 — Cloud Concepts',
    topicSlug: 'aws-global-infrastructure-topic',
    topicTitle: 'AWS Global Infrastructure (Lecture 6)',
    conceptSlug: 'aws-global-infrastructure',
    examDomainTag: 'D1: AWS Well-Architected Framework',
    explanation:
      'The Reliability pillar covers a workload’s ability to perform its intended function correctly and recover quickly from failures. Operational Excellence focuses on running and monitoring systems; Performance Efficiency focuses on using compute resources efficiently; Cost Optimization avoids unneeded spend.',
    sourceNote: 'Aligned with AWS Well-Architected Framework (6 pillars) and CLF-C02 Domain 1.',
    editorialStatus: 'needs_aws_verification',
    verificationNote:
      'Not covered deeply in Lectures 1–8; verify all 6 Well-Architected pillars against current AWS Well-Architected docs when expanding Domain 1 lessons.',
    isOriginalPractice: true,
    options: [
      {
        id: optId(8, 1),
        key: 'A',
        text: 'Reliability',
        isCorrect: true,
        optionExplanation:
          'Correct: Reliability focuses on fault tolerance, failover, backups, and automated recovery.',
        sortOrder: 0,
      },
      {
        id: optId(8, 2),
        key: 'B',
        text: 'Cost Optimization',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Cost Optimization focuses on achieving business outcomes at the lowest appropriate price.',
        sortOrder: 1,
      },
      {
        id: optId(8, 3),
        key: 'C',
        text: 'Sustainability',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Sustainability focuses on minimizing environmental and energy impact of cloud workloads.',
        sortOrder: 2,
      },
      {
        id: optId(8, 4),
        key: 'D',
        text: 'Operational Excellence',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Operational Excellence emphasizes automation, operations as code, and continuous improvement.',
        sortOrder: 3,
      },
    ],
  },

  // =========================================================
  // DOMAIN 2: SECURITY AND COMPLIANCE (10 questions — 30.3% of 33)
  // =========================================================
  {
    questionId: qId(9),
    questionVersionId: qVerId(9),
    versionNumber: 1,
    questionCode: 'CLF-D2-01',
    questionType: 'mcq_single',
    stem: 'What should a new AWS account owner do immediately after creating an AWS account before creating everyday developer access?',
    scenarioContext: 'Day-one account hardening from Lecture 07.',
    difficulty: 'easy',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    conceptSlug: 'aws-account-setup-and-free-tier',
    examDomainTag: 'D2: Account Security & Root User',
    explanation:
      'The root user has unrestricted permissions across the entire AWS account. Best practice is to enable Multi-Factor Authentication (MFA) on the root user, avoid creating root access keys, and create a separate IAM administrative/daily user rather than using root for daily tasks.',
    sourceNote: 'Original ConceptsIn5 question from Lecture 07 root hardening checklist.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(9, 1),
        key: 'A',
        text: 'Enable MFA on the root user and use an IAM identity with least-privilege permissions for daily work',
        isCorrect: true,
        optionExplanation:
          'Correct: protecting the root user with MFA and locking it away prevents account-wide compromise.',
        sortOrder: 0,
      },
      {
        id: optId(9, 2),
        key: 'B',
        text: 'Generate root access keys and share them with every developer so CLI commands succeed immediately',
        isCorrect: false,
        optionExplanation:
          'Incorrect: sharing root access keys violates least privilege and exposes total account control.',
        sortOrder: 1,
      },
      {
        id: optId(9, 3),
        key: 'C',
        text: 'Delete the root user immediately inside the IAM Console',
        isCorrect: false,
        optionExplanation:
          'Incorrect: the AWS account root user cannot be deleted independently via IAM (only closing the entire AWS account removes it).',
        sortOrder: 2,
      },
      {
        id: optId(9, 4),
        key: 'D',
        text: 'Turn off billing alerts until after the first invoice arrives',
        isCorrect: false,
        optionExplanation:
          'Incorrect: enabling billing alerts/AWS Budgets on day one prevents unexpected cost surprises.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(10),
    questionVersionId: qVerId(10),
    versionNumber: 1,
    questionCode: 'CLF-D2-02',
    questionType: 'mcq_single',
    stem: 'An older blog post claims every new AWS account automatically gets the legacy 12-month Free Tier rules with no credit plan distinctions. What should a learner creating a new AWS account today do?',
    scenarioContext: 'Account onboarding and July 2025 AWS Free Tier program revision.',
    difficulty: 'medium',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    conceptSlug: 'aws-account-setup-and-free-tier',
    examDomainTag: 'D2 / D4: Account Onboarding & Free Tier',
    explanation:
      'AWS updated its Free Tier structure in July 2025 (introducing Free Plan vs Paid Plan options with promotional credits and up to 6-month limits on new credit plans, alongside Always Free tiers). Learners should verify the active terms inside official AWS Free Tier documentation and their Billing Console rather than relying on outdated tutorials.',
    sourceNote: 'ConceptsIn5 accuracy correction from Lecture 07 & AWS Free Tier docs.',
    editorialStatus: 'needs_aws_verification',
    verificationNote:
      'Free Tier promotional amounts, eligible services, and plan durations can evolve; always double-check https://aws.amazon.com/free/ before launching labs.',
    isOriginalPractice: true,
    options: [
      {
        id: optId(10, 1),
        key: 'A',
        text: 'Check the current official AWS Free Tier documentation and the account’s active plan/credits in the AWS Billing Console',
        isCorrect: true,
        optionExplanation:
          'Correct: AWS revised the Free Tier in July 2025, so current official plan terms take precedence over older screenshots.',
        sortOrder: 0,
      },
      {
        id: optId(10, 2),
        key: 'B',
        text: 'Assume every EC2 instance family and NAT Gateway shown in any YouTube video is 100% free',
        isCorrect: false,
        optionExplanation:
          'Incorrect: many instance types and managed services incur charges immediately regardless of tutorial claims.',
        sortOrder: 1,
      },
      {
        id: optId(10, 3),
        key: 'C',
        text: 'Ignore billing monitoring during learning because Free Tier accounts cannot generate charges',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Paid Plan accounts or exceeding Always Free / credit limits can trigger real charges.',
        sortOrder: 2,
      },
      {
        id: optId(10, 4),
        key: 'D',
        text: 'Switch AWS Regions repeatedly because each Region resets Free Tier quotas separately',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Free Tier eligibility is tracked across the AWS account, not multiplied per Region.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(11),
    questionVersionId: qVerId(11),
    versionNumber: 1,
    questionCode: 'CLF-D2-03',
    questionType: 'mcq_single',
    stem: 'Which pair accurately distinguishes Authentication from Authorization in AWS IAM?',
    scenarioContext: 'IAM identity verification vs permission evaluation.',
    difficulty: 'easy',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    conceptSlug: 'aws-iam-access-management',
    examDomainTag: 'D2: Identity & Access Management',
    explanation:
      'Authentication ("Who are you?") verifies identity via credentials such as password + MFA or access keys. Authorization ("What are you allowed to do?") evaluates attached IAM policies to allow or deny specific API actions on AWS resources.',
    sourceNote: 'Original ConceptsIn5 question from Lecture 08 IAM foundations.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(11, 1),
        key: 'A',
        text: 'Authentication verifies who the caller is; Authorization decides which AWS actions and resources IAM policies allow them to use',
        isCorrect: true,
        optionExplanation:
          'Correct: AuthN proves identity, while AuthZ enforces policy permissions.',
        sortOrder: 0,
      },
      {
        id: optId(11, 2),
        key: 'B',
        text: 'Authentication evaluates JSON policies; Authorization checks the login password and MFA code',
        isCorrect: false,
        optionExplanation: 'Incorrect: this swaps the definitions of Authentication and Authorization.',
        sortOrder: 1,
      },
      {
        id: optId(11, 3),
        key: 'C',
        text: 'Authentication is handled per VPC subnet; Authorization applies only to Amazon S3 buckets',
        isCorrect: false,
        optionExplanation:
          'Incorrect: IAM governs identities and permissions across AWS services, not just VPC subnets or S3.',
        sortOrder: 2,
      },
      {
        id: optId(11, 4),
        key: 'D',
        text: 'Authentication only applies to root users; IAM users skip authentication',
        isCorrect: false,
        optionExplanation:
          'Incorrect: every IAM user, role assumption, or federated identity must authenticate first.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(12),
    questionVersionId: qVerId(12),
    versionNumber: 1,
    questionCode: 'CLF-D2-04',
    questionType: 'mcq_single',
    stem: 'An application running on an Amazon EC2 instance needs read-only access to upload and read logs in a specific Amazon S3 bucket. What is the AWS security best practice?',
    scenarioContext: 'Granting permissions to EC2 workloads securely without hardcoded credentials.',
    difficulty: 'medium',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    conceptSlug: 'aws-iam-access-management',
    examDomainTag: 'D2: IAM Roles & Temporary Credentials',
    explanation:
      'Attach an IAM Role (via an instance profile) with a least-privilege IAM policy scoped only to the required S3 actions and bucket ARN. Never embed long-lived IAM User access keys inside EC2 code or config files.',
    sourceNote: 'Original ConceptsIn5 scenario from Lecture 08 IAM Roles guidance.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(12, 1),
        key: 'A',
        text: 'Attach an IAM Role to the EC2 instance with a policy scoped strictly to that S3 bucket and required actions',
        isCorrect: true,
        optionExplanation:
          'Correct: IAM Roles provide short-lived, automatically rotated temporary credentials to EC2.',
        sortOrder: 0,
      },
      {
        id: optId(12, 2),
        key: 'B',
        text: 'Create an IAM User with AdministratorAccess and paste its Access Key ID and Secret Access Key into the app code',
        isCorrect: false,
        optionExplanation:
          'Incorrect: long-lived static credentials stored on disk or in code violate best practices and least privilege.',
        sortOrder: 1,
      },
      {
        id: optId(12, 3),
        key: 'C',
        text: 'Make the S3 bucket completely public so the EC2 instance needs no IAM permissions',
        isCorrect: false,
        optionExplanation:
          'Incorrect: exposing internal logs publicly creates a severe data-breach risk.',
        sortOrder: 2,
      },
      {
        id: optId(12, 4),
        key: 'D',
        text: 'Add the EC2 instance’s private IP address to an IAM User Group',
        isCorrect: false,
        optionExplanation:
          'Incorrect: IAM User Groups hold IAM Users, not EC2 instance IP addresses.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(13),
    questionVersionId: qVerId(13),
    versionNumber: 1,
    questionCode: 'CLF-D2-05',
    questionType: 'mcq_single',
    stem: 'Which AWS IAM tool generates a downloadable CSV listing every IAM user in an account along with password age, MFA enabled status, and access key rotation dates?',
    scenarioContext: 'Auditing user credentials across an AWS account.',
    difficulty: 'medium',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    conceptSlug: 'aws-iam-access-management',
    examDomainTag: 'D2: Security Auditing & Credential Hygiene',
    explanation:
      'The IAM Credential Report provides an account-wide summary of IAM users and the status of their passwords, MFA devices, and access keys for auditing and compliance.',
    sourceNote: 'Original ConceptsIn5 question from Lecture 08 security auditing notes.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(13, 1),
        key: 'A',
        text: 'IAM Credential Report',
        isCorrect: true,
        optionExplanation:
          'Correct: the IAM Credential Report outputs user password, MFA, and access-key status across the account.',
        sortOrder: 0,
      },
      {
        id: optId(13, 2),
        key: 'B',
        text: 'AWS Pricing Calculator',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Pricing Calculator estimates monthly AWS service costs before deployment.',
        sortOrder: 1,
      },
      {
        id: optId(13, 3),
        key: 'C',
        text: 'EC2 Launch Template',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Launch Templates store EC2 instance launch parameters, not IAM user credential audits.',
        sortOrder: 2,
      },
      {
        id: optId(13, 4),
        key: 'D',
        text: 'AWS CloudShell',
        isCorrect: false,
        optionExplanation:
          'Incorrect: CloudShell is a browser-based interactive shell with AWS CLI preinstalled, not a CSV compliance report.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(14),
    questionVersionId: qVerId(14),
    versionNumber: 1,
    questionCode: 'CLF-D2-06',
    questionType: 'msq_multiple',
    stem: 'Under the AWS Shared Responsibility Model for an Amazon EC2 workload, which TWO responsibilities belong to the CUSTOMER rather than AWS? (Select TWO.)',
    scenarioContext: 'Separating security OF the cloud vs security IN the cloud for IaaS.',
    difficulty: 'easy',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    conceptSlug: 'aws-iam-access-management',
    examDomainTag: 'D2: Shared Responsibility Model',
    explanation:
      'AWS manages security OF the cloud (physical data-center locks, racks, networking hardware, and the underlying virtualization layer). For EC2 (IaaS), the customer manages security IN the cloud: patching the guest OS, configuring Security Group firewall rules, managing IAM permissions, and encrypting/protecting application data.',
    sourceNote: 'Original ConceptsIn5 MSQ from Lectures 01–03 & 07–08 Shared Responsibility reviews.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(14, 1),
        key: 'A',
        text: 'Applying security patches to the EC2 guest operating system and installed web server',
        isCorrect: true,
        optionExplanation:
          'Correct: for EC2 (IaaS), the customer manages the guest OS and installed software updates.',
        sortOrder: 0,
      },
      {
        id: optId(14, 2),
        key: 'B',
        text: 'Configuring IAM user permissions, Security Group rules, and data encryption',
        isCorrect: true,
        optionExplanation:
          'Correct: identity policies, network firewall configuration, and customer data classification are customer responsibilities.',
        sortOrder: 1,
      },
      {
        id: optId(14, 3),
        key: 'C',
        text: 'Replacing failed physical server hard drives and maintaining biometric security inside AWS data centers',
        isCorrect: false,
        optionExplanation:
          'Incorrect: physical facility security and host hardware maintenance belong to AWS (security OF the cloud).',
        sortOrder: 2,
      },
      {
        id: optId(14, 4),
        key: 'D',
        text: 'Updating the underlying physical host hypervisor firmware across the AWS Region',
        isCorrect: false,
        optionExplanation:
          'Incorrect: AWS operates and secures the physical host virtualization infrastructure.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(15),
    questionVersionId: qVerId(15),
    versionNumber: 1,
    questionCode: 'CLF-D2-07',
    questionType: 'mcq_single',
    stem: 'When organizing 25 developers across frontend, backend, and database teams inside AWS IAM, what is the recommended way to assign permissions cleanly?',
    scenarioContext: 'Managing IAM permissions at team scale.',
    difficulty: 'easy',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    conceptSlug: 'aws-iam-access-management',
    examDomainTag: 'D2: IAM Users, Groups & Policies',
    explanation:
      'Attach IAM policies to IAM User Groups (such as BackendDevs, FrontendDevs) and place IAM Users into the appropriate groups rather than attaching inline policies directly to individual users. Note that in larger multi-account setups, AWS IAM Identity Center is recommended.',
    sourceNote: 'Original ConceptsIn5 question from Lecture 08 IAM Users & Groups.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(15, 1),
        key: 'A',
        text: 'Attach job-function policies to IAM User Groups and add each developer’s IAM User to the matching group',
        isCorrect: true,
        optionExplanation:
          'Correct: group-based policy assignment simplifies auditing and onboarding/offboarding.',
        sortOrder: 0,
      },
      {
        id: optId(15, 2),
        key: 'B',
        text: 'Share a single IAM username and password among all 8 backend developers',
        isCorrect: false,
        optionExplanation:
          'Incorrect: shared credentials eliminate individual accountability in CloudTrail audit logs.',
        sortOrder: 1,
      },
      {
        id: optId(15, 3),
        key: 'C',
        text: 'Grant every developer AdministratorAccess and ask them to be careful',
        isCorrect: false,
        optionExplanation:
          'Incorrect: violates the Principle of Least Privilege.',
        sortOrder: 2,
      },
      {
        id: optId(15, 4),
        key: 'D',
        text: 'Attach IAM Roles directly to IAM User Groups',
        isCorrect: false,
        optionExplanation:
          'Incorrect: IAM User Groups hold IAM Users and policies; they cannot hold IAM Roles or nest other groups.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(16),
    questionVersionId: qVerId(16),
    versionNumber: 1,
    questionCode: 'CLF-D2-08',
    questionType: 'mcq_single',
    stem: 'Which statement accurately describes the AWS Console scope for AWS IAM compared with Amazon EC2?',
    scenarioContext: 'Understanding Global vs Regional AWS services in the Console.',
    difficulty: 'easy',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    conceptSlug: 'aws-iam-access-management',
    examDomainTag: 'D2: IAM Scope & Architecture',
    explanation:
      'AWS IAM is a global service covering the entire AWS account (shown as "Global" in the Console Region selector), whereas Amazon EC2 instances and EBS volumes are created inside a specific chosen AWS Region.',
    sourceNote: 'Original ConceptsIn5 question from Lectures 06 & 08.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(16, 1),
        key: 'A',
        text: 'IAM is a global service across your AWS account, whereas EC2 resources are created inside a specific Region',
        isCorrect: true,
        optionExplanation:
          'Correct: IAM identities/policies apply globally across Regions (unless conditioned), while EC2 lives per Region.',
        sortOrder: 0,
      },
      {
        id: optId(16, 2),
        key: 'B',
        text: 'You must recreate every IAM user and policy separately in each AWS Region before launching EC2',
        isCorrect: false,
        optionExplanation: 'Incorrect: IAM users and roles do not need to be duplicated per Region.',
        sortOrder: 1,
      },
      {
        id: optId(16, 3),
        key: 'C',
        text: 'EC2 instances are global resources and cannot be restricted to one Region',
        isCorrect: false,
        optionExplanation: 'Incorrect: EC2 is explicitly a Regional service.',
        sortOrder: 2,
      },
      {
        id: optId(16, 4),
        key: 'D',
        text: 'IAM only works inside us-east-1 EC2 instances',
        isCorrect: false,
        optionExplanation: 'Incorrect: IAM controls access to AWS services across all supported Regions.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(17),
    questionVersionId: qVerId(17),
    versionNumber: 1,
    questionCode: 'CLF-D2-09',
    questionType: 'mcq_single',
    stem: 'A developer needs to run quick AWS CLI commands directly from a browser without installing CLI tools locally on their laptop. Which AWS tool provides a pre-authenticated browser terminal?',
    scenarioContext: 'Comparing Console, local AWS CLI, SDKs, and CloudShell.',
    difficulty: 'easy',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    conceptSlug: 'aws-iam-access-management',
    examDomainTag: 'D2: AWS Access Methods',
    explanation:
      'AWS CloudShell launches a browser-based terminal pre-authenticated with your current Console session permissions and preloaded with common tools such as AWS CLI, without provisioning an EC2 instance or creating static local access keys.',
    sourceNote: 'Original ConceptsIn5 question from Lecture 08 access tools.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(17, 1),
        key: 'A',
        text: 'AWS CloudShell',
        isCorrect: true,
        optionExplanation:
          'Correct: CloudShell runs an interactive shell directly inside the AWS Management Console browser session.',
        sortOrder: 0,
      },
      {
        id: optId(17, 2),
        key: 'B',
        text: 'AWS Direct Connect',
        isCorrect: false,
        optionExplanation:
          'Incorrect: Direct Connect establishes a dedicated physical network fiber circuit between on-premises and AWS.',
        sortOrder: 1,
      },
      {
        id: optId(17, 3),
        key: 'C',
        text: 'AWS SDK for Python (Boto3)',
        isCorrect: false,
        optionExplanation:
          'Incorrect: SDKs are programmatic libraries embedded inside application code, not an interactive browser CLI shell.',
        sortOrder: 2,
      },
      {
        id: optId(17, 4),
        key: 'D',
        text: 'Amazon EBS Snapshot',
        isCorrect: false,
        optionExplanation:
          'Incorrect: EBS Snapshots store incremental backups of EBS block volumes.',
        sortOrder: 3,
      },
    ],
  },
  {
    questionId: qId(18),
    questionVersionId: qVerId(18),
    versionNumber: 1,
    questionCode: 'CLF-D2-10',
    questionType: 'mcq_single',
    stem: 'An IAM user belongs to a group that grants AmazonS3FullAccess, but also has an attached policy containing an explicit "Effect": "Deny" on s3:DeleteObject. What happens when that user calls s3:DeleteObject?',
    scenarioContext: 'Evaluating IAM policy conflict rules (Deny vs Allow).',
    difficulty: 'hard',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    conceptSlug: 'aws-iam-access-management',
    examDomainTag: 'D2: IAM Policy Evaluation',
    explanation:
      'In AWS IAM policy evaluation, everything starts as an implicit deny. An explicit Allow grants access unless ANY applicable policy has an explicit Deny—an explicit Deny always overrides any Allow.',
    sourceNote: 'Original ConceptsIn5 IAM policy evaluation question grounded in Lecture 08 & AWS IAM docs.',
    editorialStatus: 'reviewed_ready',
    verificationNote: null,
    isOriginalPractice: true,
    options: [
      {
        id: optId(18, 1),
        key: 'A',
        text: 'The request is denied because an explicit Deny always overrides any Allow',
        isCorrect: true,
        optionExplanation:
          'Correct: AWS evaluates explicit Deny statements as final overrides across all applicable policies.',
        sortOrder: 0,
      },
      {
        id: optId(18, 2),
        key: 'B',
        text: 'The request is allowed because group-level FullAccess overrides user-level policies',
        isCorrect: false,
        optionExplanation:
          'Incorrect: group permissions do not override an explicit Deny.',
        sortOrder: 1,
      },
      {
        id: optId(18, 3),
        key: 'C',
        text: 'The request prompts the root user to approve interactively',
        isCorrect: false,
        optionExplanation:
          'Incorrect: IAM policy evaluation is deterministic and immediate without interactive root prompts.',
        sortOrder: 2,
      },
      {
        id: optId(18, 4),
        key: 'D',
        text: 'The request is allowed only from AWS CloudShell',
        isCorrect: false,
        optionExplanation:
          'Incorrect: IAM policies apply consistently whether called via Console, CloudShell, CLI, or SDK.',
        sortOrder: 3,
      },
    ],
  },
];
