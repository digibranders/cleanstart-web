import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import type { ReactElement } from 'react';

import { AuthFrame } from '@/hr/auth/AuthFrame';
import { SignInForm } from '@/hr/auth/SignInForm';
import { hrPath, safeNextPath } from '@/hr/lib/host';
import { getHrBase, getHrSession } from '@/hr/server/session';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignIn({ searchParams }: { readonly searchParams: Promise<{ next?: string | string[] }> }): Promise<ReactElement> {
  const { next } = await searchParams;
  const [session, base] = await Promise.all([getHrSession(), getHrBase()]);
  const target = safeNextPath(typeof next === 'string' ? next : null, base);
  if (session) redirect(session.allowed ? target : hrPath(base, '/no-access'));
  return (
    <AuthFrame title="Sign in" description="Use your CleanStart work account.">
      <SignInForm next={target} forgotHref={hrPath(base, '/forgot-password')} />
    </AuthFrame>
  );
}
