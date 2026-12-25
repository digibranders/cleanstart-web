'use client';

import { Eye, EyeSlash } from '@phosphor-icons/react';
import Link from 'next/link';
import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';

import { Banner, Button, Field, TextInput } from '../ui';

import { AUTH_MESSAGES, loginErrorMessage } from './auth-errors';

export function SignInForm({ next, forgotHref }: { readonly next: string; readonly forgotHref: string }): ReactElement {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    if (!email || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        // A full load, so every server component reads the new session.
        window.location.assign(next);
        return;
      }
      setError(loginErrorMessage(res.status, await res.json().catch(() => null)));
    } catch {
      setError(AUTH_MESSAGES.network);
    }
    setBusy(false);
  };

  return (
    // method="post": if someone submits before the page is ready, the password must not end up in the address.
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <Field id="email" label="Email">
        <TextInput id="email" name="email" type="email" autoComplete="username" required autoFocus readOnly={busy} invalid={error !== null} size="lg" />
      </Field>
      <Field id="password" label="Password">
        <TextInput
          id="password"
          size="lg"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          required
          readOnly={busy}
          invalid={error !== null}
          suffix={
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((shown) => !shown)}
              className="flex size-8 items-center justify-center rounded-xs text-fg-subtle hover:text-fg"
            >
              {showPassword ? <EyeSlash size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          }
        />
      </Field>
      <div className="flex justify-end">
        <Link href={forgotHref} className="text-small text-accent-fg hover:underline">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" variant="primary" size="xl" loading={busy} className="w-full">
        Sign in
      </Button>
    </form>
  );
}
