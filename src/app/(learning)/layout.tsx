import { LearnerShell } from '@/components/layout/LearnerShell';

export default function LearningLayout({ children }: { children: React.ReactNode }) {
  return <LearnerShell>{children}</LearnerShell>;
}
