import { z } from 'zod';

export const AUTH_MESSAGES = {
  credentials: 'Email or password is incorrect.',
  locked: 'Too many attempts. Try again in 10 minutes.',
  network: 'Could not reach the server. Check your connection and try again.',
  origin: 'Sign-in is not allowed from this address. Ask an admin to check the portal address.',
  disabled: 'This account has been disabled. Ask an admin.',
  unknown: 'Something went wrong. Try again.',
} as const;

const ErrorBody = z.object({
  errors: z.array(z.object({ message: z.string().optional() })).optional(),
});

// Lockout after 5 attempts for 10 minutes: collections/Users.ts auth.maxLoginAttempts and lockTime.
// A disabled account with the right password comes back over REST as 400 "The following field is
// invalid: email" (the beforeLogin hook's own text does not survive), and this form never posts an
// empty email, so that message can only mean the hook refused.
export const loginErrorMessage = (status: number, body: unknown): string => {
  const parsed = ErrorBody.safeParse(body);
  const raw = (parsed.success ? parsed.data.errors?.[0]?.message : undefined) ?? '';
  if (status === 423 || /locked/i.test(raw)) return AUTH_MESSAGES.locked;
  if (status === 403) return AUTH_MESSAGES.origin;
  if (status === 400 && /invalid: email/i.test(raw)) return AUTH_MESSAGES.disabled;
  if (status === 400 || status === 401) return AUTH_MESSAGES.credentials;
  return AUTH_MESSAGES.unknown;
};
