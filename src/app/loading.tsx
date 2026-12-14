import { BrandedLoadingIndicator } from '@/components/ui/BrandLogo';
import { SkeletonBlock } from '@/components/ui/StateNotice';

export default function RootLoading() {
  return (
    <div
      className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6"
      aria-busy="true"
      aria-label="Loading ConceptsIn5 AWS Learning Hub"
    >
      <BrandedLoadingIndicator label="Loading ConceptsIn5..." />
      <SkeletonBlock className="h-10 w-72" />
      <SkeletonBlock className="h-44 w-full" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SkeletonBlock className="h-28" />
        <SkeletonBlock className="h-28" />
        <SkeletonBlock className="h-28" />
      </div>
    </div>
  );
}
