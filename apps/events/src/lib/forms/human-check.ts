const HUMAN_CHECK_USED = "cs:human-check-used";

/**
 * Call once a form has posted its Turnstile token, whatever the answer was.
 * Cloudflare accepts a token once, so a retry with the same one is refused as a
 * duplicate. `TurnstileWidget` runs the check again when it hears this.
 */
export const humanCheckUsed = (): void => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(HUMAN_CHECK_USED));
};

export const onHumanCheckUsed = (listener: () => void): (() => void) => {
  window.addEventListener(HUMAN_CHECK_USED, listener);
  return () => window.removeEventListener(HUMAN_CHECK_USED, listener);
};
