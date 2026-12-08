import * as React from 'react';
import { LabsDiscoveryClient } from '@/components/labs/LabsDiscoveryClient';
import { SkeletonBlock } from '@/components/ui/StateNotice';

export const metadata = {
  title: 'Guided AWS Labs',
};

export default function LabsDiscoveryPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
          <SkeletonBlock className="h-14 w-72" />
          <SkeletonBlock className="h-44 w-full" />
        </div>
      }
    >
      <LabsDiscoveryClient />
    </React.Suspense>
  );
}
