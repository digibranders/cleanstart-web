'use client';

import { ArrowUpRight } from '@phosphor-icons/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactElement } from 'react';

import { cn } from '../lib/cn';

import { BrandMark } from './BrandMark';
import { UserMenu, type ShellUser } from './UserMenu';

const ITEM = 'flex h-9 items-center gap-1.5 rounded-sm px-3 text-body-strong transition-[background-color,color] duration-(--duration-fast)';
const ITEM_OFF = 'text-on-bar-muted hover:bg-bar-hover hover:text-on-bar';
const ITEM_ON = 'bg-bar-active text-on-bar';

export function TopBar({
  applicationsHref,
  jobsHref,
  signInHref,
  user,
}: {
  readonly applicationsHref: string;
  readonly jobsHref: string;
  readonly signInHref: string;
  readonly user: ShellUser;
}): ReactElement {
  const pathname = usePathname();
  const onApplications = pathname === applicationsHref || pathname.startsWith(`${applicationsHref}/`);

  return (
    <header className="on-bar flex h-14 shrink-0 items-center gap-6 bg-bar px-6">
      <Link href={applicationsHref} aria-label="CleanStart Hiring, applications" className="rounded-sm">
        <BrandMark onBar />
      </Link>
      <nav aria-label="Main">
        <ul className="flex items-center gap-1">
          <li>
            <Link href={applicationsHref} aria-current={onApplications ? 'page' : undefined} className={cn(ITEM, onApplications ? ITEM_ON : ITEM_OFF)}>
              Applications
            </Link>
          </li>
          <li>
            <a href={jobsHref} target="_blank" rel="noreferrer" className={cn(ITEM, ITEM_OFF)}>
              Job postings
              <ArrowUpRight size={14} aria-hidden="true" />
              <span className="sr-only">, opens the CMS in a new tab</span>
            </a>
          </li>
        </ul>
      </nav>
      <div className="ml-auto">
        <UserMenu user={user} signInHref={signInHref} />
      </div>
    </header>
  );
}
