import type { ReactElement, ReactNode } from 'react';

import { cmsOrigin, hrPath } from '@/hr/lib/host';
import { getHrBase, getHrSession } from '@/hr/server/session';
import { AppShell } from '@/hr/shell/AppShell';
import { userRoles } from '@/payload/access/typed-user';

const ROLE_LABELS = { admin: 'Admin', editor: 'Editor', hr: 'HR' } as const;

export default async function HrAppLayout({ children }: { readonly children: ReactNode }): Promise<ReactElement> {
  const [session, base] = await Promise.all([getHrSession(), getHrBase()]);
  // Each page redirects a visitor who may not be here (it knows its own path), so there is nothing to frame.
  if (!session?.allowed) return <>{children}</>;
  const roles = userRoles(session.user);
  const role = (['admin', 'editor', 'hr'] as const).find((name) => roles.includes(name)) ?? 'hr';
  return (
    <AppShell
      applicationsHref={hrPath(base, '/applications')}
      jobsHref={`${cmsOrigin()}/admin/collections/jobs`}
      signInHref={hrPath(base, '/sign-in')}
      user={{ id: session.user.id, name: session.user.name, email: session.user.email, roleLabel: ROLE_LABELS[role] }}
    >
      {children}
    </AppShell>
  );
}
