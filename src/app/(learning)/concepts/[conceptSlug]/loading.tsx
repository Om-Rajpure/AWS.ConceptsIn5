import { BrandedLoadingIndicator } from '@/components/ui/BrandLogo';
import { SkeletonBlock } from '@/components/ui/StateNotice';

export default function ConceptLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6" aria-busy="true" aria-label="Loading concept lesson">
      <BrandedLoadingIndicator label="Loading concept workspace..." />
      <SkeletonBlock className="h-4 w-56" />
      <SkeletonBlock className="h-10 w-3/4 max-w-xl" />
      <SkeletonBlock className="h-11 w-80" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[210px_minmax(0,1fr)_280px]">
        <SkeletonBlock className="hidden h-64 lg:block" />
        <div className="space-y-4">
          <SkeletonBlock className="h-32 w-full" />
          <SkeletonBlock className="h-64 w-full" />
        </div>
        <SkeletonBlock className="hidden h-56 lg:block" />
      </div>
    </div>
  );
}
