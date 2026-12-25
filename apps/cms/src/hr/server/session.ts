import 'server-only';

import config from '@payload-config';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getPayload } from 'payload';
import { cache } from 'react';

import type { User } from '@/payload-types';
import { canScreen } from '@/payload/lib/careers/screening/access';

import { type HrBase, hrBase, hrPath } from '../lib/host';
import { pageAuthHeaders } from '../lib/page-auth';

export type HrSession = {
  readonly user: User;
  /** Admin, editor or hr. Any other signed-in account gets the no-access screen. */
  readonly allowed: boolean;
};

/** The path prefix of portal pages on the host this request came in on. */
export const getHrBase = cache(async (): Promise<HrBase> => hrBase((await headers()).get('host')));

// Payload only blocks a disabled account at sign-in (Users.ts beforeLogin), so a
// token issued earlier would keep working until it expires. The portal refuses it here.
export const getHrSession = cache(async (): Promise<HrSession | null> => {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: pageAuthHeaders(await headers()) });
  if (!user || user.collection !== 'users' || user.enabled === false) return null;
  return { user, allowed: canScreen(user) };
});

/**
 * Every portal page calls this with its own path and query. Layouts are not an
 * auth boundary in the App Router, so the check lives in each page.
 */
export const requireScreener = async (pathAndQuery: string): Promise<HrSession> => {
  const [session, base] = await Promise.all([getHrSession(), getHrBase()]);
  if (!session) redirect(`${hrPath(base, '/sign-in')}?next=${encodeURIComponent(hrPath(base, pathAndQuery))}`);
  if (!session.allowed) redirect(hrPath(base, '/no-access'));
  return session;
};
