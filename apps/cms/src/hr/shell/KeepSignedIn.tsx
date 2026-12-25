'use client';

import { useEffect } from 'react';

const RENEW_AFTER_MS = 60 * 60 * 1000;
const CHECK_EVERY_MS = 5 * 60 * 1000;

/** A session lasts 8 hours. While the portal is on screen it is renewed about once an hour, so a working day is not cut off mid-note. */
export function KeepSignedIn(): null {
  useEffect(() => {
    let renewedAt = Date.now();
    const renew = (): void => {
      if (document.hidden || Date.now() - renewedAt < RENEW_AFTER_MS) return;
      renewedAt = Date.now();
      // A failure needs no message here: the next request says so if the session has ended.
      fetch('/api/users/refresh-token', { method: 'POST', credentials: 'same-origin' }).catch(() => undefined);
    };
    const timer = window.setInterval(renew, CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', renew);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', renew);
    };
  }, []);
  return null;
}
