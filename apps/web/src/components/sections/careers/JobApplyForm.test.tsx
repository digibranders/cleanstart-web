// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { submitApplication } from '@/lib/careers/submitApplication';

import { JobApplyForm } from './JobApplyForm';

vi.mock('@/lib/careers/submitApplication', () => ({ submitApplication: vi.fn() }));
const turnstileProps = vi.fn();
vi.mock('@/components/TurnstileWidget', () => ({
  TurnstileWidget: (props: object) => {
    turnstileProps(props);
    return null;
  },
}));
vi.mock('@/components/attribution/AttributionProvider', () => ({
  useAttribution: () => ({ getAttribution: () => ({}) }),
}));
vi.mock('@/lib/thank-you/useConversionRedirect', () => ({ useConversionRedirect: () => vi.fn() }));
vi.mock('@/lib/forms/useDetectedCountry', () => ({
  useDetectedCountry: () => ({ country: undefined, detected: false }),
}));
vi.mock('@/lib/analytics/track', () => ({ trackEvent: vi.fn() }));

const fill = (label: RegExp, value: string): void => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

// Everything the form needs except the text fields, which each test sets.
const mountReadyToSend = async (): Promise<HTMLFormElement> => {
  const { container } = render(<JobApplyForm jobSlug="senior-engineer" jobTitle="Senior Engineer" />);
  const resume = container.querySelector<HTMLInputElement>('#resume');
  const consent = container.querySelector<HTMLInputElement>('input[name="consent_recruitment"]');
  const form = container.querySelector('form');
  if (!resume || !consent || !form) throw new Error('form did not render');
  fireEvent.change(resume, {
    target: { files: [new File(['%PDF-1.4'], 'resume.pdf', { type: 'application/pdf' })] },
  });
  await screen.findByText('resume.pdf');
  fireEvent.click(consent);
  return form;
};

describe('JobApplyForm', () => {
  beforeEach(() => {
    vi.mocked(submitApplication).mockReset();
    URL.createObjectURL = vi.fn(() => 'blob:resume');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(cleanup);

  it('takes an application even when the human check fails', async () => {
    await mountReadyToSend();

    expect(turnstileProps).toHaveBeenCalledWith(expect.objectContaining({ allowUnverified: true }));
  });

  it('does not send an application with a blank required field, and says which under the field', async () => {
    const form = await mountReadyToSend();
    fill(/First Name/, 'Dana');
    fill(/Last Name/, 'Lee');

    fireEvent.submit(form);

    expect(await screen.findByText('Email is required.')).toBeTruthy();
    expect(submitApplication).not.toHaveBeenCalled();
  });

  it('does not send a LinkedIn value the server would refuse', async () => {
    const form = await mountReadyToSend();
    fill(/First Name/, 'Dana');
    fill(/Last Name/, 'Lee');
    fill(/Email/, 'dana@example.com');
    fill(/LinkedIn/, 'N/A');

    fireEvent.submit(form);

    expect(await screen.findByText(/Enter your LinkedIn profile link/)).toBeTruthy();
    expect(submitApplication).not.toHaveBeenCalled();
  });

  it('puts a rejection from the server under the field it is about', async () => {
    vi.mocked(submitApplication).mockResolvedValue({
      ok: false,
      error: 'invalid_body',
      issues: [{ fieldName: 'email', message: 'Enter a valid email address.' }],
    });
    const form = await mountReadyToSend();
    fill(/First Name/, 'Dana');
    fill(/Last Name/, 'Lee');
    fill(/Email/, 'dana@example.com');

    fireEvent.submit(form);

    await waitFor(() => expect(submitApplication).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
    expect(screen.getByText('Check the highlighted fields, then submit again.')).toBeTruthy();
  });

  const pick = (file: File): void => {
    const { container } = render(<JobApplyForm jobSlug="senior-engineer" jobTitle="Senior Engineer" />);
    const input = container.querySelector<HTMLInputElement>('#resume');
    if (!input) throw new Error('form did not render');
    fireEvent.change(input, { target: { files: [file] } });
  };

  it('sends a copy of the resume, so a phone that loses the file cannot break the upload', async () => {
    vi.mocked(submitApplication).mockResolvedValue({ ok: true });
    const form = await mountReadyToSend();
    fill(/First Name/, 'Dana');
    fill(/Last Name/, 'Lee');
    fill(/Email/, 'dana@example.com');

    fireEvent.submit(form);

    await waitFor(() => expect(submitApplication).toHaveBeenCalledTimes(1));
    const { resume } = vi.mocked(submitApplication).mock.calls[0]?.[0] ?? {};
    expect(resume?.name).toBe('resume.pdf');
    expect(await resume?.text()).toBe('%PDF-1.4');
  });

  it('says so at once when the phone cannot read the file', async () => {
    const file = new File(['%PDF-1.4'], 'cloud.pdf', { type: 'application/pdf' });
    file.arrayBuffer = () => Promise.reject(new DOMException('gone', 'NotReadableError'));

    pick(file);

    expect((await screen.findByRole('alert')).textContent).toContain("We couldn't open that file");
    expect(screen.queryByText('cloud.pdf')).toBeNull();
  });

  it('turns away a file that only has the name of a resume', async () => {
    pick(new File(['hello'], 'resume.pdf', { type: 'application/pdf' }));

    expect((await screen.findByRole('alert')).textContent).toContain('PDF, DOC or DOCX');
  });

  it('takes a Word file that the phone sends without a type', async () => {
    pick(new File([Uint8Array.of(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1)], 'cv.doc', { type: '' }));

    expect(await screen.findByText('cv.doc')).toBeTruthy();
  });
});
