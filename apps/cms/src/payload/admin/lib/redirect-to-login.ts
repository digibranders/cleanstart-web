import { redirect } from 'next/navigation';
import type { PayloadRequest } from 'payload';

/**
 * Payload leaves custom admin views out of its own sign-in redirect, so a view that
 * renders nothing for a missing user shows a blank screen (expired session, or a
 * navigation the CSRF check does not trust). The login page sends a user who still
 * has a session straight back.
 */
export const redirectToLogin = (req: PayloadRequest, path: `/${string}`): never => {
  const admin = req.payload.config.routes.admin;
  return redirect(`${admin}/login?redirect=${encodeURIComponent(`${admin}${path}`)}`);
};
