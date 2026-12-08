import * as React from 'react';
import { PracticeHubClient } from '@/components/practice/PracticeHubClient';
import { SkeletonBlock } from '@/components/ui/StateNotice';

export const metadata = {
  title: 'Practice Arena',
};

export default function PracticeDiscoveryPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
          <SkeletonBlock className="h-14 w-64" />
          <SkeletonBlock className="h-44 w-full" />
        </div>
      }
    >
      <PracticeHubClient />
    </React.Suspense>
  );
}
