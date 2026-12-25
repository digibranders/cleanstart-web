import { forwardRef } from 'react';
import type { TextareaHTMLAttributes } from 'react';

import { controlClass } from './TextInput';

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  readonly invalid?: boolean;
  readonly describedBy?: string | undefined;
};

// Grows with its content from `rows` up to 288px using field-sizing; browsers
// without it keep a fixed box with scrolling.
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { invalid = false, describedBy, className, rows = 3, ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={controlClass(invalid, `max-h-72 px-3 py-2 [field-sizing:content] ${className ?? ''}`)}
      {...rest}
    />
  );
});
