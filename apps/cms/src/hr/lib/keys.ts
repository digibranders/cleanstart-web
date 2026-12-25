const TEXT_FIELDS = 'textarea, select, input:not([type="checkbox"], [type="radio"], [type="button"])';

/** One-letter shortcuts must do nothing while a field is taking text. */
export const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || target.matches(TEXT_FIELDS));
