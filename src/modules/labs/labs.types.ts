export type LabDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type LabVerificationStatus =
  | 'verified_tested'
  | 'verified_reference_pending_lab_test'
  | 'draft_pending_lab_test';

export type LabAttemptStatus = 'not_started' | 'in_progress' | 'completed';

export interface LabCostWarning {
  hasPotentialCharges: boolean;
  potentialChargesSummary: string;
  chargeableResources: string[];
  freeTierEligibility: string;
  regionConsiderations: string;
  durationAndDrivers: string;
  cleanupGuaranteeNote: string;
}

export interface LabCommandExample {
  id: string;
  label: string;
  explanationBeforeCommand: string;
  language: 'bash' | 'json' | 'text';
  command: string;
  illustrativeOutput: string;
  outputDisclaimer: string;
}

export interface LabStepItem {
  id: string;
  stepNumber: number;
  stepKey: string;
  title: string;
  whatToDo: string;
  whereToDoIt: string;
  whyItMatters: string;
  howToVerify: string;
  commands: LabCommandExample[];
  expectedOutcome: string;
  warningNote: string | null;
}

export interface LabTroubleshootingItem {
  symptom: string;
  cause: string;
  resolution: string;
}

export interface LabCleanupItem {
  id: string;
  label: string;
  verificationHint: string;
  isCritical: boolean;
}

export interface GuidedLab {
  id: string;
  slug: string;
  title: string;
  summary: string;
  pathSlug: string;
  domainSlug: string;
  domainTitle: string;
  topicSlug: string;
  topicTitle: string;
  relatedConceptSlug: string;
  sourceLectures: string;
  awsServices: string[];
  requiredResources: string[];
  difficulty: LabDifficulty;
  estimatedMinutes: number;
  verificationStatus: LabVerificationStatus;
  verificationNote: string;
  costWarning: LabCostWarning;
  safetyRules: string[];
  learningObjectives: string[];
  prerequisites: string[];
  diagramId: string;
  diagramTitle: string;
  diagramCaption: string;
  steps: LabStepItem[];
  troubleshooting: LabTroubleshootingItem[];
  cleanupChecklist: LabCleanupItem[];
  officialReferences: { label: string; url: string; note: string }[];
  sortOrder: number;
}

export interface GuidedLabSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  pathSlug: string;
  domainSlug: string;
  domainTitle: string;
  topicSlug: string;
  topicTitle: string;
  relatedConceptSlug: string;
  sourceLectures: string;
  awsServices: string[];
  difficulty: LabDifficulty;
  estimatedMinutes: number;
  verificationStatus: LabVerificationStatus;
  stepCount: number;
  hasPotentialCharges: boolean;
  sortOrder: number;
}

export interface LabAttemptProgressDto {
  labId: string;
  labSlug: string;
  labTitle: string;
  totalSteps: number;
  status: LabAttemptStatus;
  currentStepNumber: number;
  completedStepNumbers: number[];
  checkedCleanupIds: string[];
  startedAt: string | null;
  completedAt: string | null;
  lastViewedAt: string | null;
}
