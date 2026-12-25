'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';

import { Banner, Button, Field, TextInput } from '../ui';

import { AUTH_MESSAGES } from './auth-errors';

export function ForgotForm({ signInHref }: { readonly signInHref: string }): ReactElement {
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (state === 'busy') return;
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim();
    if (!email) {
      setError('Enter your email.');
      return;
    }
    setState('busy');
    setError(null);
    try {
      const res = await fetch('/api/users/forgot-password', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      // The answer is the same whether or not the address has an account.
      if (res.ok) {
        setState('sent');
        return;
      }
      setError(AUTH_MESSAGES.unknown);
    } catch {
      setError(AUTH_MESSAGES.network);
    }
    setState('idle');
  };

  if (state === 'sent') {
    return (
      <div className="flex flex-col gap-5">
        <Banner tone="success">
          If that address has an account, a reset link is on its way. The link opens the CMS. After you set a new
          password there, come back here to sign in.
        </Banner>
        <Link href={signInHref} className="text-small text-accent-fg hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <Field id="email" label="Email">
        <TextInput id="email" name="email" type="email" autoComplete="username" required autoFocus readOnly={state === 'busy'} invalid={error !== null} size="lg" />
      </Field>
      <Button type="submit" variant="primary" size="xl" loading={state === 'busy'} className="w-full">
        Send reset link
      </Button>
      <Link href={signInHref} className="self-start text-small text-accent-fg hover:underline">
        Back to sign in
      </Link>
    </form>
  );
}
