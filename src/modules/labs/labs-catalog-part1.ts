import type { GuidedLab } from './labs.types';

function labId(num: number): string {
  return `77777777-0000-4000-8000-${String(num).padStart(12, '0')}`;
}

export const guidedLabsPart1: GuidedLab[] = [
  // =========================================================
  // LAB 1: AWS Account Setup & Navigation
  // =========================================================
  {
    id: labId(1),
    slug: 'aws-account-setup-and-navigation',
    title: 'Lab 1: AWS Account Setup, Billing Guardrails & Console Navigation',
    summary:
      'Learn how to inspect your AWS account plan (Free Plan vs Paid Plan), enable root MFA, set a zero-spend AWS Budget alert, and navigate Regional vs Global services safely.',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    relatedConceptSlug: 'aws-account-setup-and-free-tier',
    sourceLectures: 'Lectures 06–07',
    awsServices: ['AWS Account', 'IAM MFA', 'AWS Billing & Cost Management', 'AWS Budgets'],
    requiredResources: [
      'Your own personal AWS account (never share credentials)',
      'An authenticator app (such as Google Authenticator, Authy, or 1Password) for MFA',
    ],
    difficulty: 'beginner',
    estimatedMinutes: 20,
    verificationStatus: 'verified_reference_pending_lab_test',
    verificationNote:
      'July 2025 Free Plan vs Paid Plan credit terms and root MFA / AWS Budgets flow verified against official AWS Free Tier and Billing docs; console button labels await live practical walkthrough verification.',
    costWarning: {
      hasPotentialCharges: false,
      potentialChargesSummary:
        'Enabling MFA, inspecting Cost Management, and creating your first two AWS Budgets cost alerts incur no service charge, though your AWS account plan itself determines whether future resources can bill you.',
      chargeableResources: [
        'Any compute, storage, or Paid Plan resources launched outside Free Plan / Always Free credits',
        'Additional AWS Budgets beyond the Always Free allowance (check current AWS Budgets pricing)',
      ],
      freeTierEligibility:
        'Verified against AWS Free Tier terms (updated July 2025): New accounts receive USD $100 sign-up credit plus up to USD $100 in guided-activity credits across either a Free Plan (no billing charges; restricted services; auto-closes after 6 months or credit depletion) or a Paid Plan (full services; pay-as-you-go once credits finish). Always confirm your active plan in Billing Console.',
      regionConsiderations:
        'Billing & Cost Management and IAM are Global in the AWS Management Console, while operational resources appear inside your selected Region (e.g., ap-south-1 Mumbai or us-east-1 N. Virginia).',
      durationAndDrivers: '20 minutes; no hourly compute or storage resources are launched.',
      cleanupGuaranteeNote:
        'Keep your root MFA and zero-spend budget alert enabled permanently—do not delete these guardrails.',
    },
    safetyRules: [
      'Never share your root email, password, MFA seed, or billing card details with anyone.',
      'Do not create root user access keys during onboarding.',
      'Check your active Account Plan (Free Plan vs Paid Plan) before creating any paid resources in later labs.',
    ],
    learningObjectives: [
      'Distinguish the July 2025 AWS Free Plan vs Paid Plan and inspect remaining promotional credits',
      'Protect the AWS account root user with Multi-Factor Authentication (MFA)',
      'Create a monthly AWS Budgets alert so unexpected spend triggers early email warnings',
      'Recognize the difference between Global services (IAM, Billing) and Regional services (EC2, VPC)',
    ],
    prerequisites: [
      'Read Concept: AWS Account Setup, Free Tier & Root Protection',
      'Read Concept: AWS Global Infrastructure',
    ],
    diagramId: 'aws-global-infrastructure',
    diagramTitle: 'AWS Regions, Availability Zones & Console Scope',
    diagramCaption:
      'Visualize how AWS Global Infrastructure separates Regions and Availability Zones from Global control-plane services.',
    steps: [
      {
        id: 'lab1-step1',
        stepNumber: 1,
        stepKey: 'inspect-free-tier-plan',
        title: 'Verify Your Account Plan & Free Tier Credit Balance',
        whatToDo:
          'Sign in to the AWS Management Console as the account owner and inspect whether your account uses the Free Plan or Paid Plan, plus your active promotional credits and Always Free usage.',
        whereToDoIt: 'AWS Management Console -> Billing and Cost Management -> Free Tier / Credits',
        whyItMatters:
          'Older tutorials assume a single legacy 12-month Free Tier model, whereas AWS introduced Free Plan vs Paid Plan choices in July 2025. Knowing your plan prevents accidental billing surprises or unexpected 6-month Free Plan closure.',
        howToVerify:
          'Confirm you can see your Plan Type (Free Plan or Paid Plan) and current USD credit balance on the Billing dashboard.',
        commands: [],
        expectedOutcome:
          'You know whether your account restricts chargeable services automatically (Free Plan) or uses pay-as-you-go after credits (Paid Plan).',
        warningNote:
          'Never assume a resource seen in a tutorial video is covered for free—always verify in your Billing & Cost Management console.',
      },
      {
        id: 'lab1-step2',
        stepNumber: 2,
        stepKey: 'enable-root-mfa',
        title: 'Enable MFA on the Root User',
        whatToDo:
          'Open My Security Credentials from the top-right account menu and assign a Virtual MFA device using an authenticator app on your phone.',
        whereToDoIt: 'AWS Management Console -> Account Menu -> Security credentials -> Multi-factor authentication (MFA)',
        whyItMatters:
          'The root user holds unrestricted permissions over billing, account closure, and IAM. Password-only login is the highest-risk entry point in a cloud account.',
        howToVerify:
          'Refresh Security credentials and confirm the MFA status shows Active with an assigned authenticator device, and verify no Root Access Keys exist.',
        commands: [],
        expectedOutcome:
          'Future root logins require both your password and a rotating 6-digit MFA code.',
        warningNote:
          'Never delete or lose your MFA device backup codes without first updating MFA settings in your account.',
      },
      {
        id: 'lab1-step3',
        stepNumber: 3,
        stepKey: 'create-zero-spend-budget',
        title: 'Create a Low-Threshold AWS Budget Alert',
        whatToDo:
          'Open AWS Budgets, choose Use a template (simplified) -> Zero spend budget (or Monthly cost budget set to USD $1.00), and enter your notification email.',
        whereToDoIt: 'AWS Management Console -> Billing and Cost Management -> Budgets -> Create a budget',
        whyItMatters:
          'Even careful learners sometimes forget an EBS snapshot or Elastic IP running after a lab. A budget email notifies you immediately before costs compound.',
        howToVerify:
          'Inspect the Budgets table and confirm status is Active with your email listed as the alert recipient.',
        commands: [],
        expectedOutcome:
          'AWS monitors accrued and forecasted charges automatically and alerts you when spend crosses your threshold.',
        warningNote:
          'Budget alerts are notifications, not automatic resource shutoffs—you must still clean up resources manually.',
      },
      {
        id: 'lab1-step4',
        stepNumber: 4,
        stepKey: 'explore-region-selector',
        title: 'Practice Switching Regions & Spotting Global Services',
        whatToDo:
          'Look at the Region selector in the top navigation bar, switch to your preferred learning Region (for example ap-south-1 Mumbai), then open IAM and observe the Global indicator.',
        whereToDoIt: 'AWS Management Console Top Header -> Region Dropdown -> Search IAM / EC2',
        whyItMatters:
          'A huge percentage of beginner confusion ("Where did my EC2 instance disappear to?") happens because EC2 is Regional while IAM is Global.',
        howToVerify:
          'Confirm EC2 Dashboard displays your selected Region (e.g., Asia Pacific (Mumbai)), whereas IAM displays Global.',
        commands: [],
        expectedOutcome:
          'You consistently verify your active Region before launching or deleting any Regional AWS resource.',
        warningNote: null,
      },
    ],
    troubleshooting: [
      {
        symptom: 'A resource created in an earlier session does not show up in the EC2 console.',
        cause: 'You are viewing a different AWS Region in the top-right Region selector.',
        resolution:
          'Check Billing -> Bills by Region or EC2 Global View to locate which Region hosts the resource, then switch back cleanly.',
      },
      {
        symptom: 'MFA QR code rejects the 6-digit code.',
        cause: 'Phone system clock drift breaks Time-based One-Time Passwords (TOTP).',
        resolution: 'Enable automatic network date/time sync on your mobile device and re-enter two consecutive codes.',
      },
    ],
    cleanupChecklist: [
      {
        id: 'lab1-clean-1',
        label: 'Keep Root MFA enabled and confirm zero Root Access Keys exist',
        verificationHint: 'IAM / Account Security Credentials shows MFA Active and 0 access keys.',
        isCritical: true,
      },
      {
        id: 'lab1-clean-2',
        label: 'Keep your Zero-Spend / $1 AWS Budget alert active',
        verificationHint: 'Billing -> Budgets lists your budget with your email address.',
        isCritical: true,
      },
    ],
    officialReferences: [
      {
        label: 'AWS Free Tier Plans & Credits Documentation',
        url: 'https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier.html',
        note: 'Verify current Free Plan vs Paid Plan credit terms and 6-month limits.',
      },
      {
        label: 'AWS Root User Security Best Practices',
        url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/id_root-user.html',
        note: 'Guidance on MFA protection and avoiding daily root usage.',
      },
    ],
    sortOrder: 1,
  },

  // =========================================================
  // LAB 2: IAM Users, Groups, Policies & Roles
  // =========================================================
  {
    id: labId(2),
    slug: 'iam-users-groups-policies-roles',
    title: 'Lab 2: IAM Users, Groups, Least-Privilege Policies & Service Roles',
    summary:
      'Replace root logins with an IAM User inside an IAM Group, inspect a least-privilege JSON policy, create an EC2 service role, and audit credentials via the IAM Credential Report.',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    relatedConceptSlug: 'aws-iam-access-management',
    sourceLectures: 'Lecture 08',
    awsServices: ['AWS IAM'],
    requiredResources: ['AWS Account (logged in initially to create day-to-day IAM admin/learner user)'],
    difficulty: 'beginner',
    estimatedMinutes: 25,
    verificationStatus: 'verified_reference_pending_lab_test',
    verificationNote:
      'IAM Users, Groups, Trust Policies, and Credential Report steps verified against official AWS IAM User Guide; live console screenshots/clicks await practical test.',
    costWarning: {
      hasPotentialCharges: false,
      potentialChargesSummary:
        'AWS IAM Users, User Groups, Policies, Roles, and Credential Reports do not incur charges.',
      chargeableResources: [],
      freeTierEligibility: 'AWS IAM is a core AWS control-plane service provided at no additional charge.',
      regionConsiderations: 'IAM is Global; users, groups, and roles created apply across your AWS account.',
      durationAndDrivers: '25 minutes; no billable compute or storage resources created.',
      cleanupGuaranteeNote:
        'Delete temporary test IAM users/roles after verifying if you do not need them, or keep your personal day-to-day IAM admin user with MFA enabled.',
    },
    safetyRules: [
      'Never grant AdministratorAccess to application roles or test users when read-only or scoped permissions work.',
      'Enable MFA for every human IAM user that has Console password access.',
      'Never paste IAM passwords, secret access keys, or Credential Report files into public repositories.',
    ],
    learningObjectives: [
      'Create an IAM User Group and assign an IAM User to inherit group permissions cleanly',
      'Inspect an IAM JSON permission policy (Effect, Action, Resource) and contrast Allow vs explicit Deny',
      'Create an IAM Role with a Trusted Entity (EC2) so workloads get temporary credentials safely',
      'Generate and review the IAM Credential Report to verify password, MFA, and key hygiene',
    ],
    prerequisites: ['Complete Lab 1 (Root MFA enabled)', 'Read Concept: AWS IAM & Access Management'],
    diagramId: 'iam-access-flow',
    diagramTitle: 'Authentication, Policies & IAM Roles Flow',
    diagramCaption:
      'Explore how IAM Users, Groups, Roles, and JSON Policies evaluate Authentication and Authorization.',
    steps: [
      {
        id: 'lab2-step1',
        stepNumber: 1,
        stepKey: 'create-iam-group',
        title: 'Create a Least-Privilege IAM User Group',
        whatToDo:
          'In the IAM Console, open User groups -> Create group, name it e.g. CloudLearnersReadOnly, and attach the AWS managed policy ReadOnlyAccess (or AmazonEC2ReadOnlyAccess for stricter scope).',
        whereToDoIt: 'AWS Management Console -> IAM -> User groups -> Create group',
        whyItMatters:
          'Managing policies at the group level scales cleanly across teams and ensures individuals receive permissions through role-based membership rather than ad-hoc inline grants.',
        howToVerify:
          'Open the created group and inspect the Permissions tab to confirm only the intended read-only policy is attached.',
        commands: [],
        expectedOutcome: 'Group CloudLearnersReadOnly exists with bounded read-only permissions.',
        warningNote: 'Avoid attaching PowerUserAccess or AdministratorAccess when read-only exploration is sufficient.',
      },
      {
        id: 'lab2-step2',
        stepNumber: 2,
        stepKey: 'create-iam-user',
        title: 'Create a Learning IAM User & Assign to Group',
        whatToDo:
          'Create an IAM User (e.g. iam-lab-learner), enable AWS Management Console access (autogenerated password + require password reset), add them to CloudLearnersReadOnly, and enable MFA on their first sign-in.',
        whereToDoIt: 'AWS Management Console -> IAM -> Users -> Create user',
        whyItMatters:
          'Using a dedicated IAM user separates daily learning from the root account and preserves individual audit accountability in CloudTrail.',
        howToVerify:
          'Sign in using the Console sign-in URL in a private browser window, verify EC2 instances can be viewed, and confirm launching/terminating EC2 instances fails with UnauthorizedOperation.',
        commands: [],
        expectedOutcome: 'Your IAM user can read AWS infrastructure but cannot accidentally create costly resources.',
        warningNote: 'Store passwords in a password manager; never save plaintext credentials in screenshots or notes.',
      },
      {
        id: 'lab2-step3',
        stepNumber: 3,
        stepKey: 'create-ec2-service-role',
        title: 'Create an IAM Service Role for EC2',
        whatToDo:
          'Open IAM -> Roles -> Create role, select Trusted entity type: AWS service, Use case: EC2, attach AmazonS3ReadOnlyAccess (or a single-bucket scoped policy), and name it e.g. DemoEC2S3ReadRole.',
        whereToDoIt: 'AWS Management Console -> IAM -> Roles -> Create role',
        whyItMatters:
          'Applications on EC2 should assume an IAM Role to obtain automatically rotated temporary credentials instead of embedding static access keys in code.',
        howToVerify:
          'Open the created role and inspect both the Permissions tab and Trust relationships tab to confirm ec2.amazonaws.com is the trusted principal.',
        commands: [],
        expectedOutcome: 'Role DemoEC2S3ReadRole is ready to attach to EC2 instances without static keys.',
        warningNote: null,
      },
      {
        id: 'lab2-step4',
        stepNumber: 4,
        stepKey: 'inspect-credential-report',
        title: 'Generate & Inspect the IAM Credential Report',
        whatToDo:
          'In the IAM Console left sidebar, open Credential report and click Download credential report (CSV). Review mfa_active, password_last_used, and access_key_1_active columns.',
        whereToDoIt: 'AWS Management Console -> IAM -> Access reports -> Credential report',
        whyItMatters:
          'Auditing credential hygiene helps spot unused access keys, missing MFA, and stale accounts before they become security incidents.',
        howToVerify:
          'Verify root user shows mfa_active=true and access_key_1_active=false, and delete the local CSV after review.',
        commands: [],
        expectedOutcome: 'Clear visibility into every user’s MFA and access key posture.',
        warningNote: null,
      },
    ],
    troubleshooting: [
      {
        symptom: 'IAM user cannot view Billing console even with ReadOnlyAccess.',
        cause: 'Root user has not enabled IAM User and Role Access to Billing Information.',
        resolution: 'Keep billing locked down when unneeded, or explicitly enable IAM billing access in Account Settings as Root if required.',
      },
      {
        symptom: 'Explicit Deny overrides Group Allow.',
        cause: 'Another attached policy or Service Control Policy (SCP) contains Effect: Deny.',
        resolution: 'Remember AWS IAM evaluation: an explicit Deny always wins over any Allow.',
      },
    ],
    cleanupChecklist: [
      {
        id: 'lab2-clean-1',
        label: 'Delete temporary practice role DemoEC2S3ReadRole if no longer needed',
        verificationHint: 'IAM -> Roles no longer lists DemoEC2S3ReadRole.',
        isCritical: false,
      },
      {
        id: 'lab2-clean-2',
        label: 'Remove temporary test IAM user iam-lab-learner (unless using it as your MFA-protected daily user)',
        verificationHint: 'IAM -> Users confirms only intended active human users remain.',
        isCritical: true,
      },
    ],
    officialReferences: [
      {
        label: 'AWS IAM Roles for Amazon EC2',
        url: 'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/iam-roles-for-amazon-ec2.html',
        note: 'Why IAM Roles replace hardcoded access keys on EC2.',
      },
      {
        label: 'Getting Credential Reports for Your AWS Account',
        url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_getting-report.html',
        note: 'Field reference for MFA, password, and access-key audit columns.',
      },
    ],
    sortOrder: 2,
  },

  // =========================================================
  // LAB 3: AWS CLI & CloudShell Basics
  // =========================================================
  {
    id: labId(3),
    slug: 'aws-cli-and-cloudshell-basics',
    title: 'Lab 3: AWS CLI v2 & CloudShell Basics (Safe Read-Only Exploration)',
    summary:
      'Run verified read-only AWS CLI commands inside browser-based AWS CloudShell without installing local tools or creating long-lived static access keys.',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    topicSlug: 'iam-identity-and-access',
    topicTitle: 'Account Setup, Free Tier & AWS IAM (Lectures 7–8)',
    relatedConceptSlug: 'aws-iam-access-management',
    sourceLectures: 'Lecture 08',
    awsServices: ['AWS CloudShell', 'AWS CLI v2', 'AWS STS', 'Amazon EC2 API'],
    requiredResources: ['Browser access to AWS Management Console in a CloudShell-supported Region'],
    difficulty: 'beginner',
    estimatedMinutes: 20,
    verificationStatus: 'verified_reference_pending_lab_test',
    verificationNote:
      'CLI command syntax (`aws sts get-caller-identity`, `aws ec2 describe-regions`, `aws ec2 describe-availability-zones`) verified against AWS CLI v2 documentation; CloudShell environment UX awaits live test.',
    costWarning: {
      hasPotentialCharges: false,
      potentialChargesSummary:
        'AWS CloudShell includes compute and 1 GB of per-Region persistent $HOME storage at no extra AWS service charge within AWS limits; standard data-transfer fees could apply if transferring large files out.',
      chargeableResources: ['None for basic read-only CLI inspection (unless you run create/run commands in other services)'],
      freeTierEligibility:
        'AWS CloudShell carries no separate service fee; check CloudShell Regional availability and usage quotas before storing files.',
      regionConsiderations:
        'CloudShell sessions run inside a specific AWS Region and persist up to 1 GB under $HOME only in that Region (automatically deleted after prolonged inactivity, around 120 days).',
      durationAndDrivers: '20 minutes; read-only API calls only.',
      cleanupGuaranteeNote: 'Exit CloudShell cleanly (`exit`) and delete any scratch text files created in `$HOME`.',
    },
    safetyRules: [
      'Always understand what a CLI command does before running it—especially create/modify/delete verbs.',
      'Never run `aws configure` with long-lived static keys inside shared terminals unless strictly required; CloudShell uses your current browser credentials automatically.',
      'Never share terminal screenshots showing your real 12-digit AWS Account ID in public uploads.',
    ],
    learningObjectives: [
      'Open AWS CloudShell directly from the Console top bar',
      'Verify active caller identity with `aws sts get-caller-identity`',
      'Query Regions and Availability Zones cleanly using `--output table` and `--query` filtering',
      'Distinguish illustrative example output from live account output',
    ],
    prerequisites: ['Read Concept: AWS IAM & Access Management'],
    diagramId: 'iam-access-flow',
    diagramTitle: 'Console, CloudShell CLI & SDK Access Paths',
    diagramCaption:
      'How Management Console, CloudShell CLI, and application SDKs call the same AWS APIs under IAM control.',
    steps: [
      {
        id: 'lab3-step1',
        stepNumber: 1,
        stepKey: 'open-cloudshell',
        title: 'Launch AWS CloudShell & Verify Caller Identity',
        whatToDo:
          'Click the terminal (>_) CloudShell icon in the AWS Management Console header, wait ~30 seconds for the environment to initialize, and check which identity is active.',
        whereToDoIt: 'AWS Management Console Top Bar -> CloudShell (>_) icon',
        whyItMatters:
          'Checking `get-caller-identity` before running commands confirms which IAM User or Role and Account you are operating in—preventing mistakes across multiple accounts or Regions.',
        howToVerify:
          'Confirm the JSON output prints an `Arn` matching your IAM User or Role rather than an unexpected account.',
        commands: [
          {
            id: 'lab3-cmd1',
            label: 'Inspect active AWS caller identity',
            explanationBeforeCommand:
              'This read-only AWS STS command checks your CLI version and prints your current Account ID, User ID, and IAM ARN without modifying any resource.',
            language: 'bash',
            command: 'aws --version && aws sts get-caller-identity',
            illustrativeOutput:
              'aws-cli/2.15.x Python/3.11.x Linux/x86_64\n{\n  "UserId": "AIDAEXAMPLE123456789",\n  "Account": "<YOUR_12_DIGIT_ACCOUNT_ID>",\n  "Arn": "arn:aws:iam::<YOUR_12_DIGIT_ACCOUNT_ID>:user/iam-learner"\n}',
            outputDisclaimer:
              'Illustrative example output only — exact AWS CLI version, UserId, Account, and Arn reflect your own live session.',
          },
        ],
        expectedOutcome: 'CloudShell responds with AWS CLI v2 version and your active IAM ARN.',
        warningNote: null,
      },
      {
        id: 'lab3-step2',
        stepNumber: 2,
        stepKey: 'list-regions-azs',
        title: 'Query AWS Regions & Availability Zones via CLI',
        whatToDo:
          'Run read-only EC2 `describe-regions` and `describe-availability-zones` commands formatted as clean tables.',
        whereToDoIt: 'AWS CloudShell Terminal',
        whyItMatters:
          'Automating infrastructure requires reading exact AWS Region codes (such as `ap-south-1`) and Zone names (`ap-south-1a`) reliably via `--output table` and JMESPath `--query` filters.',
        howToVerify:
          'Confirm the returned table lists Regions/Zones and zero resources are modified.',
        commands: [
          {
            id: 'lab3-cmd2',
            label: 'List enabled Regions and Availability Zones',
            explanationBeforeCommand:
              'These two read-only queries list Regions enabled on your account and show the Availability Zones inside your current CloudShell Region.',
            language: 'bash',
            command:
              'aws ec2 describe-regions --query "Regions[].{Region:RegionName,Endpoint:Endpoint}" --output table\naws ec2 describe-availability-zones --query "AvailabilityZones[].{Zone:ZoneName,ZoneId:ZoneId,State:State}" --output table',
            illustrativeOutput:
              '------------------------------------------------\n|              DescribeRegions                 |\n+---------------------------+------------------+\n| Endpoint                  | Region           |\n+---------------------------+------------------+\n| ec2.ap-south-1.amazonaws  | ap-south-1       |\n+---------------------------+------------------+',
            outputDisclaimer:
              'Illustrative abbreviated output — your terminal displays all enabled Regions and local Availability Zones.',
          },
        ],
        expectedOutcome: 'Readable CLI tables displaying Region names and AZ state (`available`).',
        warningNote: null,
      },
      {
        id: 'lab3-step3',
        stepNumber: 3,
        stepKey: 'exit-cloudshell',
        title: 'Close CloudShell Session Cleanly',
        whatToDo:
          'Close your CloudShell terminal cleanly with `exit` or the Actions -> Delete CloudShell home directory option if you stored temporary files.',
        whereToDoIt: 'AWS CloudShell Terminal',
        whyItMatters:
          'Ending idle shells cleanly keeps your workspace tidy and builds deliberate cleanup habits.',
        howToVerify: 'CloudShell tab closes with session ended cleanly.',
        commands: [
          {
            id: 'lab3-cmd3',
            label: 'Exit shell session',
            explanationBeforeCommand:
              'Ends the interactive CloudShell bash process cleanly.',
            language: 'bash',
            command: 'exit',
            illustrativeOutput: 'logout',
            outputDisclaimer: 'Illustrative shell exit output.',
          },
        ],
        expectedOutcome: 'CloudShell session closes cleanly without leftover files.',
        warningNote: null,
      },
    ],
    troubleshooting: [
      {
        symptom: 'CloudShell icon is greyed out or unavailable.',
        cause: 'Your current selected AWS Region does not yet host CloudShell or your IAM user lacks AWSCloudShellFullAccess.',
        resolution: 'Switch to a supported Region such as us-east-1 or ap-south-1 and check IAM policy permissions.',
      },
    ],
    cleanupChecklist: [
      {
        id: 'lab3-clean-1',
        label: 'Exit active CloudShell tab and remove any temporary files in $HOME',
        verificationHint: 'No unintended files left inside CloudShell Actions -> Home directory.',
        isCritical: false,
      },
    ],
    officialReferences: [
      {
        label: 'AWS CloudShell User Guide',
        url: 'https://docs.aws.amazon.com/cloudshell/latest/userguide/welcome.html',
        note: 'Storage quotas, Regional scope, and preinstalled CLI tools.',
      },
      {
        label: 'AWS CLI Command Reference — STS get-caller-identity',
        url: 'https://docs.aws.amazon.com/cli/latest/reference/sts/get-caller-identity.html',
        note: 'Official command syntax.',
      },
    ],
    sortOrder: 3,
  },

  // =========================================================
  // LAB 4: Launching & Connecting Safely to an EC2 Instance
  // =========================================================
  {
    id: labId(4),
    slug: 'launch-and-connect-ec2-instance',
    title: 'Lab 4: Launching & Connecting Safely to an Amazon EC2 Instance',
    summary:
      'Launch an Amazon Linux 2023 EC2 instance inside a VPC subnet, connect safely without leaving SSH port 22 open to 0.0.0.0/0, understand Stop vs Terminate, and clean up completely.',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-technology-and-services',
    domainTitle: 'Domain 3 — Cloud Technology and Services',
    topicSlug: 'ec2-ebs-ami-elb-asg',
    topicTitle: 'EC2, EBS, AMI, Load Balancing & Auto Scaling (Lectures 9–12)',
    relatedConceptSlug: 'amazon-ec2',
    sourceLectures: 'Lecture 09 (Draft + Security Clarification)',
    awsServices: ['Amazon EC2', 'AWS Systems Manager Session Manager / EC2 Instance Connect', 'Amazon EBS (Root)'],
    requiredResources: [
      'AWS Paid Plan or Free Plan account supporting small EC2 instances (e.g., t3.micro / t2.micro)',
      'Default VPC and subnet in your chosen Region',
    ],
    difficulty: 'beginner',
    estimatedMinutes: 30,
    verificationStatus: 'draft_pending_lab_test',
    verificationNote:
      'Derived from Draft Lecture 09 notes with official AWS security clarification replacing 0.0.0.0/0 SSH. Exact Free Tier eligible instance type (t3.micro vs t2.micro per Region) awaits practical verification.',
    costWarning: {
      hasPotentialCharges: true,
      potentialChargesSummary:
        'Launching EC2 creates billable compute capacity (billed per second/hour while Running), an attached gp3 EBS root volume (billed per GB-month even while Stopped), and an in-use Public IPv4 address (billed per hour if assigned).',
      chargeableResources: [
        'EC2 instance vCPU/memory runtime (e.g., t3.micro / t2.micro)',
        'Attached EBS root volume (typically 8 GB+ gp3)',
        'Public IPv4 address assigned to the instance while running',
      ],
      freeTierEligibility:
        'Free Plan credits ($100+ earned credits) or Paid Plan promotional credits/Always Free allowances may offset small tests if active—never assume free without checking Billing -> Free Tier for your exact instance type and Region.',
      regionConsiderations:
        'Verify Free Tier eligible AMI & instance types in your exact Region (e.g., ap-south-1 often uses t3.micro where t2.micro is absent).',
      durationAndDrivers: '30 minutes active test; terminating immediately after Step 4 keeps costs minimal.',
      cleanupGuaranteeNote:
        'You MUST Terminate the EC2 instance (not merely Stop it) and confirm its attached EBS root volume was removed so zero ongoing storage charges remain.',
    },
    safetyRules: [
      'Do NOT expose inbound SSH port 22 to 0.0.0.0/0 in any Security Group.',
      'Prefer AWS Systems Manager Session Manager (zero inbound ports) or EC2 Instance Connect scoped strictly to your trusted /32 IP.',
      'Verify instance state reaches Terminated before leaving the lab.',
    ],
    learningObjectives: [
      'Select an official Amazon Linux 2023 AMI and small instance type safely',
      'Connect via AWS Systems Manager Session Manager (zero inbound ports) or restricted EC2 Instance Connect',
      'Contrast Stop (halts compute charges, keeps EBS) vs Terminate (deletes instance & root EBS)',
    ],
    prerequisites: ['Complete Labs 1–3', 'Read Concept Draft: Amazon EC2'],
    diagramId: 'elb-asg-flow',
    diagramTitle: 'EC2 Compute, VPC Subnet & Security Boundary',
    diagramCaption:
      'Visual context showing EC2 instances operating within Availability Zone subnets inside a Regional VPC.',
    steps: [
      {
        id: 'lab4-step1',
        stepNumber: 1,
        stepKey: 'prepare-launch-parameters',
        title: 'Choose AMI, Instance Type & Least-Privilege Access Method',
        whatToDo:
          'In EC2 Console -> Launch an instance, choose Amazon Linux 2023 AMI (64-bit x86), select a Free Tier eligible micro instance (verify badge in your Region), and attach an IAM instance profile with AmazonSSMManagedInstanceCore (for Session Manager) OR restrict SSH strictly to My IP (/32).',
        whereToDoIt: 'AWS Management Console -> EC2 -> Instances -> Launch instances',
        whyItMatters:
          'Many beginner tutorials open SSH port 22 to 0.0.0.0/0 for convenience, exposing newly launched instances immediately to automated internet SSH brute-force bots.',
        howToVerify:
          'Before clicking Launch instance, inspect Network settings and confirm 0.0.0.0/0 does NOT appear anywhere on port 22/3389.',
        commands: [],
        expectedOutcome: 'Instance launches securely into Running state with Passed 2/2 status checks.',
        warningNote: 'Never click Launch with SSH open to Anywhere (0.0.0.0/0).',
      },
      {
        id: 'lab4-step2',
        stepNumber: 2,
        stepKey: 'connect-safely',
        title: 'Connect via Session Manager or Restricted EC2 Instance Connect',
        whatToDo:
          'Select your running instance -> Connect -> choose Session Manager (if SSM role attached) or EC2 Instance Connect (restricted to your IP/AWS Console IP range), and verify OS hostname/uptime.',
        whereToDoIt: 'AWS Management Console -> EC2 -> Instances -> Connect',
        whyItMatters:
          'Browser-based Session Manager avoids downloading .pem private keys onto local laptops and keeps inbound firewall ports completely closed.',
        howToVerify:
          'Run read-only OS inspection commands in the connected shell to confirm Amazon Linux 2023 prompt.',
        commands: [
          {
            id: 'lab4-cmd1',
            label: 'Inspect EC2 instance OS and uptime (safe read-only)',
            explanationBeforeCommand:
              'Verifies you are inside the running EC2 Linux guest OS by printing kernel/OS release and uptime.',
            language: 'bash',
            command: 'uname -a && uptime && cat /etc/os-release | head -n 4',
            illustrativeOutput:
              'Linux ip-172-31-10-42.ec2.internal 6.1.x #1 SMP ...\n 10:05:00 up 2 min,  1 user,  load average: 0.01, 0.02, 0.00\nNAME="Amazon Linux"\nVERSION="2023"',
            outputDisclaimer: 'Illustrative Linux EC2 output only.',
          },
        ],
        expectedOutcome: 'Interactive shell works securely without open 0.0.0.0/0 SSH rules.',
        warningNote: null,
      },
      {
        id: 'lab4-step3',
        stepNumber: 3,
        stepKey: 'stop-vs-terminate-demo',
        title: 'Observe Stop vs Terminate Lifecycle & Clean Up Completely',
        whatToDo:
          'Test Instance state -> Stop instance (observe compute pauses while attached EBS volume remains visible under Volumes), then choose Instance state -> Terminate instance to permanently delete the lab instance.',
        whereToDoIt: 'AWS Management Console -> EC2 -> Instances -> Instance state',
        whyItMatters:
          'Stopping an instance pauses compute billing, NOT EBS storage billing. Terminating deletes the instance and root EBS volume (when DeleteOnTermination is enabled).',
        howToVerify:
          'Wait until Instance state displays Terminated, and check EC2 -> Volumes to verify 0 leftover EBS volumes remain.',
        commands: [
          {
            id: 'lab4-cmd2',
            label: 'Verify no running or stopped lab EC2 instances remain (CloudShell)',
            explanationBeforeCommand:
              'Read-only AWS CLI check confirming zero running or stopped EC2 instances exist in your current Region.',
            language: 'bash',
            command:
              'aws ec2 describe-instances --filters "Name=instance-state-name,Values=pending,running,stopping,stopped" --query "Reservations[].Instances[].[InstanceId,State.Name]" --output table',
            illustrativeOutput: '-----------------------------------\n|        DescribeInstances        |\n+---------------------------------+',
            outputDisclaimer: 'Illustrative empty table output indicating zero active instances.',
          },
        ],
        expectedOutcome: 'Instance is Terminated and root EBS volume is automatically deleted.',
        warningNote:
          'DESTRUCTIVE ACTION: Terminating an EC2 instance permanently destroys local state and root volumes with DeleteOnTermination=true.',
      },
    ],
    troubleshooting: [
      {
        symptom: 'Session Manager Connect button is greyed out.',
        cause: 'IAM instance profile with AmazonSSMManagedInstanceCore was not attached or subnet has no outbound route to SSM endpoints.',
        resolution: 'Attach an IAM role with AmazonSSMManagedInstanceCore and wait 2–3 minutes for SSM Agent registration, or use EC2 Instance Connect Endpoint.',
      },
    ],
    cleanupChecklist: [
      {
        id: 'lab4-clean-1',
        label: 'Terminate the lab EC2 instance (status must reach Terminated, not Stopped)',
        verificationHint: 'EC2 -> Instances shows Terminated; `describe-instances` filter returns empty.',
        isCritical: true,
      },
      {
        id: 'lab4-clean-2',
        label: 'Verify zero unattached gp3 EBS volumes remain in EC2 -> Volumes',
        verificationHint: 'EC2 -> Elastic Block Store -> Volumes list is empty.',
        isCritical: true,
      },
      {
        id: 'lab4-clean-3',
        label: 'Delete any temporary Security Group or SSM test IAM role created only for this lab',
        verificationHint: 'EC2 -> Security Groups contains only the default VPC group.',
        isCritical: false,
      },
    ],
    officialReferences: [
      {
        label: 'Connect to Your Linux Instance (EC2 User Guide)',
        url: 'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/AccessingInstances.html',
        note: 'Official comparison of Session Manager, EC2 Instance Connect, and SSH.',
      },
      {
        label: 'AWS Public IPv4 Address Pricing Overview',
        url: 'https://aws.amazon.com/vpc/pricing/',
        note: 'Verify per-hour Public IPv4 charges on running instances.',
      },
    ],
    sortOrder: 4,
  },

  // =========================================================
  // LAB 5: Configuring EC2 Security Groups Safely
  // =========================================================
  {
    id: labId(5),
    slug: 'configuring-ec2-security-groups-safely',
    title: 'Lab 5: Configuring EC2 Security Groups Safely (Stateful Least-Privilege Firewalls)',
    summary:
      'Design tiered Security Groups without 0.0.0.0/0 SSH holes, practice Security Group-to-Security Group referencing, and verify rules cleanly via AWS CLI.',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-technology-and-services',
    domainTitle: 'Domain 3 — Cloud Technology and Services',
    topicSlug: 'ec2-ebs-ami-elb-asg',
    topicTitle: 'EC2, EBS, AMI, Load Balancing & Auto Scaling (Lectures 9–12)',
    relatedConceptSlug: 'amazon-ec2',
    sourceLectures: 'Lecture 09 (Security Clarification)',
    awsServices: ['Amazon EC2', 'Amazon VPC Security Groups'],
    requiredResources: ['Default VPC in your Region'],
    difficulty: 'beginner',
    estimatedMinutes: 20,
    verificationStatus: 'draft_pending_lab_test',
    verificationNote:
      'Security Group rules and stateful behavior verified against Amazon VPC Security Groups documentation; step walkthrough awaits live practical verification.',
    costWarning: {
      hasPotentialCharges: false,
      potentialChargesSummary:
        'Creating, inspecting, and deleting VPC Security Groups themselves incurs no direct AWS fee (though any EC2 instances attached to them incur compute/EBS/IPv4 charges).',
      chargeableResources: ['Optional EC2 test instances if you launch compute to verify traffic'],
      freeTierEligibility: 'VPC Security Groups have no per-hour charge.',
      regionConsiderations: 'Security Groups are scoped per VPC inside a single AWS Region.',
      durationAndDrivers: '20 minutes; zero compute required to build and inspect SG rules.',
      cleanupGuaranteeNote: 'Delete custom practice Security Groups cleanly at the end of the lab.',
    },
    safetyRules: [
      'Never configure 0.0.0.0/0 or ::/0 inbound access for SSH (TCP 22), RDP (TCP 3389), or database ports (3306, 5432, 6379).',
      'Use Security Group ID source referencing (`sg-xxxx`) rather than wide IP ranges for internal service tiers.',
    ],
    learningObjectives: [
      'Explain why EC2 Security Groups are stateful and Allow-only',
      'Reference a frontend/ALB Security Group ID inside a backend database/app Security Group',
      'Audit Security Groups via AWS CLI to flag accidental 0.0.0.0/0 administrative rules',
    ],
    prerequisites: ['Read Concept Draft: Amazon EC2', 'Complete Lab 3 (CloudShell)'],
    diagramId: 'elb-asg-flow',
    diagramTitle: 'Tiered Security Group Traffic Flow',
    diagramCaption:
      'Illustrates public HTTP/HTTPS entry at edge/load balancer while backend compute restricts inbound traffic strictly to upstream tiers.',
    steps: [
      {
        id: 'lab5-step1',
        stepNumber: 1,
        stepKey: 'create-web-tier-sg',
        title: 'Create Public Web-Tier & Private App-Tier Security Groups',
        whatToDo:
          'In EC2 -> Security Groups -> Create security group, create `LabWebSG` allowing inbound HTTPS (443) or HTTP (80) ONLY if public web traffic is intended (zero port 22!). Then create `LabBackendSG` with NO public internet inbound rules.',
        whereToDoIt: 'AWS Management Console -> EC2 -> Network & Security -> Security Groups',
        whyItMatters:
          'Separating web entry from backend services stops attackers from bypassing the frontend or database firewall directly from the internet.',
        howToVerify:
          'Inspect Inbound rules of `LabBackendSG`: confirm 0 rules reference `0.0.0.0/0`.',
        commands: [],
        expectedOutcome: 'Two clean Security Groups exist with no exposed administrative ports.',
        warningNote: 'Never add inbound SSH 0.0.0.0/0 to LabWebSG or LabBackendSG.',
      },
      {
        id: 'lab5-step2',
        stepNumber: 2,
        stepKey: 'chain-sg-reference',
        title: 'Allow Traffic Strictly from LabWebSG into LabBackendSG',
        whatToDo:
          'Edit `LabBackendSG` -> Inbound rules -> Add rule: Custom TCP port `8080`, Source = choose the Security Group ID of `LabWebSG` (`sg-...`), Description = `Allow only from LabWebSG`.',
        whereToDoIt: 'EC2 -> Security Groups -> LabBackendSG -> Edit inbound rules',
        whyItMatters:
          'Referencing a Security Group ID instead of IP addresses remains valid even as Auto Scaling launches and replaces instances with changing private IPs.',
        howToVerify:
          'Run `describe-security-groups` in CloudShell to verify the `UserIdGroupPairs` reference points cleanly to `LabWebSG` and no `0.0.0.0/0` SSH port 22 exists.',
        commands: [
          {
            id: 'lab5-cmd1',
            label: 'Audit custom Security Groups for port 22 exposure (read-only)',
            explanationBeforeCommand:
              'Queries your Security Groups and prints group names alongside their allowed inbound port ranges and CIDR/SG sources so you can catch exposed 0.0.0.0/0 rules.',
            language: 'bash',
            command:
              'aws ec2 describe-security-groups --group-names LabWebSG LabBackendSG --query "SecurityGroups[].{Name:GroupName,Id:GroupId,Rules:IpPermissions[].{From:FromPort,To:ToPort,Cidrs:IpRanges[].CidrIp,SGs:UserIdGroupPairs[].GroupId}}" --output json',
            illustrativeOutput:
              '[\n  {\n    "Name": "LabBackendSG",\n    "Id": "sg-0123example",\n    "Rules": [{ "From": 8080, "To": 8080, "Cidrs": [], "SGs": ["sg-0987web"] }]\n  }\n]',
            outputDisclaimer: 'Illustrative JSON structure only; group IDs match your account VPC.',
          },
        ],
        expectedOutcome: '`LabBackendSG` accepts TCP 8080 exclusively from instances wearing `LabWebSG`.',
        warningNote: null,
      },
      {
        id: 'lab5-step3',
        stepNumber: 3,
        stepKey: 'cleanup-sgs',
        title: 'Delete Temporary Lab Security Groups',
        whatToDo:
          'Delete `LabBackendSG` first (because it references `LabWebSG`), then delete `LabWebSG`. Note that the VPC `default` Security Group cannot be deleted.',
        whereToDoIt: 'EC2 -> Security Groups -> Actions -> Delete security groups',
        whyItMatters:
          'Security Groups referencing another group cannot be deleted out of order; practicing dependency cleanup prevents stuck resources.',
        howToVerify: 'Refresh Security Groups list and verify `LabWebSG` and `LabBackendSG` are gone.',
        commands: [],
        expectedOutcome: 'Only your original VPC Security Groups remain.',
        warningNote: null,
      },
    ],
    troubleshooting: [
      {
        symptom: 'DependencyViolation error when trying to delete LabWebSG.',
        cause: 'LabBackendSG still has an inbound rule referencing LabWebSG, or an EC2 instance/ENI still uses it.',
        resolution: 'Delete LabBackendSG (or remove its referencing rule) first, then delete LabWebSG.',
      },
    ],
    cleanupChecklist: [
      {
        id: 'lab5-clean-1',
        label: 'Delete LabBackendSG and LabWebSG in dependency order',
        verificationHint: 'EC2 -> Security Groups no longer shows LabBackendSG or LabWebSG.',
        isCritical: true,
      },
    ],
    officialReferences: [
      {
        label: 'Control Traffic with Amazon VPC Security Groups',
        url: 'https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html',
        note: 'Stateful rules, SG referencing, and least-privilege patterns.',
      },
    ],
    sortOrder: 5,
  },
];
