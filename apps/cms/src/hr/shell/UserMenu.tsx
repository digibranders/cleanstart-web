'use client';

import { DropdownMenu, type DropdownMenuItem } from '@cleanstart/ui';
import { CaretDown, Check, SignOut } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import type { ReactElement } from 'react';

import { signOut } from '../auth/SignOutButton';
import { useTheme } from '../theme/ThemeProvider';
import type { ThemePreference } from '../theme/theme-script';
import { Avatar } from '../ui';

export type ShellUser = { readonly id: number; readonly name: string; readonly email: string; readonly roleLabel: string };

const THEMES: ReadonlyArray<{ readonly id: ThemePreference; readonly label: string }> = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'Match my computer' },
];

export function UserMenu({ user, signInHref }: { readonly user: ShellUser; readonly signInHref: string }): ReactElement {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { preference, setPreference } = useTheme();

  const close = (): void => {
    setOpen(false);
    trigger.current?.focus();
  };

  const items: DropdownMenuItem[] = [
    { kind: 'label', id: 'account', label: `${user.email} (${user.roleLabel})` },
    { kind: 'separator', id: 'account-sep' },
    { kind: 'label', id: 'theme', label: 'Theme' },
    ...THEMES.map(
      (theme): DropdownMenuItem => ({
        kind: 'item',
        id: `theme-${theme.id}`,
        label: theme.id === preference ? `${theme.label} (current)` : theme.label,
        icon: theme.id === preference ? <Check aria-hidden="true" /> : undefined,
        onSelect: () => {
          setPreference(theme.id);
          close();
        },
      }),
    ),
    { kind: 'separator', id: 'sep' },
    { kind: 'item', id: 'sign-out', label: 'Sign out', icon: <SignOut aria-hidden="true" />, onSelect: () => void signOut(signInHref) },
  ];

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        onClick={() => setOpen((shown) => !shown)}
        className="flex h-10 items-center gap-2 rounded-sm pl-1.5 pr-2 text-on-bar transition-[background-color] duration-(--duration-fast) hover:bg-bar-hover aria-expanded:bg-bar-active"
      >
        <Avatar name={user.name} id={user.id} />
        <span className="max-w-[200px] truncate text-body-strong">{user.name}</span>
        <CaretDown size={14} aria-hidden="true" className="shrink-0 text-on-bar-muted" />
      </button>
      <DropdownMenu open={open} onClose={close} anchorRef={trigger} items={items} placement="bottom-end" ariaLabel="Account" />
    </>
  );
}
