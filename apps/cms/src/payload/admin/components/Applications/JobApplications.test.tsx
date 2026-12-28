import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@payloadcms/ui', () => ({ useDocumentInfo: vi.fn() }));

import { Jobs } from '../../../collections/Jobs';
import { JobApplicationsList, type LoadState } from './JobApplications';

const row = (over: Record<string, unknown> = {}) => ({
  id: 12,
  firstName: 'Asha',
  lastName: 'Example',
  email: 'asha@example.com',
  stage: 'shortlisted' as const,
  createdAt: '2026-12-25T07:34:00.000Z',
  ...over,
});
const html = (state: LoadState): string => renderToStaticMarkup(<JobApplicationsList jobId={63} state={state} />);

describe('JobApplicationsList', () => {
  it('shows who applied, their stage and when, linked to the application', () => {
    const out = html({ phase: 'ready', rows: [row()], total: 1 });
    expect(out).toContain('href="/admin/collections/career-applications/12"');
    expect(out).toContain('Asha Example');
    expect(out).toContain('Shortlisted');
    expect(out).toContain('25 Dec 2026, 1:04 PM');
    expect(out).toContain('1 application');
    expect(out).not.toContain('undefined');
  });

  it('gives the real total and a link to all of them when only the newest are shown', () => {
    const out = html({ phase: 'ready', rows: [row()], total: 4069 });
    expect(out).toContain('4,069 applications');
    expect(decodeURIComponent(out)).toContain('href="/admin/collections/career-applications?where[job][in][0]=63"');
  });

  it('keeps the name and email of a cleared application hidden', () => {
    const out = html({ phase: 'ready', rows: [row({ piiRedactedAt: '2026-12-26T00:00:00.000Z' })], total: 1 });
    expect(out).toContain('Details removed');
    expect(out).not.toContain('asha@example.com');
  });

  it('says so when there are none, and does not call a failure empty', () => {
    expect(html({ phase: 'ready', rows: [], total: 0 })).toContain('No applications yet');
    const failed = html({ phase: 'failed' });
    expect(failed).toContain('Could not load');
    expect(failed).not.toContain('No applications yet');
  });
});

describe('Jobs applications field', () => {
  it('uses the applications list', () => {
    const field = Jobs.fields.find((f) => 'name' in f && f.name === 'applications');
    expect(field).toMatchObject({
      admin: { components: { Field: '@/payload/admin/components/Applications/JobApplications.tsx#JobApplications' } },
    });
  });
});
