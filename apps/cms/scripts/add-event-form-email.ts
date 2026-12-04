#!/usr/bin/env -S node --no-warnings --experimental-strip-types
/**
 * One-shot: add a required "Email ID" field to the live `event-registration`
 * form, right after Full Name. Both events on events.cleanstart.com use this form.
 * Goes through payload.update so the collection hooks run. Idempotent: does
 * nothing when the form already has an `email` field.
 *
 * Run from apps/cms with the env file loaded:
 *   pnpm exec tsx --env-file=.env scripts/add-event-form-email.ts
 */
import { getPayload } from 'payload';

import payloadConfig from '../src/payload.config.ts';

const SLUG = 'event-registration';

const run = async (): Promise<void> => {
  const payload = await getPayload({ config: payloadConfig });
  const found = await payload.find({
    collection: 'forms',
    where: { slug: { equals: SLUG } },
    limit: 1,
    depth: 0,
    draft: false,
  });
  const form = found.docs[0];
  if (!form) throw new Error(`forms/${SLUG} not found`);

  const fields = form.fields ?? [];
  if (fields.some((field) => field.name === 'email')) {
    console.log(`forms/${SLUG} already has an email field. Nothing to do.`);
    process.exit(0);
  }

  const emailField = { name: 'email', type: 'email' as const, label: 'Email ID', required: true };
  const at = fields.findIndex((field) => field.name === 'full_name') + 1;
  const next = [...fields.slice(0, at), emailField, ...fields.slice(at)];

  await payload.update({ collection: 'forms', id: form.id, data: { fields: next } });
  console.log(`Added Email ID to forms/${SLUG} at position ${at + 1} of ${next.length}.`);
  process.exit(0);
};

run().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
