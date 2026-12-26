// @vitest-environment happy-dom
import * as Sentry from "@sentry/nextjs";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SiteEvent } from "@/lib/cms";

vi.mock("@sentry/nextjs", () => ({ captureMessage: vi.fn() }));
// Stands in for the Cloudflare script having loaded: next/script calls onReady.
vi.mock("next/script", () => ({
  default: ({ onReady }: { onReady?: () => void }) => {
    useEffect(() => onReady?.(), [onReady]);
    return null;
  },
}));

const EVENT: SiteEvent = {
  slug: "test-event",
  title: "Test event",
  description: null,
  dateLabel: null,
  venue: null,
  registrationOpen: true,
  partners: [],
  form: {
    slug: "test-event-form",
    submitLabel: "Register",
    fields: [
      {
        name: "email",
        type: "email",
        label: "Email",
        required: true,
        placeholder: null,
        helpText: null,
        options: [],
        minLength: null,
        maxLength: null,
        requireBusinessEmail: false,
        conditions: { mode: "all", rules: [] },
      },
    ],
  },
};

type RenderOptions = Parameters<NonNullable<Window["turnstile"]>["render"]>[1];
let widgetOptions: RenderOptions | undefined;
let container: HTMLElement | undefined;
const submitFetch = vi.fn<() => Promise<Response>>();

const answer = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const postedTokens = (): unknown[] =>
  vi
    .mocked(fetch)
    .mock.calls.filter(([url]) => String(url).endsWith("/api/leads/submit"))
    .map(([, init]) => (JSON.parse(String(init?.body)) as { turnstileToken?: string }).turnstileToken);

// Cloudflare writes the token into a hidden input inside its container.
const passCheck = (token: string): void => {
  let input = container?.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]');
  if (!input) {
    input = document.createElement("input");
    input.type = "hidden";
    input.name = "cf-turnstile-response";
    container?.append(input);
  }
  input.value = token;
  act(() => widgetOptions?.callback?.(token));
};

const mountFilledForm = async (): Promise<HTMLFormElement> => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "1x00000000000000000000AA");
  vi.resetModules();
  const { EventRegistrationForm } = await import("./EventRegistrationForm");
  render(<EventRegistrationForm event={EVENT} />);
  fireEvent.change(screen.getByLabelText(/^Email/u), { target: { value: "visitor@example.com" } });
  fireEvent.click(screen.getByRole("checkbox"));
  const form = screen.getByRole("button", { name: "Register" }).closest("form");
  if (!form) throw new Error("the Register button is not in a form");
  return form;
};

describe("EventRegistrationForm retry", () => {
  beforeEach(() => {
    widgetOptions = undefined;
    submitFetch.mockReset();
    vi.mocked(Sentry.captureMessage).mockClear();
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string | URL | Request, _init?: RequestInit) =>
        String(url).endsWith("/api/leads/submit")
          ? submitFetch()
          : Promise.resolve(answer(200, { country: "IN" })),
      ),
    );
    window.turnstile = {
      render: (element, options) => {
        container = element;
        widgetOptions = options;
        return "widget-1";
      },
      // Cloudflare clears the token when the check runs again.
      reset: vi.fn(() => {
        const input = container?.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]');
        if (input) input.value = "";
      }),
      remove: vi.fn(),
    };
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(window, "turnstile");
  });

  it.each([
    ["the connection drops", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["the CMS fails", () => Promise.resolve(answer(500, { ok: false, error: "internal_error" }))],
    [
      "the CMS refuses a field",
      () =>
        Promise.resolve(
          answer(400, {
            ok: false,
            error: "invalid_fields",
            issues: [{ fieldName: "email", message: "Use another email." }],
          }),
        ),
    ],
  ])("sends a new token on the second try after %s", async (_case, firstAnswer) => {
    const form = await mountFilledForm();
    submitFetch.mockImplementationOnce(firstAnswer);
    submitFetch.mockImplementationOnce(() => Promise.resolve(answer(200, { ok: true })));

    passCheck("first-token");
    fireEvent.submit(form);
    await waitFor(() => expect(screen.getByRole("button").textContent).toBe("Register"));
    expect(window.turnstile?.reset).toHaveBeenCalledWith("widget-1");

    // Pressed again before the new check has passed: held, nothing sent.
    fireEvent.submit(form);
    expect(postedTokens()).toEqual(["first-token"]);

    passCheck("second-token");
    fireEvent.submit(form);
    await screen.findByText("Registered");
    expect(postedTokens()).toEqual(["first-token", "second-token"]);
  });

  it("runs a failed check again on Submit and keeps what was typed", async () => {
    const form = await mountFilledForm();
    submitFetch.mockImplementationOnce(() => Promise.resolve(answer(200, { ok: true })));
    act(() => widgetOptions?.["error-callback"]?.("300010"));

    fireEvent.submit(form);

    expect(window.turnstile?.reset).toHaveBeenCalledWith("widget-1");
    expect(screen.getByRole("alert").textContent).toContain("The security check failed");
    expect(vi.mocked(Sentry.captureMessage).mock.calls[0]?.[1]).toMatchObject({
      tags: { turnstile: "300010" },
      fingerprint: ["turnstile-check-failed", window.location.hostname],
    });
    expect(postedTokens()).toEqual([]);

    passCheck("new-token");
    fireEvent.submit(form);
    await screen.findByText("Registered");
    expect(postedTokens()).toEqual(["new-token"]);
  });

  it("asks for a reload only when the Cloudflare script never arrived", async () => {
    Reflect.deleteProperty(window, "turnstile");
    const form = await mountFilledForm();

    fireEvent.submit(form);

    expect(screen.getByRole("alert").textContent).toContain("Reload the page");
    expect(postedTokens()).toEqual([]);
  });
});
