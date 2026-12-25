import type { ReactElement } from 'react';

/** A one-key shortcut shown inside the button it triggers. Hidden from screen readers, which get `aria-keyshortcuts`. */
export function Kbd({ children }: { readonly children: string }): ReactElement {
  return (
    <span aria-hidden="true" className="grid h-[18px] min-w-[18px] place-items-center rounded-xs border border-current px-1 text-[11px] font-medium leading-none opacity-60">
      {children}
    </span>
  );
}
