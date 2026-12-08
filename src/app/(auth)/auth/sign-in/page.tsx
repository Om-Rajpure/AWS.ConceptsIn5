import * as React from 'react';
import { AuthFormShell } from '@/components/forms/AuthFormShell';

export const metadata = {
  title: 'Sign in',
};

export default function SignInPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <AuthFormShell initialMode="signin" />
    </React.Suspense>
  );
}
