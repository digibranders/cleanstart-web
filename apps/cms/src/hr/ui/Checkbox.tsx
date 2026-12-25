import { Check, Minus } from '@phosphor-icons/react/dist/ssr';
import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes } from 'react';

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  readonly label: string;
  readonly description?: string | undefined;
  readonly invalid?: boolean;
  /** Keeps the label for assistive tech but hides it, for row-selection boxes in tables. */
  readonly hideLabel?: boolean;
  /** Mixed state for a table header when some rows are selected. The browser reports it as aria-checked="mixed". */
  readonly indeterminate?: boolean;
};

// The check is a Phosphor icon over the native input, so it follows --on-primary in both themes
// (a data-URI image cannot read a CSS variable).
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { id, label, description, invalid = false, hideLabel = false, indeterminate = false, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  // `indeterminate` is a DOM property with no attribute, so it is set on the node itself.
  const setRef = (node: HTMLInputElement | null): void => {
    if (node) node.indeterminate = indeterminate;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  return (
    <div className="flex items-start gap-2">
      <span className="relative flex size-[18px] shrink-0">
        <input
          ref={setRef}
          id={inputId}
          type="checkbox"
          aria-invalid={invalid || undefined}
          aria-describedby={description ? `${inputId}-description` : undefined}
          // The pseudo-element lifts the hit area to 32px while the box stays 18px.
          className="peer relative size-[18px] cursor-pointer appearance-none rounded-xs border-[1.5px] border-line-control bg-surface hover:border-primary checked:border-primary checked:bg-primary indeterminate:border-primary indeterminate:bg-primary disabled:cursor-not-allowed disabled:opacity-50 after:absolute after:-inset-2 after:content-['']"
          {...rest}
        />
        <Check
          size={12}
          weight="bold"
          aria-hidden="true"
          className="pointer-events-none absolute left-[3px] top-[3px] hidden text-on-primary peer-checked:block peer-indeterminate:hidden"
        />
        <Minus
          size={12}
          weight="bold"
          aria-hidden="true"
          className="pointer-events-none absolute left-[3px] top-[3px] hidden text-on-primary peer-indeterminate:block"
        />
      </span>
      <div className="flex flex-col">
        <label htmlFor={inputId} className={hideLabel ? 'sr-only' : 'cursor-pointer text-body text-fg'}>
          {label}
        </label>
        {description ? (
          <p id={`${inputId}-description`} className="text-small text-fg-muted">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
});
