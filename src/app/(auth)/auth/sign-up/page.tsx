import * as React from 'react';
import { AuthFormShell } from '@/components/forms/AuthFormShell';

export const metadata = {
  title: 'Create Account',
};

export default function SignUpPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <AuthFormShell initialMode="signup" />
    </React.Suspense>
  );
}
