// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { submitApplication } from '@/lib/careers/submitApplication';

import { JobApplyForm } from './JobApplyForm';

vi.mock('@/lib/careers/submitApplication', () => ({ submitApplication: vi.fn() }));
vi.mock('@/components/TurnstileWidget', () => ({ TurnstileWidget: () => null }));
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
const mountReadyToSend = (): HTMLFormElement => {
  const { container } = render(<JobApplyForm jobSlug="senior-engineer" jobTitle="Senior Engineer" />);
  const resume = container.querySelector<HTMLInputElement>('#resume');
  const consent = container.querySelector<HTMLInputElement>('input[name="consent_recruitment"]');
  const form = container.querySelector('form');
  if (!resume || !consent || !form) throw new Error('form did not render');
  fireEvent.change(resume, {
    target: { files: [new File(['x'], 'resume.pdf', { type: 'application/pdf' })] },
  });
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

  it('does not send an application with a blank required field, and says which under the field', async () => {
    const form = mountReadyToSend();
    fill(/First Name/, 'Dana');
    fill(/Last Name/, 'Lee');

    fireEvent.submit(form);

    expect(await screen.findByText('Email is required.')).toBeTruthy();
    expect(submitApplication).not.toHaveBeenCalled();
  });

  it('does not send a LinkedIn value the server would refuse', async () => {
    const form = mountReadyToSend();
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
    const form = mountReadyToSend();
    fill(/First Name/, 'Dana');
    fill(/Last Name/, 'Lee');
    fill(/Email/, 'dana@example.com');

    fireEvent.submit(form);

    await waitFor(() => expect(submitApplication).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
    expect(screen.getByText('Check the highlighted fields, then submit again.')).toBeTruthy();
  });
});
