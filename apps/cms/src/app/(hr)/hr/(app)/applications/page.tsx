import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { ApplicationsScreen } from '@/hr/applications/ApplicationsScreen';
import { hrPath } from '@/hr/lib/host';
import { getHrBase, requireScreener } from '@/hr/server/session';

export const metadata: Metadata = { title: 'Applications' };

type SearchParams = Record<string, string | string[] | undefined>;

const toQuery = (params: SearchParams): string => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string') query.set(key, value);
  }
  const text = query.toString();
  return text ? `?${text}` : '';
};

export default async function Applications({ searchParams }: { readonly searchParams: Promise<SearchParams> }): Promise<ReactElement> {
  const here = `/applications${toQuery(await searchParams)}`;
  await requireScreener(here);
  return <ApplicationsScreen signInHref={hrPath(await getHrBase(), '/sign-in')} />;
}
