import { BrandedLoadingIndicator } from '@/components/ui/BrandLogo';
import { SkeletonBlock } from '@/components/ui/StateNotice';

export default function LearnLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6" aria-busy="true" aria-label="Loading learning content">
      <BrandedLoadingIndicator label="Loading learning paths..." />
      <SkeletonBlock className="h-9 w-64" />
      <SkeletonBlock className="h-5 w-full max-w-xl" />
      <SkeletonBlock className="h-12 w-full" />
      <div className="space-y-4">
        <SkeletonBlock className="h-36 w-full" />
        <SkeletonBlock className="h-36 w-full" />
      </div>
    </div>
  );
}
