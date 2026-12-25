'use client';

import { Combobox, Popover } from '@cleanstart/ui';
import { CaretDown } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import type { ReactElement } from 'react';

import type { RoleCount } from '../../payload/lib/careers/screening/store';
import { buttonClass } from '../ui';

import { ALL_ROLES, roleOptions } from './role-options';

export function RolePicker({
  roles,
  activeNew,
  value,
  onChange,
}: {
  readonly roles: readonly RoleCount[] | null;
  readonly activeNew: number;
  readonly value: number | null;
  readonly onChange: (role: number | null) => void;
}): ReactElement {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const label = value === null ? 'All active roles' : (roles?.find((role) => role.id === value)?.title ?? (roles ? 'Unknown role' : 'Loading role'));
  const close = (): void => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Role: ${label}. Change role`}
        title={label}
        onClick={() => (open ? close() : setOpen(true))}
        className={buttonClass('secondary', 'lg', 'max-w-[340px] justify-between')}
      >
        <span className="truncate">{label}</span>
        <CaretDown size={14} aria-hidden="true" className="shrink-0 text-fg-subtle" />
      </button>
      <Popover open={open} onClose={close} anchorRef={trigger} placement="bottom-start" ariaLabel="Choose a role" className="w-[380px]">
        <div
          ref={list}
          // The shared picker moves its highlight without scrolling to it.
          onKeyUp={() => list.current?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' })}
        >
          <Combobox
            options={roleOptions(roles ?? [], activeNew, query)}
            value={value ?? ALL_ROLES}
            query={query}
            onQueryChange={setQuery}
            loading={roles === null}
            placeholder="Find a role"
            emptyLabel="No role matches."
            ariaLabel="Roles"
            autoFocus
            onChange={(next) => {
              onChange(next === ALL_ROLES ? null : next);
              close();
            }}
            renderOption={(option) =>
              option.disabled ? (
                <span className="text-small font-semibold text-fg-subtle">{option.label}</span>
              ) : (
                <>
                  <span className="min-w-0 flex-1 truncate" title={option.label}>
                    {option.label}
                  </span>
                  <span className="shrink-0 text-small text-fg-subtle tabular-nums">{option.description}</span>
                </>
              )
            }
          />
        </div>
      </Popover>
    </>
  );
}
