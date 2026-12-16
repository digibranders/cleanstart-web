'use client';

import { useAuth } from '@payloadcms/ui';
import { useEffect, type ReactElement } from 'react';

import { hasAnyRole } from '../../access/typed-user';

const TARGET_HREF = '/admin/analytics';
const ANCHOR_HREF = '/admin/globals/seoDefaults';
const ANCHOR_LABEL = 'SEO defaults';
const LINK_ID = 'cs-nav-analytics';
const TICK_MS = 1_000;

/**
 * Places an "Analytics" link at the end of the SEO nav group. Payload has no
 * slot for a custom view inside a group, so this inserts it into the nav DOM
 * (same approach as EventRegistrationsNavLink). Admins and editors only,
 * matching the analytics endpoints.
 */
export const AnalyticsNavLink = (): ReactElement | null => {
  const { user } = useAuth();
  const allowed = hasAnyRole(user, ['admin', 'editor']);

  useEffect(() => {
    if (!allowed) return;
    const place = (): void => {
      // On its own page the active link renders as a div with no href, so fall
      // back to matching the label text.
      const anchor =
        document.querySelector<HTMLElement>(`a.nav__link[href^="${ANCHOR_HREF}"]`) ??
        Array.from(document.querySelectorAll<HTMLElement>('.nav__link')).find(
          (el) => el.querySelector('.nav__link-label')?.textContent?.trim() === ANCHOR_LABEL,
        ) ??
        null;
      const existing = document.getElementById(LINK_ID);
      if (!anchor) {
        existing?.remove();
        return;
      }
      if (existing && existing.previousElementSibling === anchor) return;
      existing?.remove();

      const active = window.location.pathname.startsWith(TARGET_HREF);
      const link = document.createElement('a');
      link.id = LINK_ID;
      link.href = TARGET_HREF;
      link.className = 'nav__link';
      if (active) link.setAttribute('aria-current', 'page');
      const label = document.createElement('span');
      label.className = 'nav__link-label';
      label.textContent = 'Analytics';
      link.appendChild(label);
      if (active) {
        const indicator = document.createElement('div');
        indicator.className = 'nav__link-indicator';
        link.prepend(indicator);
      }
      anchor.after(link);
    };

    place();
    const timer = window.setInterval(place, TICK_MS);
    return () => {
      window.clearInterval(timer);
      document.getElementById(LINK_ID)?.remove();
    };
  }, [allowed]);

  return null;
};
