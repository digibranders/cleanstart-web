import type { PayloadRequest } from 'payload';
import type { ZodIssue } from 'zod';

import { canScreen } from './access';
import { MAX_ID } from './schema';

export const json = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'private, no-store' },
  });

export const forbidden = (): Response => json({ ok: false, error: 'forbidden' }, 403);
export const notFound = (): Response => json({ ok: false, error: 'not_found' }, 404);
export const invalid = (issues: readonly ZodIssue[]): Response =>
  json({ ok: false, error: 'invalid', issues: issues.map((i) => ({ path: i.path.join('.'), message: i.message })) }, 400);

/** Every screening route starts here: nothing is read before the role is checked. */
export const refuseUnlessScreener = (req: PayloadRequest): Response | null => (canScreen(req.user) ? null : forbidden());

/** The request body, or undefined when it is missing or not JSON (the schema then rejects it). */
export const readJson = async (req: PayloadRequest): Promise<unknown> => {
  try {
    return req.json ? await req.json() : undefined;
  } catch {
    return undefined;
  }
};

/** A positive integer route parameter, or null. */
export const idParam = (value: unknown): number | null => {
  if (typeof value !== 'string' || !/^[1-9]\d{0,9}$/.test(value)) return null;
  const id = Number(value);
  return id <= MAX_ID ? id : null;
};
