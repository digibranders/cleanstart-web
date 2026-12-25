import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactElement } from 'react';

import { hrPath } from '@/hr/lib/host';
import { getHrBase, requireScreener } from '@/hr/server/session';
import { StatusScreen } from '@/hr/shell/StatusScreen';
import { buttonClass } from '@/hr/ui';

export const metadata: Metadata = { title: 'Page not found' };

export default async function HrNotFound({ params }: { readonly params: Promise<{ rest: string[] }> }): Promise<ReactElement> {
  const { rest } = await params;
  await requireScreener(`/${rest.map(encodeURIComponent).join('/')}`);
  const base = await getHrBase();
  return (
    <div className="grid h-full place-items-center">
      <StatusScreen
        icon={<MagnifyingGlass size={26} aria-hidden="true" />}
        title="Page not found"
        action={
          <Link href={hrPath(base, '/applications')} className={buttonClass('secondary', 'lg')}>
            Go to applications
          </Link>
        }
      >
        There is nothing at this address. It may have been typed wrong, or the page may have moved.
      </StatusScreen>
    </div>
  );
}
