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
const EXPIRED = 'The human check expired. Finish it again above, then submit.';
const FOUR_MINUTES_MS = 240_000;

type RenderOptions = {
  callback?: (token: string) => void;
  'error-callback'?: (code?: string) => void;
  'expired-callback'?: () => void;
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
  props: { allowUnverified?: boolean } = {},
): Promise<{ form: HTMLFormElement; onSubmit: ReturnType<typeof vi.fn> }> => {
  vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', siteKey);
  vi.resetModules();
  const { TurnstileWidget } = await import('./TurnstileWidget');
  // Returns the token the form would post, read the way the real forms read it.
  const onSubmit = vi.fn((event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    return new FormData(event.currentTarget).get('cf-turnstile-response');
  });
  render(
    <form aria-label="apply" onSubmit={onSubmit} noValidate>
      <TurnstileWidget {...props} />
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
    vi.useRealTimers();
    vi.restoreAllMocks();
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

  it('runs a failed check again on Submit, says so, and reports the code', async () => {
    const { form, onSubmit } = await mountForm(TEST_KEY);
    act(() => widgetOptions?.['error-callback']?.('600010'));

    fireEvent.submit(form);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(window.turnstile?.reset).toHaveBeenCalledWith('widget-1');
    expect(screen.getByRole('alert').textContent).toContain('The security check failed');
    expect(vi.mocked(Sentry.captureMessage).mock.calls[0]?.[1]).toMatchObject({
      level: 'warning',
      tags: { turnstile: '600010' },
      fingerprint: ['turnstile-check-failed', window.location.hostname],
    });
  });

  it('lets the form through once a failed check has passed', async () => {
    const { form, onSubmit } = await mountForm(TEST_KEY);
    act(() => widgetOptions?.['error-callback']?.('300030'));
    fireEvent.submit(form);
    passCheck(form);

    fireEvent.submit(form);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('runs the check again after a post, because Cloudflare accepts a token once', async () => {
    const { form, onSubmit } = await mountForm(TEST_KEY);
    passCheck(form);
    const { humanCheckUsed } = await import('@/lib/forms/human-check');

    act(() => humanCheckUsed());
    fireEvent.submit(form);

    expect(window.turnstile?.reset).toHaveBeenCalledWith('widget-1');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('stays out of the way when no site key is set, as in local development', async () => {
    const { form, onSubmit } = await mountForm('');

    fireEvent.submit(form);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('hands the token to the form on a submit it lets through', async () => {
    const { form, onSubmit } = await mountForm(TEST_KEY);
    passCheck(form);

    fireEvent.submit(form);

    expect(onSubmit.mock.results[0]?.value).toBe('token-from-cloudflare');
    expect(window.turnstile?.reset).not.toHaveBeenCalled();
  });

  // A phone that slept, or a tab left in the background, runs its timers late:
  // the token on the page can be older than Cloudflare accepts.
  it('holds a submit whose token is four minutes old and runs the check again', async () => {
    const { form, onSubmit } = await mountForm(TEST_KEY);
    passCheck(form);
    const issuedAt = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(issuedAt + FOUR_MINUTES_MS);

    fireEvent.submit(form);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(window.turnstile?.reset).toHaveBeenCalledWith('widget-1');
    expect(screen.getByRole('alert').textContent).toBe(EXPIRED);
  });

  it('lets the form through once the check has passed again', async () => {
    const { form, onSubmit } = await mountForm(TEST_KEY);
    passCheck(form);
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + FOUR_MINUTES_MS);
    fireEvent.submit(form);

    act(() => widgetOptions?.callback?.('token-from-cloudflare'));
    fireEvent.submit(form);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('runs the check again by itself before the token is four minutes old', async () => {
    const { form } = await mountForm(TEST_KEY);
    vi.useFakeTimers();
    passCheck(form);

    vi.advanceTimersByTime(FOUR_MINUTES_MS - 1);
    expect(window.turnstile?.reset).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);

    expect(window.turnstile?.reset).toHaveBeenCalledWith('widget-1');
  });

  it('can run the check again every time Cloudflare reports the token expired', async () => {
    await mountForm(TEST_KEY);

    act(() => widgetOptions?.['expired-callback']?.());
    act(() => widgetOptions?.['expired-callback']?.());

    expect(window.turnstile?.reset).toHaveBeenCalledTimes(2);
  });

  describe('on a form that takes unverified submissions', () => {
    const NOT_NEEDED = 'The security check is not working in this browser. You can still submit.';

    it('says so when the check fails, and lets the form through', async () => {
      const { form, onSubmit } = await mountForm(TEST_KEY, { allowUnverified: true });
      act(() => widgetOptions?.['error-callback']?.('300010'));
      expect(screen.getByRole('alert').textContent).toBe(NOT_NEEDED);

      fireEvent.submit(form);

      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('lets the form through when the Cloudflare script never arrived', async () => {
      Reflect.deleteProperty(window, 'turnstile');
      const { form, onSubmit } = await mountForm(TEST_KEY, { allowUnverified: true });

      fireEvent.submit(form);

      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('still asks for a check that is only unfinished', async () => {
      const { form, onSubmit } = await mountForm(TEST_KEY, { allowUnverified: true });

      fireEvent.submit(form);

      expect(onSubmit).not.toHaveBeenCalled();
      expect(screen.getByRole('alert').textContent).toBe(UNCHECKED);
    });

    it('drops the message when the check then passes', async () => {
      const { form } = await mountForm(TEST_KEY, { allowUnverified: true });
      act(() => widgetOptions?.['error-callback']?.('300010'));

      passCheck(form);

      expect(screen.queryByRole('alert')).toBeNull();
    });
  });
});
