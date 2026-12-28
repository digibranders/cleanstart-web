'use client';

import { DropdownMenu } from '@cleanstart/ui';
import { CaretDown, Check } from '@phosphor-icons/react';
import type { ReactElement } from 'react';
import { useCallback, useRef, useState } from 'react';

type Option<T extends string> = { readonly value: T; readonly label: string };

type Props<T extends string> = {
  /** The chosen value, or null for a menu that only starts an action. */
  readonly value: T | null;
  readonly options: ReadonlyArray<Option<T>>;
  readonly onChange: (value: T) => void;
  readonly ariaLabel: string;
  /** Shown when nothing is chosen. */
  readonly placeholder?: string;
  readonly disabled?: boolean;
  readonly className?: string;
};

/** Pick one of a short list. The CMS's own menu instead of the browser's select, so it looks the same everywhere. */
export const MenuSelect = <T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder = '',
  disabled = false,
  className,
}: Props<T>): ReactElement => {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const current = options.find((option) => option.value === value)?.label ?? placeholder;
  const close = useCallback(() => {
    setOpen(false);
    trigger.current?.focus();
  }, []);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`cs-menu-select${className ? ` ${className}` : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${current}`}
        disabled={disabled}
        onClick={() => setOpen((was) => !was)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' || open) return;
          event.preventDefault();
          setOpen(true);
        }}
      >
        <span>{current}</span>
        <CaretDown size={12} aria-hidden="true" />
      </button>
      <DropdownMenu
        open={open}
        onClose={close}
        anchorRef={trigger}
        ariaLabel={ariaLabel}
        items={options.map((option) => ({
          kind: 'item',
          id: option.value,
          label: (
            <span className="cs-menu-select__option">
              {option.label}
              {option.value === value ? (
                <>
                  <Check size={14} aria-hidden="true" />
                  <span className="cs-visually-hidden">Selected</span>
                </>
              ) : null}
            </span>
          ),
          onSelect: () => {
            if (option.value !== value) onChange(option.value);
          },
        }))}
      />
    </>
  );
};
