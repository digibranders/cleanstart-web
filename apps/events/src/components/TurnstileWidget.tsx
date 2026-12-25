"use client";

import * as Sentry from "@sentry/nextjs";
import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback?: (token: string) => void;
          "error-callback"?: () => void;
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

const TOKEN_FIELD = "cf-turnstile-response";

const HOLD_MESSAGES = {
  unchecked: "Finish the human check above, then submit again.",
  "not-loaded":
    "The security check did not load. Reload the page, or turn off any content blocker for this site, then try again.",
} as const;

interface TurnstileWidgetProps {
  /** Called with the challenge token once the user passes. */
  onToken?: (token: string) => void;
  /** Called if the challenge encounters an error. */
  onError?: () => void;
  /** Called when a previously-issued token expires. */
  onExpired?: () => void;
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
 * says why underneath itself, the same as apps/web's widget: the CMS refuses a
 * post without a token.
 *
 * Requires NEXT_PUBLIC_TURNSTILE_SITE_KEY in the environment.
 */
export function TurnstileWidget({
  onToken,
  onError,
  onExpired,
  className,
}: TurnstileWidgetProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [hold, setHold] = useState<keyof typeof HOLD_MESSAGES | null>(null);
  // Set by error-callback: the script is on the page but the widget is not working.
  const failedRef = useRef(false);

  useEffect(() => {
    const form = containerRef.current?.closest("form");
    if (!form || !SITE_KEY) return;

    const holdWithoutToken = (event: SubmitEvent): void => {
      if (new FormData(form).get(TOKEN_FIELD)) return;
      event.preventDefault();
      // The form's own onSubmit is React's, which listens above this element.
      event.stopPropagation();
      if (window.turnstile && !failedRef.current) {
        setHold("unchecked");
      } else {
        setHold("not-loaded");
        const host = window.location.hostname;
        Sentry.captureMessage(`Turnstile did not load or failed on ${host}: a visitor could not submit a form`, {
          level: "warning",
          fingerprint: ["turnstile-not-loaded", host],
        });
      }
      // Enter in a field at the top of a long form submits it too.
      containerRef.current?.scrollIntoView({ block: "nearest" });
    };

    form.addEventListener("submit", holdWithoutToken);
    return () => form.removeEventListener("submit", holdWithoutToken);
  }, []);

  const handleReady = useCallback(() => {
    if (!containerRef.current || !window.turnstile) return;
    // Prevent double-render in React 18 strict mode.
    if (widgetIdRef.current !== null) return;

    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: SITE_KEY,
      theme: "light",
      size: "normal",
      callback: (token: string) => {
        failedRef.current = false;
        setHold(null);
        onToken?.(token);
      },
      "error-callback": () => {
        failedRef.current = true;
        onError?.();
      },
      "expired-callback": () => {
        onExpired?.();
        // Reset so the user can re-verify.
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
          widgetIdRef.current = null;
        }
      },
    });
  }, [onToken, onError, onExpired]);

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
          <p role="alert" className="mt-1.5 text-[length:var(--fs-caption)] text-[#D14343]">
            {HOLD_MESSAGES[hold]}
          </p>
        ) : null}
      </div>
    </>
  );
}
