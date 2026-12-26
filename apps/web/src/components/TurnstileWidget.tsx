"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";

import { FIELD_ERROR_TEXT } from "@/components/forms/field-surface";
import { onHumanCheckUsed } from "@/lib/forms/human-check";
import {
  reportBadSiteKey,
  reportCheckFailed,
  reportWidgetError,
  reportWidgetMissing,
} from "@/lib/forms/turnstile-site-key";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback?: (token: string) => void;
          "error-callback"?: (code?: string) => void;
          "expired-callback"?: () => void;
          theme?: "light" | "dark" | "auto";
          size?: "normal" | "compact";
        },
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

if (typeof window !== "undefined") {
  reportBadSiteKey(SITE_KEY, process.env.NODE_ENV, window.location.hostname);
}

const TOKEN_FIELD = "cf-turnstile-response";

// Cloudflare rejects a token 300 seconds after it issued it, and the CMS checks
// it only after the whole upload has arrived. Stop at 240 so a slow one makes it.
const TOKEN_MAX_AGE_MS = 240_000;

const HOLD_MESSAGES = {
  unchecked: "Finish the human check above, then submit again.",
  expired: "The human check expired. Finish it again above, then submit.",
  failed:
    "The security check failed, so it is running again. Wait for it to pass, then submit. If it keeps failing, open this page in another browser.",
  "not-loaded":
    "The security check did not load. Reload the page, or turn off any content blocker for this site, then try again.",
  "not-needed": "The security check is not working in this browser. You can still submit.",
} as const;

interface TurnstileWidgetProps {
  /** Called with the challenge token once the user passes. */
  onToken?: (token: string) => void;
  /** Called if the challenge encounters an error. */
  onError?: () => void;
  /** Called when a previously-issued token expires. */
  onExpired?: () => void;
  /**
   * Let the form submit without a token when the check failed or never loaded.
   * Only for a form whose endpoint stores such a submission as unverified.
   */
  allowUnverified?: boolean;
  className?: string;
}

/**
 * Cloudflare Turnstile CAPTCHA widget.
 *
 * Loads the Turnstile script via next/script (deduplicated across the page)
 * and renders the widget via the explicit API once the script is ready.
 * Cloudflare automatically injects a hidden `cf-turnstile-response` input
 * into the container, so the token is included in any surrounding <form>
 * submission without extra wiring.
 *
 * While there is no token the widget holds the surrounding form's submit and
 * says why underneath itself. The CMS refuses a post without a token, and a
 * visitor who pressed Submit before ticking the box used to lose their entry
 * to that refusal.
 * A token older than TOKEN_MAX_AGE_MS is held the same way, and the check runs
 * again, because Cloudflare would reject it.
 *
 * `allowUnverified` skips the hold when the check itself is what failed. A check
 * that is only unfinished, or a token that expired, still holds the form.
 *
 * Requires NEXT_PUBLIC_TURNSTILE_SITE_KEY in the environment.
 */
export function TurnstileWidget({
  onToken,
  onError,
  onExpired,
  allowUnverified = false,
  className,
}: TurnstileWidgetProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [hold, setHold] = useState<keyof typeof HOLD_MESSAGES | null>(null);
  // Cloudflare's code for the last failure, until the check passes or runs again.
  const failureRef = useRef<string | null>(null);
  const issuedAtRef = useRef(0);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const runCheckAgain = useCallback((): void => {
    failureRef.current = null;
    // Any token still on the page is spent or expired.
    issuedAtRef.current = 0;
    if (widgetIdRef.current && window.turnstile) window.turnstile.reset(widgetIdRef.current);
  }, []);

  useEffect(() => () => clearTimeout(refreshTimerRef.current), []);

  useEffect(() => onHumanCheckUsed(runCheckAgain), [runCheckAgain]);

  useEffect(() => {
    const form = containerRef.current?.closest("form");
    if (!form || !SITE_KEY) return;

    const holdWithoutToken = (event: SubmitEvent): void => {
      const hasToken = Boolean(new FormData(form).get(TOKEN_FIELD));
      // Measured at the press, not by the refresh timer: a phone that slept or a
      // background tab runs timers late and would post a token Cloudflare rejects.
      const expired = hasToken && Date.now() - issuedAtRef.current >= TOKEN_MAX_AGE_MS;
      if (hasToken && !expired) return;
      if (allowUnverified && !hasToken && (!window.turnstile || failureRef.current)) return;
      event.preventDefault();
      // The form's own onSubmit is React's, which listens above this element.
      event.stopPropagation();
      if (expired) {
        runCheckAgain();
        setHold("expired");
      } else if (!window.turnstile) {
        setHold("not-loaded");
        reportWidgetMissing(window.location.hostname);
      } else if (failureRef.current) {
        reportCheckFailed(window.location.hostname, failureRef.current);
        runCheckAgain();
        setHold("failed");
      } else {
        setHold("unchecked");
      }
      // Enter in a field at the top of a long form submits it too.
      containerRef.current?.scrollIntoView({ block: "nearest" });
    };

    form.addEventListener("submit", holdWithoutToken);
    return () => form.removeEventListener("submit", holdWithoutToken);
  }, [runCheckAgain, allowUnverified]);

  const handleReady = useCallback(() => {
    if (!containerRef.current || !window.turnstile) return;
    // Prevent double-render in React 18 strict mode.
    if (widgetIdRef.current !== null) return;

    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: SITE_KEY,
      theme: "light",
      size: "normal",
      callback: (token: string) => {
        failureRef.current = null;
        issuedAtRef.current = Date.now();
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = setTimeout(runCheckAgain, TOKEN_MAX_AGE_MS);
        setHold(null);
        onToken?.(token);
      },
      "error-callback": (code) => {
        failureRef.current = code ?? "unknown";
        reportWidgetError(code, window.location.hostname);
        if (allowUnverified) setHold("not-needed");
        onError?.();
      },
      "expired-callback": () => {
        onExpired?.();
        // Reset so the user can re-verify.
        runCheckAgain();
      },
    });
  }, [onToken, onError, onExpired, runCheckAgain, allowUnverified]);

  return (
    <>
      {/*
       * Deduplicated by Next.js — only one <script> tag is emitted per page
       * even if multiple TurnstileWidget instances are mounted.
       * `onReady` fires both on initial load and after fast client navigations.
       */}
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={handleReady}
      />
      <div>
        <div ref={containerRef} className={className} />
        {hold ? (
          <p
            role="alert"
            aria-live="polite"
            className="mt-1.5"
            style={{
              color: hold === "not-needed" ? "rgba(17,17,17,0.7)" : FIELD_ERROR_TEXT,
              fontFamily: "var(--font-display), 'Manrope', sans-serif",
              fontSize: "var(--fs-caption)",
              lineHeight: 1.35,
            }}
          >
            {HOLD_MESSAGES[hold]}
          </p>
        ) : null}
      </div>
    </>
  );
}
