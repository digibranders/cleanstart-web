import { hasAnyRole } from '../../../access/typed-user';

/** Roles that may screen job applications: the hiring portal and its routes. */
export const SCREENING_ROLES = ['admin', 'editor', 'hr'] as const;

/**
 * Payload refuses a disabled account at sign-in only: a token issued before the
 * account was disabled stays valid until it expires, so the flag is checked here too.
 */
export const canScreen = (user: unknown): boolean =>
  hasAnyRole(user, SCREENING_ROLES) && (user as { enabled?: boolean | null }).enabled !== false;
