import type { GuidedLab } from './labs.types';

function labId(num: number): string {
  return `77777777-0000-4000-8000-${String(num).padStart(12, '0')}`;
}

export const guidedLabsPart2: GuidedLab[] = [
  // =========================================================
  // LAB 6: Creating & Attaching EBS Volumes
  // =========================================================
  {
    id: labId(6),
    slug: 'creating-and-attaching-ebs-volumes',
    title: 'Lab 6: Creating, Attaching & Mounting an Amazon EBS Volume',
    summary:
      'Provision a small gp3 EBS data volume in the exact same Availability Zone as an EC2 instance, attach it, inspect `lsblk` safely before formatting, and detach/delete cleanly.',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-technology-and-services',
    domainTitle: 'Domain 3 — Cloud Technology and Services',
    topicSlug: 'ec2-ebs-ami-elb-asg',
    topicTitle: 'EC2, EBS, AMI, Load Balancing & Auto Scaling (Lectures 9–12)',
    relatedConceptSlug: 'amazon-ebs',
    sourceLectures: 'Lecture 10 (Draft)',
    awsServices: ['Amazon EBS', 'Amazon EC2'],
    requiredResources: [
      'A temporary running Linux EC2 instance (launched safely per Lab 4) in a known Availability Zone',
    ],
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    verificationStatus: 'draft_pending_lab_test',
    verificationNote:
      'gp3 volume defaults (3,000 IOPS, 125 MB/s) verified against official EBS docs; OS block device naming (/dev/nvme1n1 vs /dev/xvdf) and mkfs/mount steps await practical lab verification.',
    costWarning: {
      hasPotentialCharges: true,
      potentialChargesSummary:
        'EBS volumes incur per-GB-month storage charges from the moment created until deleted—even while detached or while your EC2 instance is Stopped. Running EC2 and Public IPv4 also bill per hour.',
      chargeableResources: [
        'Extra gp3 EBS data volume (e.g., 2 GB–8 GB)',
        'Host EC2 instance compute + root EBS volume + Public IPv4 while testing',
      ],
      freeTierEligibility:
        'Verify Free Tier credit coverage or Always Free allowances (if any) under Billing -> Free Tier for EBS storage before creating extra volumes.',
      regionConsiderations:
        'EBS volumes are strictly Availability Zone-scoped: you MUST select the exact AZ (e.g., ap-south-1a) where your EC2 instance resides.',
      durationAndDrivers: '30 minutes active lab; keep volume small (e.g., 2 GB) and delete right after Step 4.',
      cleanupGuaranteeNote:
        'Unmount inside Linux, detach in EC2 Console, Delete Volume, and Terminate the temporary EC2 instance.',
    },
    safetyRules: [
      'Always check `sudo file -s <device>` before running `mkfs` so you never format an existing populated filesystem.',
      'Enable EBS volume encryption when storing sensitive data (even for learning, practicing default encryption builds safe habits).',
    ],
    learningObjectives: [
      'Match an EBS volume’s Availability Zone to its target EC2 instance',
      'Explain why `lsblk` and `file -s` inspect raw vs formatted devices before mounting',
      'Detach and delete EBS volumes cleanly so zero unattached billing lingers',
    ],
    prerequisites: ['Complete Lab 4', 'Read Concept Draft: Amazon EBS'],
    diagramId: 'elb-asg-flow',
    diagramTitle: 'AZ-Scoped EBS Attachment Architecture',
    diagramCaption:
      'EBS block volumes live inside a single Availability Zone and attach only to EC2 instances in that same AZ.',
    steps: [
      {
        id: 'lab6-step1',
        stepNumber: 1,
        stepKey: 'create-ebs-volume-same-az',
        title: 'Create a Small gp3 EBS Volume in the Instance’s Exact AZ',
        whatToDo:
          'Check the Availability Zone of your running test EC2 instance (e.g., us-east-1a), then open EC2 -> Volumes -> Create volume: Type `gp3`, Size `2` GiB, exact same Availability Zone, and optionally enable Encryption.',
        whereToDoIt: 'AWS Management Console -> EC2 -> Elastic Block Store -> Volumes -> Create volume',
        whyItMatters:
          'An EBS volume cannot span Availability Zones directly—attempting to attach across AZs fails because the instance will not appear in the attach dropdown.',
        howToVerify:
          'Wait until Volume state transitions from `creating` to `available` and confirm its Availability Zone matches your EC2 instance.',
        commands: [],
        expectedOutcome: '2 GiB gp3 volume sits `available` in the matching Availability Zone.',
        warningNote: 'Creating an unneeded 1,000 GiB volume instead of 2 GiB wastes credits unnecessarily—always double-check the Size field.',
      },
      {
        id: 'lab6-step2',
        stepNumber: 2,
        stepKey: 'attach-ebs-volume',
        title: 'Attach Volume to Running EC2 Instance',
        whatToDo:
          'Select your new volume -> Actions -> Attach volume -> pick your running EC2 instance -> leave recommended device name (`/dev/sdf` or `/dev/xvdf`).',
        whereToDoIt: 'AWS Management Console -> EC2 -> Volumes -> Actions -> Attach volume',
        whyItMatters:
          'Attaching connects the virtual block storage controller to the EC2 hypervisor, making the device visible to Linux (`nvme*` on Nitro instances).',
        howToVerify: 'Refresh Volumes and confirm Volume state changes to `in-use`.',
        commands: [],
        expectedOutcome: 'Volume is attached (`in-use`) to your EC2 instance.',
        warningNote: null,
      },
      {
        id: 'lab6-step3',
        stepNumber: 3,
        stepKey: 'inspect-format-mount',
        title: 'Inspect Device Safely, Format New Filesystem & Mount',
        whatToDo:
          'Inside your EC2 shell, run `lsblk` to spot the unmounted NVMe/xvd device, run `sudo file -s` to confirm it reports `: data` (empty), then format with XFS/ext4 and mount under `/mnt/lab-data`.',
        whereToDoIt: 'Connected EC2 Shell (Session Manager / EC2 Instance Connect)',
        whyItMatters:
          'On modern Nitro EC2 instances, `/dev/sdf` appears inside Linux as `/dev/nvme1n1`. Running `file -s` prevents accidentally erasing an existing disk.',
        howToVerify: 'Run `df -h /mnt/lab-data` to confirm the new 2G filesystem is mounted cleanly.',
        commands: [
          {
            id: 'lab6-cmd1',
            label: 'Inspect block devices before any destructive format',
            explanationBeforeCommand:
              'Lists block disks safely and inspects whether the newly attached device contains an existing filesystem (`: data` means raw/empty).',
            language: 'bash',
            command: 'lsblk && sudo file -s /dev/nvme1n1',
            illustrativeOutput:
              'NAME          MAJ:MIN RM SIZE RO TYPE MOUNTPOINTS\nnvme0n1       259:0    0   8G  0 disk\n└─nvme0n1p1   259:1    0   8G  0 part /\nnvme1n1       259:2    0   2G  0 disk\n/dev/nvme1n1: data',
            outputDisclaimer:
              'Illustrative output only — device name may appear as nvme1n1 or xvdf depending on instance family; verify exact name in lsblk first.',
          },
          {
            id: 'lab6-cmd2',
            label: 'Format ONLY an empty device and mount',
            explanationBeforeCommand:
              'Creates an ext4 filesystem on your new empty 2 GiB device (confirm device name from lsblk first!), creates `/mnt/lab-data`, and mounts it.',
            language: 'bash',
            command:
              'sudo mkfs -t ext4 /dev/nvme1n1 && sudo mkdir -p /mnt/lab-data && sudo mount /dev/nvme1n1 /mnt/lab-data && df -h /mnt/lab-data',
            illustrativeOutput:
              'Filesystem      Size  Used Avail Use% Mounted on\n/dev/nvme1n1    1.9G   24K  1.8G   1% /mnt/lab-data',
            outputDisclaimer: 'Illustrative Linux mount output.',
          },
        ],
        expectedOutcome: '2 GiB EBS volume is formatted, mounted, and writable.',
        warningNote:
          'DESTRUCTIVE COMMAND WARNING: `mkfs` wipes everything on the target device—never run it on `/dev/nvme0n1` or any partition already showing an existing filesystem.',
      },
      {
        id: 'lab6-step4',
        stepNumber: 4,
        stepKey: 'unmount-detach-delete',
        title: 'Unmount, Detach, Delete Volume & Terminate Instance',
        whatToDo:
          'Inside Linux run `sudo umount /mnt/lab-data`. In EC2 Console -> Volumes, Detach volume, wait until `available`, then Delete volume. Finally, Terminate the host EC2 instance.',
        whereToDoIt: 'EC2 Shell -> EC2 Console -> Volumes -> Instances',
        whyItMatters:
          'Unmounting cleanly flushes pending OS writes before detaching, and deleting the unattached volume stops per-GB-month EBS charges.',
        howToVerify: 'Verify both Volumes list and active Instances list are empty.',
        commands: [
          {
            id: 'lab6-cmd3',
            label: 'Unmount filesystem safely before detaching in Console',
            explanationBeforeCommand:
              'Flushes pending filesystem writes and cleanly detaches `/mnt/lab-data` from Linux.',
            language: 'bash',
            command: 'sudo umount /mnt/lab-data',
            illustrativeOutput: '(no output on clean unmount)',
            outputDisclaimer: 'Illustrative expected output.',
          },
        ],
        expectedOutcome: 'Zero EBS volumes or running EC2 instances remain.',
        warningNote: 'DESTRUCTIVE ACTION: Deleting the volume permanently erases its test data.',
      },
    ],
    troubleshooting: [
      {
        symptom: 'Volume cannot attach because EC2 instance is missing in the dropdown.',
        cause: 'Volume and EC2 instance are in different Availability Zones.',
        resolution: 'Delete the misplaced volume and create one in the instance’s exact Availability Zone (or restore from a Snapshot).',
      },
    ],
    cleanupChecklist: [
      {
        id: 'lab6-clean-1',
        label: 'Unmount, detach, and DELETE the 2 GiB test EBS volume',
        verificationHint: 'EC2 -> Volumes does not list the 2 GiB volume.',
        isCritical: true,
      },
      {
        id: 'lab6-clean-2',
        label: 'Terminate the temporary host EC2 instance',
        verificationHint: 'EC2 -> Instances shows Terminated.',
        isCritical: true,
      },
    ],
    officialReferences: [
      {
        label: 'Make an Amazon EBS Volume Available for Use on Linux',
        url: 'https://docs.aws.amazon.com/ebs/latest/userguide/ebs-using-volumes.html',
        note: 'Official lsblk, file -s, mkfs, and mount guidance.',
      },
    ],
    sortOrder: 6,
  },

  // =========================================================
  // LAB 7: Creating EBS Snapshots
  // =========================================================
  {
    id: labId(7),
    slug: 'creating-ebs-snapshots',
    title: 'Lab 7: Creating & Restoring Amazon EBS Snapshots Across AZs',
    summary:
      'Capture an incremental EBS Snapshot, restore a new EBS volume from that snapshot into a different Availability Zone, and delete test snapshots cleanly.',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-technology-and-services',
    domainTitle: 'Domain 3 — Cloud Technology and Services',
    topicSlug: 'ec2-ebs-ami-elb-asg',
    topicTitle: 'EC2, EBS, AMI, Load Balancing & Auto Scaling (Lectures 9–12)',
    relatedConceptSlug: 'amazon-ebs',
    sourceLectures: 'Lecture 10 (Draft)',
    awsServices: ['Amazon EBS Snapshots', 'Amazon S3 (Snapshot Backing)'],
    requiredResources: ['A tiny temporary EBS volume (e.g., 2 GiB gp3) in one AZ'],
    difficulty: 'beginner',
    estimatedMinutes: 25,
    verificationStatus: 'draft_pending_lab_test',
    verificationNote:
      'Snapshot creation and cross-AZ volume restore steps verified against official Amazon EBS Snapshots docs; practical lab execution awaits review.',
    costWarning: {
      hasPotentialCharges: true,
      potentialChargesSummary:
        'EBS Snapshots bill per GB-month of compressed incremental blocks stored in Amazon S3 (Standard tier), plus per-hour/GB charges for the source and restored EBS volumes until deleted.',
      chargeableResources: [
        'Source 2 GiB gp3 volume while active',
        'EBS Snapshot stored blocks in the Region',
        'Restored EBS volume created in second Availability Zone',
        'Do NOT enable Fast Snapshot Restore (FSR) during practice—FSR incurs significant hourly per-AZ charges',
      ],
      freeTierEligibility:
        'Check active Free Plan / promotional credit balance under Billing -> Free Tier for EBS Snapshots.',
      regionConsiderations:
        'Snapshots are stored Regionally in S3, so a snapshot taken from a volume in AZ-a can create a volume in AZ-b of the same Region.',
      durationAndDrivers: '25 minutes; delete snapshots and temporary volumes immediately at Step 4.',
      cleanupGuaranteeNote: 'Delete both the restored/source EBS volumes AND the EBS Snapshot cleanly.',
    },
    safetyRules: [
      'Leave Fast Snapshot Restore (FSR) disabled during learning labs to avoid unexpected hourly charges.',
      'Always verify snapshot deletion cleanly—untracked orphaned snapshots accumulate monthly storage charges silently.',
    ],
    learningObjectives: [
      'Capture a point-in-time EBS Snapshot and observe Regional S3-backed availability',
      'Create a new EBS volume from a snapshot inside a different Availability Zone',
      'Understand incremental snapshot billing and verify snapshot cleanup',
    ],
    prerequisites: ['Read Concept Draft: Amazon EBS', 'Complete Lab 6 or create a 2 GiB gp3 test volume'],
    diagramId: 'aws-global-infrastructure',
    diagramTitle: 'Regional EBS Snapshot Portability Across Availability Zones',
    diagramCaption:
      'While live EBS volumes stay in one AZ, EBS Snapshots are Regional so you can recreate volumes in any AZ in that Region.',
    steps: [
      {
        id: 'lab7-step1',
        stepNumber: 1,
        stepKey: 'create-snapshot',
        title: 'Create an EBS Snapshot of Your Test Volume',
        whatToDo:
          'In EC2 -> Volumes, select your small 2 GiB test volume -> Actions -> Create snapshot. Add tag `Name=concepts-lab-snapshot`, leave Fast Snapshot Restore disabled, and click Create snapshot.',
        whereToDoIt: 'AWS Management Console -> EC2 -> Elastic Block Store -> Volumes -> Create snapshot',
        whyItMatters:
          'Unlike hardware AZ replication, Snapshots capture point-in-time recovery checkpoints protecting against accidental deletion or OS corruption.',
        howToVerify:
          'Open EC2 -> Snapshots and wait until Snapshot status changes from `pending` to `completed`.',
        commands: [],
        expectedOutcome: 'Completed Regional EBS snapshot ready for restoration.',
        warningNote: 'Keep Fast Snapshot Restore OFF.',
      },
      {
        id: 'lab7-step2',
        stepNumber: 2,
        stepKey: 'restore-in-second-az',
        title: 'Restore a New Volume into a Different Availability Zone',
        whatToDo:
          'Select the completed snapshot -> Actions -> Create volume from snapshot -> select a DIFFERENT Availability Zone in the same Region (for example `b` if original was `a`) -> Create volume.',
        whereToDoIt: 'AWS Management Console -> EC2 -> Snapshots -> Create volume from snapshot',
        whyItMatters:
          'Restoring from snapshot is the standard AWS workflow to migrate block storage across Availability Zones or replicate to another Region.',
        howToVerify:
          'Open EC2 -> Volumes and confirm two separate volumes now appear in two different AZs.',
        commands: [],
        expectedOutcome: 'Volume successfully cloned across Availability Zones inside the Region.',
        warningNote: null,
      },
      {
        id: 'lab7-step3',
        stepNumber: 3,
        stepKey: 'delete-volumes-and-snapshot',
        title: 'Delete Temporary Volumes & Delete Snapshot',
        whatToDo:
          'Delete both temporary EBS volumes in EC2 -> Volumes, then open EC2 -> Snapshots -> select `concepts-lab-snapshot` -> Actions -> Delete snapshot.',
        whereToDoIt: 'EC2 -> Volumes & EC2 -> Snapshots',
        whyItMatters:
          'Deleting a source EBS volume does NOT delete its snapshots—each snapshot remains billed until explicitly deleted.',
        howToVerify:
          'Verify via AWS CLI `describe-snapshots --owner-ids self` that `concepts-lab-snapshot` is no longer present.',
        commands: [
          {
            id: 'lab7-cmd1',
            label: 'Verify self-owned snapshots list is clean',
            explanationBeforeCommand:
              'Lists any remaining EBS snapshots owned by your AWS account in the active Region.',
            language: 'bash',
            command:
              'aws ec2 describe-snapshots --owner-ids self --query "Snapshots[].[SnapshotId,VolumeSize,StartTime]" --output table',
            illustrativeOutput: '---------------------------------------\n|          DescribeSnapshots          |\n+-------------------------------------+',
            outputDisclaimer: 'Illustrative empty output once lab snapshots are deleted.',
          },
        ],
        expectedOutcome: 'All temporary volumes and snapshots removed cleanly.',
        warningNote: 'DESTRUCTIVE ACTION: Deleted snapshots cannot be recovered unless Recycle Bin retention is enabled.',
      },
    ],
    troubleshooting: [
      {
        symptom: 'Cannot delete snapshot with message "in use by AMI".',
        cause: 'The snapshot backs a registered Amazon Machine Image (AMI).',
        resolution: 'Deregister the associated AMI first (see Lab 8), then delete the snapshot.',
      },
    ],
    cleanupChecklist: [
      {
        id: 'lab7-clean-1',
        label: 'Delete source and restored EBS volumes',
        verificationHint: 'EC2 -> Volumes list shows 0 lab volumes.',
        isCritical: true,
      },
      {
        id: 'lab7-clean-2',
        label: 'Delete the test EBS snapshot',
        verificationHint: 'EC2 -> Snapshots (`Owned by me`) returns empty.',
        isCritical: true,
      },
    ],
    officialReferences: [
      {
        label: 'Create Amazon EBS Snapshots',
        url: 'https://docs.aws.amazon.com/ebs/latest/userguide/ebs-creating-snapshot.html',
        note: 'Incremental S3 snapshot storage and cross-AZ/Region restore details.',
      },
    ],
    sortOrder: 7,
  },

  // =========================================================
  // LAB 8: Creating an AMI & Launching From It
  // =========================================================
  {
    id: labId(8),
    slug: 'creating-custom-ami-and-launching',
    title: 'Lab 8: Creating a Custom AMI & Launching a Cloned EC2 Instance',
    summary:
      'Capture a configured EC2 instance as a Custom AMI, launch a cloned instance from that AMI, and execute proper two-step cleanup (Deregister AMI + Delete Backing Snapshot).',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-technology-and-services',
    domainTitle: 'Domain 3 — Cloud Technology and Services',
    topicSlug: 'ec2-ebs-ami-elb-asg',
    topicTitle: 'EC2, EBS, AMI, Load Balancing & Auto Scaling (Lectures 9–12)',
    relatedConceptSlug: 'amazon-machine-images',
    sourceLectures: 'Lecture 11 (Draft + Destructive Command Safety Clarification)',
    awsServices: ['Amazon EC2', 'Amazon Machine Image (AMI)', 'Amazon EBS Snapshots'],
    requiredResources: ['A temporary running Linux EC2 instance configured with nginx or a harmless test marker file'],
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    verificationStatus: 'draft_pending_lab_test',
    verificationNote:
      'Verified against official AWS AMI Deregister docs confirming backing EBS snapshots remain billed unless separately deleted; destructive shell wipe scripts removed and replaced with explicit safety guidance.',
    costWarning: {
      hasPotentialCharges: true,
      potentialChargesSummary:
        'Creating a Custom AMI automatically creates backing EBS Snapshots (billed per GB-month until deleted), and launching both original + cloned EC2 instances incurs compute/EBS/Public IPv4 charges.',
      chargeableResources: [
        'Original and cloned EC2 compute + Public IPv4',
        'Backing EBS snapshot(s) created automatically inside the AMI',
      ],
      freeTierEligibility: 'Check current Free Plan / promotional credit coverage in Billing Console.',
      regionConsiderations: 'AMIs are Regional resources (visible only inside the Region where created unless copied).',
      durationAndDrivers: '30 minutes; terminate BOTH EC2 instances, deregister AMI, AND delete its snapshot.',
      cleanupGuaranteeNote:
        'Remember AWS rule: Deregistering an AMI does NOT automatically delete its backing EBS snapshots unless explicitly checked or deleted afterward.',
    },
    safetyRules: [
      'Do NOT run blanket `rm -rf` cleanup commands on `/etc`, `/var/log`, or `~/.ssh` from unverified scripts—removing system configs breaks booting or locks access.',
      'Never include private API keys, `.env` secrets, or personal SSH keys inside a shared AMI.',
    ],
    learningObjectives: [
      'Create a custom AMI from a configured EC2 instance',
      'Launch a new cloned EC2 instance using My AMIs and verify identical state',
      'Perform complete two-stage AMI cleanup: Deregister AMI + Delete Backing Snapshot',
    ],
    prerequisites: ['Complete Lab 4', 'Read Concept Draft: Amazon Machine Images (AMI)'],
    diagramId: 'elb-asg-flow',
    diagramTitle: 'Golden AMI Blueprint -> Multi-Instance Provisioning',
    diagramCaption:
      'Auto Scaling Groups and repeatable launches instantiate identical EC2 nodes from a Golden AMI.',
    steps: [
      {
        id: 'lab8-step1',
        stepNumber: 1,
        stepKey: 'prepare-golden-instance',
        title: 'Create a Harmless State File on Source EC2 Instance',
        whatToDo:
          'On your running test EC2 instance (launched safely per Lab 4), create a harmless demo text file (such as `/tmp/ami-check.txt` or a simple index page) without storing any secrets.',
        whereToDoIt: 'Connected EC2 Shell',
        whyItMatters:
          'Verifying a known file on the cloned instance proves the AMI captured filesystem state accurately without running risky server edits.',
        howToVerify: 'Verify `/tmp/ami-check.txt` exists via `cat /tmp/ami-check.txt`.',
        commands: [
          {
            id: 'lab8-cmd1',
            label: 'Create non-sensitive AMI verification marker',
            explanationBeforeCommand:
              'Writes a harmless timestamp line inside `/tmp/ami-check.txt` on the source instance.',
            language: 'bash',
            command: 'echo "ConceptsIn5 AMI Blueprint Check" | sudo tee /opt/ami-check.txt',
            illustrativeOutput: 'ConceptsIn5 AMI Blueprint Check',
            outputDisclaimer: 'Illustrative terminal output.',
          },
        ],
        expectedOutcome: 'Marker file exists under `/opt/ami-check.txt`.',
        warningNote: 'Never run blind `rm -rf` wipe commands over `/etc` or `/var/log` on an active server.',
      },
      {
        id: 'lab8-step2',
        stepNumber: 2,
        stepKey: 'create-custom-ami',
        title: 'Create the Custom AMI (Images -> Create image)',
        whatToDo:
          'In EC2 Console -> select your source instance -> Actions -> Image and templates -> Create image -> name it `concepts-demo-ami`, note the Snapshot created.',
        whereToDoIt: 'AWS Management Console -> EC2 -> Instances -> Actions -> Image and templates -> Create image',
        whyItMatters:
          'AWS creates an EBS snapshot of the root volume and registers an AMI blueprint referencing it.',
        howToVerify:
          'Open EC2 -> AMIs -> wait until Status reads `available` (~2–4 minutes) and note the Snapshot ID under Block devices.',
        commands: [],
        expectedOutcome: 'Custom AMI `concepts-demo-ami` reaches `available` status.',
        warningNote: null,
      },
      {
        id: 'lab8-step3',
        stepNumber: 3,
        stepKey: 'launch-from-ami',
        title: 'Launch a Cloned EC2 Instance from Your Custom AMI',
        whatToDo:
          'Select `concepts-demo-ami` -> Launch instance from AMI -> choose micro size + safe access (no 0.0.0.0/0 SSH) -> connect and verify `cat /opt/ami-check.txt`.',
        whereToDoIt: 'EC2 -> AMIs -> Launch instance from AMI',
        whyItMatters:
          'Proves new instances boot immediately with your pre-baked state without manual reinstallation.',
        howToVerify: 'Cloned instance displays `ConceptsIn5 AMI Blueprint Check`.',
        commands: [],
        expectedOutcome: 'Cloned instance reproduces exact source configuration.',
        warningNote: null,
      },
      {
        id: 'lab8-step4',
        stepNumber: 4,
        stepKey: 'two-step-ami-cleanup',
        title: 'Execute Two-Step Cleanup (Terminate Instances -> Deregister AMI -> Delete Snapshot)',
        whatToDo:
          '1) Terminate BOTH the original and cloned EC2 instances. 2) In EC2 -> AMIs, select `concepts-demo-ami` -> Actions -> Deregister AMI (check Delete associated snapshots if shown, OR delete manually next). 3) In EC2 -> Snapshots, verify and delete the backing snapshot!',
        whereToDoIt: 'EC2 Console -> Instances -> AMIs -> Snapshots',
        whyItMatters:
          'Per official AWS documentation, deregistering an AMI alone leaves its backing EBS snapshot behind—continuing monthly snapshot charges until you delete the snapshot.',
        howToVerify:
          'Check EC2 -> AMIs (Owned by me) AND EC2 -> Snapshots (Owned by me) both show zero test items.',
        commands: [],
        expectedOutcome: 'Zero EC2 instances, zero AMIs, and zero orphaned backing snapshots remain.',
        warningNote: 'CRITICAL CLEANUP: Always delete the backing snapshot after deregistering an AMI.',
      },
    ],
    troubleshooting: [
      {
        symptom: 'Deleting Snapshot fails saying "Currently in use by ami-xxxx".',
        cause: 'You attempted to delete the EBS Snapshot before deregistering the AMI.',
        resolution: 'Deregister the AMI first in EC2 -> AMIs, wait 10 seconds, then delete the snapshot.',
      },
    ],
    cleanupChecklist: [
      {
        id: 'lab8-clean-1',
        label: 'Terminate BOTH original and cloned EC2 instances',
        verificationHint: 'EC2 -> Instances shows Terminated for both.',
        isCritical: true,
      },
      {
        id: 'lab8-clean-2',
        label: 'Deregister custom AMI concepts-demo-ami',
        verificationHint: 'EC2 -> AMIs (`Owned by me`) is empty.',
        isCritical: true,
      },
      {
        id: 'lab8-clean-3',
        label: 'Delete the AMI’s backing EBS Snapshot',
        verificationHint: 'EC2 -> Snapshots (`Owned by me`) shows 0 snapshots.',
        isCritical: true,
      },
    ],
    officialReferences: [
      {
        label: 'Deregister Your Amazon EC2 AMI',
        url: 'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/deregister-ami.html',
        note: 'Explains why associated EBS snapshots must also be deleted to avoid charges.',
      },
    ],
    sortOrder: 8,
  },

  // =========================================================
  // LAB 9: Creating an Application Load Balancer
  // =========================================================
  {
    id: labId(9),
    slug: 'creating-application-load-balancer',
    title: 'Lab 9: Creating an Application Load Balancer (ALB) & Target Health Checks',
    summary:
      'Deploy two simple web targets across two Availability Zones, chain Security Groups cleanly so traffic enters strictly via the ALB, test health check failover, and delete ALB/targets cleanly.',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-technology-and-services',
    domainTitle: 'Domain 3 — Cloud Technology and Services',
    topicSlug: 'ec2-ebs-ami-elb-asg',
    topicTitle: 'EC2, EBS, AMI, Load Balancing & Auto Scaling (Lectures 9–12)',
    relatedConceptSlug: 'elb-and-auto-scaling',
    sourceLectures: 'Lecture 12 (Draft)',
    awsServices: ['Elastic Load Balancing (ALB)', 'Target Groups', 'Amazon EC2', 'VPC Security Groups'],
    requiredResources: [
      'Default VPC with at least 2 Availability Zones/Subnets',
      '2 small test EC2 web instances (with simple User Data HTTP welcome page)',
    ],
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    verificationStatus: 'draft_pending_lab_test',
    verificationNote:
      'ALB Listener, Target Group health check, and Security Group chaining concepts verified against official AWS ELB documentation; live step click-through awaits test.',
    costWarning: {
      hasPotentialCharges: true,
      potentialChargesSummary:
        'Provisioning an Application Load Balancer incurs hourly running charges PLUS Load Balancer Capacity Unit (LCU) charges immediately—even with zero visitors—in addition to the two backend EC2 instances and their EBS/Public IPv4 usage.',
      chargeableResources: [
        'Application Load Balancer (hourly base rate + LCU usage)',
        '2 EC2 backend instances + gp3 root volumes + Public IPv4 (if assigned)',
      ],
      freeTierEligibility:
        'Check Billing -> Free Tier credits; an idle ALB continues billing hourly until explicitly deleted.',
      regionConsiderations:
        'An Internet-facing ALB requires selecting at least two public subnets in different Availability Zones inside your Region.',
      durationAndDrivers: '35 minutes; delete the ALB IMMEDIATELY after verifying Step 3.',
      cleanupGuaranteeNote:
        'Delete the Application Load Balancer FIRST, then delete the Target Group, then terminate both EC2 instances, then delete custom SGs.',
    },
    safetyRules: [
      'Do NOT expose backend EC2 HTTP/SSH directly to 0.0.0.0/0—restrict backend TCP 80 strictly to the ALB Security Group ID.',
      'Delete the Load Balancer immediately when finished so hourly ELB charges do not accumulate overnight.',
    ],
    learningObjectives: [
      'Configure an ALB Target Group with HTTP health checks across two AZs',
      'Chain Security Groups (`LabAlbSG` -> `LabTargetsSG`) so targets stay shielded from direct public hits',
      'Observe ALB routing strictly to `healthy` targets and verify ordered cleanup',
    ],
    prerequisites: ['Complete Labs 4 & 5', 'Read Concept Draft: ELB & Auto Scaling Groups'],
    diagramId: 'elb-asg-flow',
    diagramTitle: 'Application Load Balancer -> Multi-AZ Target Group Routing',
    diagramCaption:
      'Interactive diagram demonstrating ALB health checks routing requests away from an unhealthy target.',
    steps: [
      {
        id: 'lab9-step1',
        stepNumber: 1,
        stepKey: 'create-chained-sgs-and-targets',
        title: 'Prepare Chained Security Groups & Two Web Targets Across Two AZs',
        whatToDo:
          'Create `LabAlbSG` (allow inbound HTTP 80 from `0.0.0.0/0` for public demo access). Create `LabTargetsSG` (allow inbound TCP 80 ONLY from `LabAlbSG`). Launch 2 micro EC2 instances in two different AZs using `LabTargetsSG` and a harmless User Data script starting Python/httpd serving the instance AZ/hostname.',
        whereToDoIt: 'AWS Management Console -> EC2 -> Security Groups & Instances',
        whyItMatters:
          'Visitors hit the ALB DNS endpoint cleanly while backend instances reject direct HTTP bypass attempts.',
        howToVerify:
          'Confirm both EC2 instances reach `2/2 checks passed` across two different Availability Zones.',
        commands: [],
        expectedOutcome: 'Two healthy web targets shielded behind `LabTargetsSG`.',
        warningNote: 'Never reuse open SSH `0.0.0.0/0` on either Security Group.',
      },
      {
        id: 'lab9-step2',
        stepNumber: 2,
        stepKey: 'create-tg-and-alb',
        title: 'Create Target Group & Application Load Balancer',
        whatToDo:
          'In EC2 -> Target Groups -> Create target group (`Instances`, `HTTP:80`, Health check path `/`), register both EC2 instances. Then in EC2 -> Load Balancers -> Create Application Load Balancer (`Internet-facing`, select 2 AZ public subnets, attach `LabAlbSG`, HTTP:80 Listener forwarding to your Target Group).',
        whereToDoIt: 'EC2 Console -> Target Groups & Load Balancers',
        whyItMatters:
          'Separating the Target Group from the ALB Listener lets the ALB continuously probe target health (`/`) independently.',
        howToVerify:
          'Wait until ALB State reads `Active` AND both targets show Health status `healthy` in Target Group -> Targets, then open `http://<alb-dns-name>` in your browser.',
        commands: [],
        expectedOutcome: 'Refreshing the ALB DNS URL alternates cleanly between Target 1 and Target 2.',
        warningNote: 'ALB hourly charges begin as soon as the ALB provisions.',
      },
      {
        id: 'lab9-step3',
        stepNumber: 3,
        stepKey: 'cleanup-alb-order',
        title: 'Delete ALB, Target Group, EC2 Targets & SGs in Dependency Order',
        whatToDo:
          '1) EC2 -> Load Balancers -> Delete `LabALB`. 2) Wait a few seconds, then EC2 -> Target Groups -> Delete Target Group. 3) Terminate both EC2 instances. 4) Delete `LabTargetsSG`, then `LabAlbSG`.',
        whereToDoIt: 'EC2 Console -> Load Balancers -> Target Groups -> Instances -> Security Groups',
        whyItMatters:
          'Deleting in reverse dependency order releases network interfaces cleanly so Security Groups unlock without errors.',
        howToVerify:
          'Run `aws elbv2 describe-load-balancers` in CloudShell and verify zero load balancers remain.',
        commands: [
          {
            id: 'lab9-cmd1',
            label: 'Confirm zero ELBv2 load balancers remain in active Region',
            explanationBeforeCommand:
              'Lists any Application or Network Load Balancers remaining in your current Region.',
            language: 'bash',
            command: 'aws elbv2 describe-load-balancers --query "LoadBalancers[].LoadBalancerName" --output table',
            illustrativeOutput: '--------------------------\n|  DescribeLoadBalancers |\n+------------------------+',
            outputDisclaimer: 'Illustrative empty output once your lab ALB is deleted.',
          },
        ],
        expectedOutcome: 'ALB, Target Group, EC2 instances, and custom SGs are completely gone.',
        warningNote: 'Ensure ALB status disappears completely before ending your session.',
      },
    ],
    troubleshooting: [
      {
        symptom: 'Targets remain stuck in `unhealthy` state.',
        cause: 'LabTargetsSG misses port 80 inbound from LabAlbSG, or the EC2 web service failed to listen on port 80 path `/`.',
        resolution: 'Confirm LabTargetsSG permits TCP 80 from LabAlbSG and health check path `/` returns HTTP 200.',
      },
    ],
    cleanupChecklist: [
      {
        id: 'lab9-clean-1',
        label: 'Delete the Application Load Balancer',
        verificationHint: 'EC2 -> Load Balancers is empty (`describe-load-balancers` returns empty).',
        isCritical: true,
      },
      {
        id: 'lab9-clean-2',
        label: 'Delete the Target Group and Terminate BOTH EC2 instances',
        verificationHint: 'EC2 -> Target Groups & Instances confirm zero active items.',
        isCritical: true,
      },
      {
        id: 'lab9-clean-3',
        label: 'Delete LabTargetsSG and LabAlbSG',
        verificationHint: 'Only default VPC Security Group remains.',
        isCritical: false,
      },
    ],
    officialReferences: [
      {
        label: 'Create an Application Load Balancer (AWS ELB User Guide)',
        url: 'https://docs.aws.amazon.com/elasticloadbalancing/latest/application/create-application-load-balancer.html',
        note: 'Official ALB listener, subnets, and Target Group walkthrough.',
      },
    ],
    sortOrder: 9,
  },

  // =========================================================
  // LAB 10: Configuring an Auto Scaling Group
  // =========================================================
  {
    id: labId(10),
    slug: 'configuring-auto-scaling-group',
    title: 'Lab 10: Configuring an EC2 Auto Scaling Group (Launch Template & Health Replacement)',
    summary:
      'Build a versioned EC2 Launch Template, create an Auto Scaling Group (`Min=1, Desired=1, Max=2`) with ELB health checks optional/explained, test self-healing instance replacement, and clean up via force-delete or scale-to-zero.',
    pathSlug: 'aws-cloud-practitioner-clf-c02',
    domainSlug: 'cloud-technology-and-services',
    domainTitle: 'Domain 3 — Cloud Technology and Services',
    topicSlug: 'ec2-ebs-ami-elb-asg',
    topicTitle: 'EC2, EBS, AMI, Load Balancing & Auto Scaling (Lectures 9–12)',
    relatedConceptSlug: 'elb-and-auto-scaling',
    sourceLectures: 'Lecture 12 (Draft + AWS ASG Health Check Clarification)',
    awsServices: ['EC2 Auto Scaling', 'EC2 Launch Templates', 'Amazon EC2', 'Amazon CloudWatch'],
    requiredResources: ['Default VPC with multiple Availability Zone subnets'],
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    verificationStatus: 'draft_pending_lab_test',
    verificationNote:
      'ELB health-check opt-in behavior and ASG `--force-delete` cleanup verified against official AWS EC2 Auto Scaling API & CLI docs; practical console test pending.',
    costWarning: {
      hasPotentialCharges: true,
      potentialChargesSummary:
        'An Auto Scaling Group automatically launches and replaces live EC2 instances (+ EBS volumes + Public IPv4)—meaning if you terminate an instance manually BEFORE deleting or scaling the ASG to 0, Auto Scaling will immediately launch a replacement instance and continue billing!',
      chargeableResources: [
        'Every active EC2 instance launched by the ASG (`Desired` count * EC2 + EBS + Public IPv4)',
        'ALB hourly/LCU charges if optionally attached to an ALB Target Group',
      ],
      freeTierEligibility:
        'Keep `Min=1, Desired=1, Max=2` during learning; verify Free Plan / credit coverage in Billing Console.',
      regionConsiderations:
        'Select at least 2 Availability Zone subnets inside your Region so Auto Scaling distributes replacement capacity across AZs.',
      durationAndDrivers: '35 minutes; ALWAYS delete the Auto Scaling Group (do not just terminate individual EC2 instances!).',
      cleanupGuaranteeNote:
        'Delete the Auto Scaling Group itself (or set Min=0, Desired=0 first) BEFORE verifying `Running = 0`, then delete the Launch Template.',
    },
    safetyRules: [
      'Keep Maximum capacity capped (`Max=2`) during practice labs to prevent runaway scaling costs.',
      'Never just terminate an ASG-managed EC2 instance as cleanup—Auto Scaling will immediately replace it until the ASG is deleted or scaled to 0.',
    ],
    learningObjectives: [
      'Separate Launch Template (blueprint parameters) from Auto Scaling Group (capacity & scaling rules)',
      'Explain why ELB health checks must be explicitly enabled on an ASG attached to an ALB',
      'Observe automatic self-healing replacement and execute true ASG deletion cleanup',
    ],
    prerequisites: ['Complete Labs 4 & 9', 'Read Concept Draft: ELB & Auto Scaling Groups'],
    diagramId: 'elb-asg-flow',
    diagramTitle: 'Interactive ALB + Multi-AZ Auto Scaling Group Architecture',
    diagramCaption:
      'Simulate traffic spikes and Instance 1 failure to see Desired capacity replacement in action.',
    steps: [
      {
        id: 'lab10-step1',
        stepNumber: 1,
        stepKey: 'create-launch-template',
        title: 'Create a Safe EC2 Launch Template',
        whatToDo:
          'In EC2 -> Launch Templates -> Create launch template, configure Amazon Linux 2023 AMI, micro instance type, and a Security Group with zero 0.0.0.0/0 SSH rules.',
        whereToDoIt: 'AWS Management Console -> EC2 -> Instances -> Launch Templates',
        whyItMatters:
          'Auto Scaling Groups require Launch Templates to know exact AMI, instance size, and Security Group settings when launching replacement instances automatically.',
        howToVerify: 'Launch Template shows Version 1 (Default) created cleanly.',
        commands: [],
        expectedOutcome: 'Versioned Launch Template ready for Auto Scaling.',
        warningNote: null,
      },
      {
        id: 'lab10-step2',
        stepNumber: 2,
        stepKey: 'create-asg-min-desired-max',
        title: 'Create Auto Scaling Group (`Min=1, Desired=1, Max=2`)',
        whatToDo:
          'In EC2 -> Auto Scaling Groups -> Create Auto Scaling group -> pick your Launch Template -> select 2 AZ subnets -> optionally enable ELB health checks if attached to a Target Group -> set Desired=1, Min=1, Max=2 -> Create.',
        whereToDoIt: 'EC2 Console -> Auto Scaling -> Auto Scaling Groups -> Create Auto Scaling group',
        whyItMatters:
          'Even when attached to an ALB Target Group, AWS Auto Scaling defaults to EC2 status checks only unless you explicitly turn on ELB health checks.',
        howToVerify:
          'Inspect Activity history inside the ASG and confirm 1 `Successful` launch placed an EC2 instance into `InService`.',
        commands: [],
        expectedOutcome: 'ASG maintains exactly 1 `InService` EC2 instance automatically.',
        warningNote: 'Keep Max capacity strictly at 2 during labs.',
      },
      {
        id: 'lab10-step3',
        stepNumber: 3,
        stepKey: 'test-self-healing',
        title: 'Observe Automatic Self-Healing Replacement',
        whatToDo:
          'In EC2 -> Instances, terminate the ASG-managed EC2 instance intentionally, then watch EC2 -> Auto Scaling Groups -> Activity tab over ~1–2 minutes.',
        whereToDoIt: 'EC2 -> Instances -> Terminate -> Watch ASG Activity Tab',
        whyItMatters:
          'Demonstrates why an ASG enforces Desired=1 automatically—and why terminating an EC2 node alone NEVER cleans up an Auto Scaling Group!',
        howToVerify:
          'Activity tab logs `Terminating EC2 instance` followed automatically by `Launching a new EC2 instance` back to `Desired=1`.',
        commands: [],
        expectedOutcome: 'You directly witness ASG self-healing maintain Desired capacity.',
        warningNote: null,
      },
      {
        id: 'lab10-step4',
        stepNumber: 4,
        stepKey: 'delete-asg-and-template',
        title: 'Delete Auto Scaling Group (True Cleanup) & Launch Template',
        whatToDo:
          'In EC2 -> Auto Scaling Groups -> select your ASG -> Delete (or via CloudShell run `delete-auto-scaling-group --force-delete`), wait until the managed EC2 instance reaches `Terminated`, then delete the Launch Template.',
        whereToDoIt: 'EC2 Console -> Auto Scaling Groups -> Launch Templates',
        whyItMatters:
          'Deleting the ASG (with force-delete or scaling Desired=Min=0 first) stops replacement loops and terminates managed instances cleanly.',
        howToVerify:
          'Verify `describe-auto-scaling-groups` and active `describe-instances` both return empty.',
        commands: [
          {
            id: 'lab10-cmd1',
            label: 'Confirm zero Auto Scaling Groups remain (read-only verification)',
            explanationBeforeCommand:
              'Checks that your practice Auto Scaling Group is completely deleted (deleting takes ~1–2 minutes while instances terminate).',
            language: 'bash',
            command:
              'aws autoscaling describe-auto-scaling-groups --query "AutoScalingGroups[].[AutoScalingGroupName,DesiredCapacity,Status]" --output table',
            illustrativeOutput: '-----------------------------------\n|    DescribeAutoScalingGroups    |\n+---------------------------------+',
            outputDisclaimer: 'Illustrative empty table once ASG deletion completes.',
          },
        ],
        expectedOutcome: 'Zero ASGs, zero Launch Templates, and zero managed EC2 instances remain.',
        warningNote: 'DESTRUCTIVE ACTION: Deleting the ASG terminates all EC2 instances it owns.',
      },
    ],
    troubleshooting: [
      {
        symptom: 'Terminated EC2 instances keep reappearing automatically.',
        cause: 'The Auto Scaling Group still exists with Min >= 1 / Desired >= 1.',
        resolution: 'Delete the Auto Scaling Group directly in EC2 -> Auto Scaling Groups (or set Min=0 and Desired=0 first).',
      },
    ],
    cleanupChecklist: [
      {
        id: 'lab10-clean-1',
        label: 'Delete the Auto Scaling Group (wait until Status disappears, not Delete in progress)',
        verificationHint: 'EC2 -> Auto Scaling Groups is empty.',
        isCritical: true,
      },
      {
        id: 'lab10-clean-2',
        label: 'Confirm all ASG-launched EC2 instances and gp3 volumes reach Terminated / deleted',
        verificationHint: 'EC2 -> Instances shows 0 Running/Stopped and Volumes shows 0.',
        isCritical: true,
      },
      {
        id: 'lab10-clean-3',
        label: 'Delete the EC2 Launch Template and any lab Security Group',
        verificationHint: 'EC2 -> Launch Templates has 0 test templates.',
        isCritical: false,
      },
    ],
    officialReferences: [
      {
        label: 'Delete Your Auto Scaling Infrastructure (AWS Docs)',
        url: 'https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-delete-auto-scaling-group.html',
        note: 'Official scale-to-zero and force-delete cleanup steps.',
      },
      {
        label: 'Health Checks for Auto Scaling Instances',
        url: 'https://docs.aws.amazon.com/autoscaling/ec2/userguide/healthcheck.html',
        note: 'Explains why ELB health checks must be explicitly enabled.',
      },
    ],
    sortOrder: 10,
  },
];
