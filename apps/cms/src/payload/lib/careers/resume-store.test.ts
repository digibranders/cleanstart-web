import { afterEach, describe, expect, it, vi } from 'vitest';

const send = vi.fn();
const getR2Client = vi.fn();
vi.mock('../r2', () => ({ getR2Client: () => getR2Client() }));

import { deleteStoredResume, readStoredResume } from './resume-store';

const body = (bytes: number[]) => ({ Body: { transformToByteArray: async () => new Uint8Array(bytes) } });

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe('readStoredResume', () => {
  it('reads the object under the prefix stored on the resume document', async () => {
    getR2Client.mockReturnValue({ client: { send }, bucket: 'bkt' });
    send.mockResolvedValue(body([1, 2, 3]));

    const bytes = await readStoredResume('cv.pdf', 'web/careers');

    expect(send.mock.calls[0]?.[0].input).toEqual({ Bucket: 'bkt', Key: 'web/careers/cv.pdf' });
    expect(bytes).toEqual(Buffer.from([1, 2, 3]));
  });

  it('falls back to the configured resumes prefix when the document has none', async () => {
    vi.stubEnv('R2_RESUME_PREFIX', 'custom/resumes');
    getR2Client.mockReturnValue({ client: { send }, bucket: 'bkt' });
    send.mockResolvedValue(body([9]));

    await readStoredResume('cv.pdf', undefined);

    expect(send.mock.calls[0]?.[0].input.Key).toBe('custom/resumes/cv.pdf');
  });

  it('returns null when R2 is not configured', async () => {
    getR2Client.mockReturnValue(null);

    expect(await readStoredResume('cv.pdf', 'web/careers')).toBeNull();
  });

  it('returns null when the object cannot be read', async () => {
    getR2Client.mockReturnValue({ client: { send }, bucket: 'bkt' });
    send.mockRejectedValue(new Error('NoSuchKey'));

    expect(await readStoredResume('cv.pdf', 'web/careers')).toBeNull();
  });
});

describe('deleteStoredResume', () => {
  it('deletes the object under the prefix stored on the resume document', async () => {
    getR2Client.mockReturnValue({ client: { send }, bucket: 'bkt' });
    send.mockResolvedValue({});

    await deleteStoredResume('cv.pdf', 'web/careers');

    expect(send.mock.calls[0]?.[0].constructor.name).toBe('DeleteObjectCommand');
    expect(send.mock.calls[0]?.[0].input).toEqual({ Bucket: 'bkt', Key: 'web/careers/cv.pdf' });
  });

  it('lets a storage failure reach the caller', async () => {
    getR2Client.mockReturnValue({ client: { send }, bucket: 'bkt' });
    send.mockRejectedValue(new Error('503 from storage'));

    await expect(deleteStoredResume('cv.pdf', 'web/careers')).rejects.toThrow('503 from storage');
  });

  it('does nothing when R2 is not configured', async () => {
    getR2Client.mockReturnValue(null);

    await expect(deleteStoredResume('cv.pdf', null)).resolves.toBeUndefined();
    expect(send).not.toHaveBeenCalled();
  });
});
