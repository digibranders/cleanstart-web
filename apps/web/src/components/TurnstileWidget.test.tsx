// @vitest-environment happy-dom
import * as Sentry from '@sentry/nextjs';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@sentry/nextjs', () => ({ captureMessage: vi.fn() }));
// Stands in for the Cloudflare script having loaded: next/script calls onReady.
vi.mock('next/script', () => ({
  default: ({ onReady }: { onReady?: () => void }) => {
    useEffect(() => onReady?.(), [onReady]);
    return null;
  },
}));

const TEST_KEY = '1x00000000000000000000AA';
const UNCHECKED = 'Finish the human check above, then submit again.';

type RenderOptions = {
  callback?: (token: string) => void;
  'error-callback'?: (code?: string) => void;
};
let widgetOptions: RenderOptions | undefined;

const loadTurnstile = (): void => {
  window.turnstile = {
    render: (_container, options) => {
      widgetOptions = options;
      return 'widget-1';
    },
    reset: vi.fn(),
    remove: vi.fn(),
  };
};

const mountForm = async (
  siteKey: string,
): Promise<{ form: HTMLFormElement; onSubmit: ReturnType<typeof vi.fn> }> => {
  vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', siteKey);
  vi.resetModules();
  const { TurnstileWidget } = await import('./TurnstileWidget');
  const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
  render(
    <form aria-label="apply" onSubmit={onSubmit} noValidate>
      <TurnstileWidget />
      <button type="submit">Submit application</button>
    </form>,
  );
  return { form: screen.getByRole('form', { name: 'apply' }) as HTMLFormElement, onSubmit };
};

// Cloudflare writes the token into a hidden input inside the form.
const passCheck = (form: HTMLFormElement): void => {
  const input = document.createElement('input');
  input.type = 'hidden';
  input.name = 'cf-turnstile-response';
  input.value = 'token-from-cloudflare';
  form.append(input);
  act(() => widgetOptions?.callback?.('token-from-cloudflare'));
};

describe('TurnstileWidget submit guard', () => {
  beforeEach(() => {
    widgetOptions = undefined;
    vi.mocked(Sentry.captureMessage).mockClear();
    loadTurnstile();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    Reflect.deleteProperty(window, 'turnstile');
  });

  it('holds the form and says why when Submit is pressed before the human check is done', async () => {
    const { form, onSubmit } = await mountForm(TEST_KEY);

    fireEvent.submit(form);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe(UNCHECKED);
  });

  it('lets the form through once the check has produced a token', async () => {
    const { form, onSubmit } = await mountForm(TEST_KEY);
    passCheck(form);

    fireEvent.submit(form);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('clears the message as soon as the check passes', async () => {
    const { form } = await mountForm(TEST_KEY);
    fireEvent.submit(form);

    passCheck(form);

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('holds the form again when the token has expired', async () => {
    const { form, onSubmit } = await mountForm(TEST_KEY);
    passCheck(form);
    form
      .querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]')
      ?.setAttribute('value', '');

    fireEvent.submit(form);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe(UNCHECKED);
  });

  it('says the check did not load, and reports it, when the Cloudflare script never arrived', async () => {
    Reflect.deleteProperty(window, 'turnstile');
    const { form, onSubmit } = await mountForm(TEST_KEY);

    fireEvent.submit(form);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe(
      'The security check did not load. Reload the page, or turn off any content blocker for this site, then try again.',
    );
    expect(vi.mocked(Sentry.captureMessage).mock.calls[0]?.[1]).toMatchObject({
      level: 'warning',
      fingerprint: ['turnstile-not-loaded', window.location.hostname],
    });
  });

  it('says the check did not load, and reports it, when the widget loaded but then failed', async () => {
    const { form, onSubmit } = await mountForm(TEST_KEY);
    act(() => widgetOptions?.['error-callback']?.('600010'));

    fireEvent.submit(form);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('The security check did not load.');
    expect(vi.mocked(Sentry.captureMessage)).toHaveBeenCalledTimes(1);
  });

  it('stays out of the way when no site key is set, as in local development', async () => {
    const { form, onSubmit } = await mountForm('');

    fireEvent.submit(form);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
