import { hasAnyRole } from '../../../access/typed-user';

/** Roles that may screen job applications: the hiring portal and its routes. */
export const SCREENING_ROLES = ['admin', 'editor', 'hr'] as const;

export const canScreen = (user: unknown): boolean => hasAnyRole(user, SCREENING_ROLES);
