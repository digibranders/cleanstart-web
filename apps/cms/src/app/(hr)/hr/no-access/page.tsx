import { LockSimple } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import type { ReactElement } from 'react';

import { SignOutButton } from '@/hr/auth/SignOutButton';
import { hrPath } from '@/hr/lib/host';
import { getHrBase, getHrSession } from '@/hr/server/session';
import { StatusScreen } from '@/hr/shell/StatusScreen';

export const metadata: Metadata = { title: 'No access' };

export default async function NoAccess(): Promise<ReactElement> {
  const [session, base] = await Promise.all([getHrSession(), getHrBase()]);
  const signInHref = hrPath(base, '/sign-in');
  if (!session) redirect(signInHref);
  if (session.allowed) redirect(hrPath(base, '/applications'));
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas">
      <StatusScreen
        icon={<LockSimple size={26} aria-hidden="true" />}
        title="This account has no access to the hiring portal"
        action={<SignOutButton signInHref={signInHref} />}
      >
        You are signed in as {session.user.email}. Ask a CleanStart CMS admin to give this account the HR role, or sign
        out and use another account.
      </StatusScreen>
    </main>
  );
}
