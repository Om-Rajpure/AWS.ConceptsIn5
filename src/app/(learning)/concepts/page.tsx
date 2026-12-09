import { Suspense } from 'react';
import { AllConceptsClient } from '@/components/learning/AllConceptsClient';
import { SkeletonBlock } from '@/components/ui/StateNotice';

export const metadata = {
  title: 'All AWS Concepts',
};

export default function AllConceptsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-5">
          <SkeletonBlock className="h-40 w-full" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <SkeletonBlock className="h-52" />
            <SkeletonBlock className="h-52" />
            <SkeletonBlock className="h-52" />
          </div>
        </div>
      }
    >
      <AllConceptsClient />
    </Suspense>
  );
}
