import { DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';

import { getR2Client } from '../r2';

/**
 * R2 key prefix new uploads to the private `resumes` collection are stored
 * under. The storage plugin saves it on each document as `prefix`, and that
 * saved value is what locates a file later: it survives a change of
 * R2_RESUME_PREFIX, this function does not.
 */
export const resumePrefix = (): string =>
  process.env.R2_RESUME_PREFIX ?? (process.env.NODE_ENV === 'production' ? 'web/resumes' : 'dev/resumes');

/**
 * Bytes of a stored resume or cover letter. `prefix` is the value saved on the
 * resume document; a document without one (stored before R2 was configured)
 * falls back to the current upload prefix. Null when R2 is not configured or
 * the object cannot be read.
 */
export const readStoredResume = async (
  filename: string,
  prefix: string | null | undefined,
): Promise<Buffer | null> => {
  const r2 = getR2Client();
  if (!r2) return null;
  try {
    const got = await r2.client.send(
      new GetObjectCommand({ Bucket: r2.bucket, Key: `${prefix || resumePrefix()}/${filename}` }),
    );
    const bytes = await got.Body?.transformToByteArray();
    return bytes ? Buffer.from(bytes) : null;
  } catch {
    return null;
  }
};

/**
 * Deletes a stored resume or cover letter and throws when storage refuses.
 * The storage plugin deletes the object too, but only after the row is gone and
 * it swallows a failure, which would leave a file nothing points to. A missing
 * object is not an error in S3, so deleting twice is safe. No-op without R2.
 */
export const deleteStoredResume = async (filename: string, prefix: string | null | undefined): Promise<void> => {
  const r2 = getR2Client();
  if (!r2) return;
  await r2.client.send(new DeleteObjectCommand({ Bucket: r2.bucket, Key: `${prefix || resumePrefix()}/${filename}` }));
};
