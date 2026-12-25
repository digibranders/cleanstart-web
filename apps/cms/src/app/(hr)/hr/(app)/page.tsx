import { redirect } from 'next/navigation';

import { hrPath } from '@/hr/lib/host';
import { getHrBase, requireScreener } from '@/hr/server/session';

export default async function HrHome(): Promise<never> {
  await requireScreener('/applications');
  redirect(hrPath(await getHrBase(), '/applications'));
}
