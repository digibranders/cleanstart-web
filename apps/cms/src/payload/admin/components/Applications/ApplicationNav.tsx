'use client';

import { useStepNav } from '@payloadcms/ui';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import { type Neighbours, listAddressKey, listOrderKey, neighboursOf } from './neighbours';

const SLUG = 'career-applications';
const LIST = `/admin/collections/${SLUG}`;

const Step = ({ id, label }: { readonly id: number | null; readonly label: string }): ReactElement =>
  id === null ? (
    <span className="cs-btn cs-btn--subtle cs-application__step--off" aria-hidden="true">
      {label}
    </span>
  ) : (
    <Link className="cs-btn cs-btn--subtle" href={`${LIST}/${id}`} prefetch={false}>
      {label}
    </Link>
  );

/** Back to the list, and through the applications in the order the list showed them. */
export const ApplicationNav = ({ id }: { readonly id: number }): ReactElement => {
  const { setStepNav } = useStepNav();
  const [list, setList] = useState(LIST);
  const [near, setNear] = useState<Neighbours>({ previous: null, next: null });

  useEffect(() => {
    setStepNav([{ label: 'Applications', url: LIST }, { label: `Application ${id}` }]);
  }, [setStepNav, id]);

  useEffect(() => {
    try {
      setList(`${LIST}${sessionStorage.getItem(listAddressKey(SLUG)) ?? ''}`);
      setNear(neighboursOf(sessionStorage.getItem(listOrderKey(SLUG)), id));
    } catch {
      // Storage is blocked: the plain list, no previous and next.
    }
  }, [id]);

  return (
    <nav className="cs-application__nav" aria-label="Applications">
      <Link href={list} prefetch={false}>
        All applications
      </Link>
      {near.previous === null && near.next === null ? null : (
        <span className="cs-application__steps">
          <Step id={near.previous} label="Previous" />
          <Step id={near.next} label="Next" />
        </span>
      )}
    </nav>
  );
};
