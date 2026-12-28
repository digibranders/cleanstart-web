import { resumeTypeFromBytes } from '@cleanstart/forms';
import type { CollectionConfig } from 'payload';
import { ValidationError } from 'payload';

import { isAdmin, isAdminEditorOrHr } from '../access';
import { deleteStoredResume } from '../lib/careers/resume-store';
import { RESUME_MIME_TYPES, checkUploadSize } from '../lib/upload-limits';

/**
 * Private resume store for career applications. Unlike `media`, this collection
 * is NOT registered with `disablePayloadAccessControl`, so files are served
 * through Payload's access-controlled `/api/resumes/file/:filename` route and
 * never exposed on a public R2 URL. Rows are created by the careers-apply
 * endpoint via overrideAccess. Admins, editors and HR can read and download.
 * Only an admin can replace or delete a file by hand: an application no longer
 * needs a resume at the database level, so nothing else would stop a stray
 * delete. The retention purge and DSAR erasure use overrideAccess.
 */
export const Resumes: CollectionConfig = {
  slug: 'resumes',
  labels: { singular: 'Resume', plural: 'Resumes' },
  admin: {
    group: 'Recruiting',
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'owner', 'received'],
    hidden: false,
  },
  access: {
    read: isAdminEditorOrHr,
    create: () => false,
    update: isAdmin,
    delete: isAdmin,
  },
  upload: {
    mimeTypes: [...RESUME_MIME_TYPES],
    // Payload's own file check refuses every .doc, and any PDF with more than
    // 1 KB after its end marker. The beforeValidate hook below checks instead.
    allowRestrictedFileTypes: true,
  },
  hooks: {
    // Runs before the row is deleted, and a throw here cancels the delete: a
    // file that storage refused to remove keeps its row, so it can be retried.
    beforeDelete: [
      async ({ id, req }) => {
        const doc = (await req.payload.findByID({
          collection: 'resumes',
          id,
          depth: 0,
          overrideAccess: true,
          disableErrors: true,
          req,
        })) as { filename?: string | null; prefix?: string | null } | null;
        if (doc?.filename) await deleteStoredResume(doc.filename, doc.prefix);
      },
    ],
    beforeValidate: [
      ({ data, req }) => {
        const file = req.file;
        if (file) {
          const sized = checkUploadSize(file.mimetype, file.size);
          if (!sized.ok) {
            throw new ValidationError({
              errors: [{ message: sized.reason, path: 'filename' }],
            });
          }
          if (resumeTypeFromBytes(file.data) !== file.mimetype) {
            throw new ValidationError({
              errors: [{ message: 'Unsupported file type for resume.', path: 'filename' }],
            });
          }
        }
        return data;
      },
    ],
  },
  fields: [
    {
      name: 'received',
      type: 'ui',
      label: 'Received (IST)',
      admin: { components: { Cell: '@/payload/admin/components/Applications/PlainCells.tsx#ReceivedCell' } },
    },
    {
      name: 'owner',
      type: 'ui',
      label: 'Applicant',
      admin: {
        components: {
          Cell: '@/payload/admin/components/Applications/ResumeOwner.tsx#ResumeOwnerCell',
          Field: '@/payload/admin/components/Applications/ResumeOwner.tsx#ResumeOwnerField',
        },
      },
    },
  ],
  timestamps: true,
};
