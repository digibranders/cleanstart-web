import type { CollectionConfig } from 'payload';

import { isAdmin, isAdminEditorOrHr } from '../access';
import { attributionFields } from '../fields/attribution';
import { careersApplyEndpoint, careersApplyOptionsEndpoint } from '../endpoints/careers-apply';
import {
  screeningDetailEndpoint,
  screeningQueryEndpoint,
  screeningRolesEndpoint,
  screeningUpdateEndpoint,
} from '../endpoints/careers-screening';
import { screeningFileEndpoint } from '../endpoints/careers-screening-file';
import { exportApplicationsCsvEndpoint } from '../endpoints/export-applications-csv';
import { APPLICATION_STAGES, STAGE_LABELS } from '../lib/careers/stages';
import { normalizeOptionalUrlHook, validateOptionalUrl } from '../lib/url-shape';

/**
 * Career applications — append-only. Created exclusively by the careers-apply
 * endpoint (overrideAccess); the public never POSTs here directly. Entirely
 * separate from the leads/HubSpot pipeline: no crmHandlers, no HubSpot sync.
 * PII (applicant fields, ip, userAgent) is purged by the retention cron, which
 * also deletes the linked resume and cover-letter files.
 *
 * What the applicant sent never changes after it is stored. The screening
 * fields (stage, hrNotes and the two stamps) are HR's own and move only
 * through the hiring portal's screening endpoint, so the generic update path
 * stays closed for the whole collection.
 */
const portalOnly = { update: (): boolean => false };

export const CareerApplications: CollectionConfig = {
  slug: 'career-applications',
  labels: { singular: 'Application', plural: 'Applications' },
  admin: {
    group: 'Recruiting',
    useAsTitle: 'email',
    defaultColumns: ['job', 'turnstilePassed', 'firstName', 'lastName', 'email', 'stage', 'createdAt'],
    description: 'Job applications (append-only). Resumes are stored privately. HR screens them in the hiring portal.',
  },
  access: {
    read: isAdminEditorOrHr,
    create: () => false,
    update: () => false,
    delete: isAdmin,
  },
  endpoints: [
    careersApplyEndpoint,
    careersApplyOptionsEndpoint,
    screeningQueryEndpoint,
    screeningUpdateEndpoint,
    screeningRolesEndpoint,
    screeningDetailEndpoint,
    screeningFileEndpoint,
    exportApplicationsCsvEndpoint,
  ],
  fields: [
    { name: 'job', type: 'relationship', relationTo: 'jobs', required: true },
    {
      name: 'jobTitleSnapshot',
      type: 'text',
      required: true,
      admin: { readOnly: true, description: 'Job title at apply time — survives later job edits/deletes.' },
    },
    {
      name: 'jobLocationSnapshot',
      type: 'text',
      admin: { readOnly: true, description: 'Job location (remote / named locations) at apply time.' },
    },
    // Not `required` at the collection level: create-time enforcement lives in
    // the careers-apply endpoint (applicationFieldsSchema). Leaving these
    // optional lets the retention purge null them without tripping Payload's
    // required-field validation on update.
    { name: 'firstName', type: 'text' },
    { name: 'lastName', type: 'text' },
    { name: 'email', type: 'email' },
    { name: 'phone', type: 'text' },
    { name: 'location', type: 'text', admin: { description: 'Where the applicant is based (free text).' } },
    {
      name: 'howDidYouHear',
      type: 'text',
      admin: { description: 'How the applicant heard about the role (LinkedIn, referral, …).' },
    },
    { name: 'coverLetter', type: 'textarea', admin: { description: 'Pasted cover-letter text (optional).' } },
    {
      name: 'coverLetterFile',
      type: 'relationship',
      relationTo: 'resumes',
      admin: { description: 'Uploaded cover-letter file (optional). Stored privately, like the resume.' },
    },
    {
      name: 'linkedinUrl',
      type: 'text',
      hooks: { beforeValidate: [normalizeOptionalUrlHook] },
      validate: validateOptionalUrl,
    },
    // Not `required`: the careers-apply endpoint refuses a submission without a
    // resume, and the link has to clear when the purge or an erasure deletes
    // the file.
    { name: 'resume', type: 'relationship', relationTo: 'resumes' },
    {
      name: 'stage',
      type: 'select',
      required: true,
      defaultValue: 'new',
      index: true,
      options: APPLICATION_STAGES.map((value) => ({ label: STAGE_LABELS[value], value })),
      access: portalOnly,
      admin: { readOnly: true, position: 'sidebar', description: 'Set in the hiring portal.' },
    },
    {
      name: 'hrNotes',
      type: 'textarea',
      maxLength: 5000,
      access: portalOnly,
      admin: { readOnly: true, description: 'HR notes, written in the hiring portal.' },
    },
    {
      name: 'stageChangedAt',
      type: 'date',
      access: portalOnly,
      admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'stageChangedBy',
      type: 'relationship',
      relationTo: 'users',
      access: portalOnly,
      admin: { readOnly: true, position: 'sidebar' },
    },
    { name: 'source', type: 'text', admin: { position: 'sidebar', description: 'Referrer URL.' } },
    { name: 'ip', type: 'text', admin: { readOnly: true, position: 'sidebar' } },
    { name: 'userAgent', type: 'text', admin: { readOnly: true } },
    { name: 'consentGivenAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'consentSnapshot', type: 'textarea', admin: { readOnly: true } },
    { name: 'privacyPolicyVersion', type: 'text', admin: { readOnly: true, position: 'sidebar' } },
    {
      type: 'group',
      name: 'emailDelivery',
      label: 'HR email delivery',
      admin: { readOnly: true },
      fields: [
        {
          name: 'status',
          type: 'select',
          options: [
            { label: 'Sent', value: 'synced' },
            { label: 'Failed', value: 'failed' },
            { label: 'Not sent', value: 'skipped' },
          ],
        },
        { name: 'messageId', type: 'text' },
        { name: 'error', type: 'text' },
      ],
    },
    { name: 'honeypot', type: 'text', admin: { readOnly: true, position: 'sidebar' } },
    {
      name: 'turnstilePassed',
      label: 'Human check passed',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'No means not verified: the check failed in this browser. Often a real person, sometimes spam.',
      },
    },
    {
      name: 'piiRedactedAt',
      type: 'date',
      access: { update: () => false },
      admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
    },
    ...attributionFields(),
  ],
  timestamps: true,
};
