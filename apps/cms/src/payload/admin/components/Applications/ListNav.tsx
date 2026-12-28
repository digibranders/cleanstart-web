'use client';

import { useStepNav } from '@payloadcms/ui';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import { type Neighbours, listAddressKey, listOrderKey, neighboursOf } from './neighbours';

const Step = ({ href, label }: { readonly href: string | null; readonly label: string }): ReactElement =>
  href === null ? (
    <span className="cs-btn cs-btn--subtle cs-application__step--off" aria-hidden="true">
      {label}
    </span>
  ) : (
    <Link className="cs-btn cs-btn--subtle" href={href} prefetch={false}>
      {label}
    </Link>
  );

/** Back to the list as it was left, and through its rows in the order it showed them. */
export const ListNav = ({
  collectionSlug,
  plural,
  singular,
  id,
}: {
  readonly collectionSlug: string;
  readonly plural: string;
  readonly singular: string;
  readonly id: number;
}): ReactElement => {
  const root = `/admin/collections/${collectionSlug}`;
  const { setStepNav } = useStepNav();
  const [list, setList] = useState(root);
  const [near, setNear] = useState<Neighbours>({ previous: null, next: null });

  useEffect(() => {
    setStepNav([{ label: plural, url: root }, { label: `${singular} ${id}` }]);
  }, [setStepNav, plural, singular, root, id]);

  useEffect(() => {
    try {
      setList(`${root}${sessionStorage.getItem(listAddressKey(collectionSlug)) ?? ''}`);
      setNear(neighboursOf(sessionStorage.getItem(listOrderKey(collectionSlug)), id));
    } catch {
      // Storage is blocked: the plain list, no previous and next.
    }
  }, [root, collectionSlug, id]);

  return (
    <nav className="cs-application__nav" aria-label={plural}>
      <Link href={list} prefetch={false}>
        All {plural.toLowerCase()}
      </Link>
      {near.previous === null && near.next === null ? null : (
        <span className="cs-application__steps">
          <Step href={near.previous === null ? null : `${root}/${near.previous}`} label="Previous" />
          <Step href={near.next === null ? null : `${root}/${near.next}`} label="Next" />
        </span>
      )}
    </nav>
  );
};
