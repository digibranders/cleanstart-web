import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { AuthFrame } from '@/hr/auth/AuthFrame';
import { ForgotForm } from '@/hr/auth/ForgotForm';
import { hrPath } from '@/hr/lib/host';
import { getHrBase } from '@/hr/server/session';

export const metadata: Metadata = { title: 'Reset password' };

export default async function ForgotPassword(): Promise<ReactElement> {
  const base = await getHrBase();
  return (
    <AuthFrame title="Reset your password" description="Enter your work email and we will send a reset link.">
      <ForgotForm signInHref={hrPath(base, '/sign-in')} />
    </AuthFrame>
  );
}
