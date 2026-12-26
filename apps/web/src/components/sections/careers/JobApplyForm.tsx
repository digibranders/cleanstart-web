"use client";

import { resumeTypeFromBytes } from "@cleanstart/forms";
import { useEffect, useId, useRef, useState } from "react";

import { StatusBanner, useFormStatus } from "@/components/forms/StatusBanner";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { PhoneField } from "@/components/forms/PhoneField";
import { TextField } from "@/components/forms/TextField";
import {
  emptyPhoneValue,
  toE164,
  validatePhone,
  type PhoneValue,
} from "@/lib/forms/phone-value";
import { useAttribution } from "@/components/attribution/AttributionProvider";
import { useConversionRedirect } from "@/lib/thank-you/useConversionRedirect";
import { useDetectedCountry } from "@/lib/forms/useDetectedCountry";
import {
  emailError,
  issuesToErrors,
  linkedinError,
  requiredText,
} from "@/lib/forms/validate";
import { submitApplication } from "@/lib/careers/submitApplication";
import { trackEvent } from "@/lib/analytics/track";

const MAX_RESUME_BYTES = 10 * 1024 * 1024;
const RESUME_ACCEPT =
  ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const ACCENT = "#4a3bf1";

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
const CONSENT_TEXT =
  "I consent to CleanStart storing and processing my application data and resume for recruitment purposes.";
const GENERIC_FAILURE =
  "Your application couldn't be submitted. Please check your connection and try again.";
// Keyed by the error code the CMS apply endpoint returns. Anything missing
// here, a dropped connection included, falls back to GENERIC_FAILURE.
const FAILURE_MESSAGES: Readonly<Record<string, string>> = {
  invalid_body:
    "Some details didn't pass our checks. Please check each field, then try again.",
  capture_failed:
    "We couldn't save your application just now. Nothing is wrong with your details. Please try again in a minute.",
  turnstile_failed:
    "We couldn't confirm the security check. Finish the human check above the submit button, then try again.",
  rate_limited:
    "Too many attempts from your network. Please wait a few minutes and try again.",
  resume_required: "Please attach your resume: a PDF, DOC, or DOCX file.",
  resume_type_unsupported:
    "We couldn't read that resume as a PDF, DOC or DOCX. Save it as a new PDF, attach it, then submit again.",
  resume_too_large: "Your resume is over 10 MB. Please upload a smaller file.",
  cover_letter_file_invalid:
    "The cover letter file must be a PDF, DOC, or DOCX under 10 MB.",
  payload_too_large:
    "Your files are too large to upload together. Please keep each under 10 MB.",
  invalid_job:
    "This role is no longer accepting applications. Please see our other open roles.",
};
const HEAR_OPTIONS = [
  "LinkedIn",
  "Job board",
  "Referral",
  "Search engine",
  "Event / conference",
  "Other",
] as const;

// Each field's element id, in the order the fields appear, so focus lands on
// the first one that needs fixing. The keys are also the names the CMS uses.
const FIELD_IDS = {
  firstName: "firstName",
  lastName: "lastName",
  email: "email",
  phone: "apply-phone",
  location: "location",
  linkedinUrl: "linkedinUrl",
} as const;
type FieldKey = keyof typeof FIELD_IDS;
type FieldErrors = Partial<Record<FieldKey, string | undefined>>;
const FIELD_KEYS = Object.keys(FIELD_IDS) as FieldKey[];
const API_FIELDS = Object.fromEntries(FIELD_KEYS.map((key) => [key, key]));

interface JobApplyFormProps {
  jobSlug: string;
  jobTitle: string;
}

/**
 * Per-job application form for CMS-native, open roles. Posts a resume file as
 * multipart through `submitApplication` → CMS `/api/career-applications/apply`.
 * Full content-column width with a tight vertical rhythm, indigo accent, and a
 * dashed drop-zone. The Turnstile widget injects a hidden `cf-turnstile-response`
 * input read off FormData on submit.
 */
export function JobApplyForm({
  jobSlug,
  jobTitle,
}: JobApplyFormProps): React.ReactElement {
  const [busy, setBusy] = useState(false);
  const { status, setStatus, statusRef } = useFormStatus({
    successAutoHideMs: 6000,
  });
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const inFlightRef = useRef(false);
  const redirectToThankYou = useConversionRedirect();
  const { getAttribution } = useAttribution();
  const [phone, setPhone] = useState<PhoneValue>(() => emptyPhoneValue());
  const [values, setValues] = useState({
    firstName: "",
    lastName: "",
    email: "",
    location: "",
    linkedinUrl: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const { country: detectedCountry, detected } = useDetectedCountry();
  const touchedCountryRef = useRef(false);

  // Adopt the detected country until the applicant picks one themselves.
  useEffect(() => {
    if (!detected || touchedCountryRef.current) return;
    setPhone((prev) => ({ ...prev, country: detectedCountry }));
  }, [detected, detectedCountry]);

  const setValue =
    (key: keyof typeof values) =>
    (next: string): void => {
      setValues((prev) => ({ ...prev, [key]: next }));
      if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    };

  /** Shows the messages under their fields and reports whether there were any. */
  const showErrors = (found: FieldErrors): boolean => {
    setErrors(found);
    const first = FIELD_KEYS.find((key) => found[key]);
    if (first) document.getElementById(FIELD_IDS[first])?.focus();
    return first !== undefined;
  };

  // Auto-grow the cover-letter textarea: starts at one line, expands to fit
  // typed/pasted content, then scrolls only once it reaches the cap. The
  // overflow stays hidden below the cap so an empty/short field never shows a
  // phantom scrollbar.
  const COVER_MAX_PX = 220;
  const resizeCover = (el: HTMLTextAreaElement): void => {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, COVER_MAX_PX)}px`;
    el.style.overflowY = el.scrollHeight > COVER_MAX_PX ? "auto" : "hidden";
  };

  const onSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    e.preventDefault();
    if (inFlightRef.current) return;
    setStatus(null);

    const form = e.currentTarget;
    const fd = new FormData(form);

    // The form is noValidate, so `required` on an input stops nothing: these
    // are the rules the CMS applies, checked before the resume is uploaded.
    const invalid = showErrors({
      firstName: requiredText(values.firstName, "First name", { max: 120 }) ?? undefined,
      lastName: requiredText(values.lastName, "Last name", { max: 120 }) ?? undefined,
      email: emailError(values.email) ?? undefined,
      phone: validatePhone(phone, { required: false }) ?? undefined,
      linkedinUrl: linkedinError(values.linkedinUrl) ?? undefined,
    });
    if (invalid) return;

    if (fd.get("consent_recruitment") == null) {
      setStatus({
        tone: "error",
        title: "Consent required",
        message:
          "Please tick the consent box so we can process your application.",
      });
      return;
    }

    if (!resumeFile || resumeFile.size === 0) {
      setStatus({
        tone: "error",
        title: "Resume required",
        message: "Please attach your resume: a PDF, DOC, or DOCX file.",
      });
      return;
    }
    const resume = resumeFile;

    const turnstileToken = fd.get("cf-turnstile-response");
    const phoneE164 = toE164(phone);
    const location = values.location.trim();
    const howDidYouHear = String(fd.get("howDidYouHear") ?? "").trim();
    const coverLetter = String(fd.get("coverLetter") ?? "").trim();
    const linkedinUrl = values.linkedinUrl.trim();

    inFlightRef.current = true;
    setBusy(true);
    const result = await submitApplication({
      jobSlug,
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
      resume,
      consent: {
        snapshot: CONSENT_TEXT,
        givenAt: new Date().toISOString(),
        categories: ["recruitment"],
      },
      ...(phoneE164 ? { phone: phoneE164 } : {}),
      ...(location ? { location } : {}),
      ...(howDidYouHear ? { howDidYouHear } : {}),
      ...(coverLetter ? { coverLetter } : {}),
      ...(coverFile ? { coverLetterFile: coverFile } : {}),
      ...(linkedinUrl ? { linkedinUrl } : {}),
      ...(typeof turnstileToken === "string" ? { turnstileToken } : {}),
      ...(typeof window !== "undefined" ? { source: window.location.href } : {}),
      attribution: getAttribution(),
    });
    if (result.ok) {
      trackEvent("job_application", { job_slug: jobSlug });
      // Left busy and in-flight: this component is about to unmount into the
      // thank-you page, and clearing them would show a ready-looking form for
      // the length of the navigation and allow a second submit.
      redirectToThankYou("job-application");
    } else {
      setBusy(false);
      // A rule only the server knows still lands under the field it is about.
      const onField = showErrors(issuesToErrors(result.issues, API_FIELDS));
      setStatus({
        tone: "error",
        title: "Submission failed",
        message: onField
          ? "Check the highlighted fields, then submit again."
          : (FAILURE_MESSAGES[result.error] ?? GENERIC_FAILURE),
      });
      inFlightRef.current = false;
    }
  };

  return (
    <section
      className="relative w-full overflow-x-clip"
      style={{
        // A white card on a white page can only be told apart by a hairline
        // border, which is why one was there. Tinting the canvas instead lets
        // the card be pure white and lifted, and the gradient starts and ends
        // at #FFFFFF so there is no seam against the white content above.
        background:
          "linear-gradient(180deg, #FFFFFF 0%, #F5F6FB 22%, #F5F6FB 78%, #FFFFFF 100%)",
      }}
    >
      {/* Soft indigo pool under the card, so the elevation reads as light
          falling on a surface rather than a drop shadow pasted behind a box. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: "min(1100px, 120%)",
          height: "70%",
          background:
            "radial-gradient(ellipse at center, rgba(74,59,241,0.06) 0%, rgba(74,59,241,0) 70%)",
        }}
      />
      <div className="relative mx-auto max-w-[820px] px-6 sm:px-10 pt-2 pb-24">
          <form
            ref={formRef}
            onSubmit={onSubmit}
            className="bg-white"
            style={{
              borderRadius: "20px",
              padding: "clamp(20px, 3.2vw, 36px)",
              // Three layers rather than one: a tight contact shadow, a mid
              // spread, and a wide ambient pool. A single blurred shadow reads
              // flat; stacking the way real light falls off is what makes a
              // surface look lifted. Tinted with the site's #09063F indigo, as
              // the buttons and popovers already are, not neutral black.
              //
              // The final inset is a hairline ring standing in for the border
              // it replaces: it keeps the edge crisp on high-DPI screens
              // without drawing a box around the form.
              boxShadow: [
                "0 1px 2px rgba(9,6,63,0.04)",
                "0 8px 24px -8px rgba(9,6,63,0.10)",
                "0 36px 72px -28px rgba(9,6,63,0.16)",
                "inset 0 0 0 1px rgba(9,6,63,0.05)",
              ].join(", "),
            }}
            noValidate
          >
            <h2
              className="font-display"
              style={{
                fontSize: "var(--fs-h4)",
                fontWeight: 600,
                lineHeight: 1.2,
                letterSpacing: "-0.02em",
                color: "#111",
                marginBottom: "16px",
              }}
            >
              Apply for {jobTitle}
            </h2>

            {status ? <StatusBanner ref={statusRef} {...status} /> : null}

            {/* Honeypot — visually hidden, kept out of the tab order. */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{
                position: "absolute",
                width: "1px",
                height: "1px",
                padding: 0,
                margin: "-1px",
                overflow: "hidden",
                clip: "rect(0 0 0 0)",
                whiteSpace: "nowrap",
                border: 0,
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <TextField
                id="firstName"
                label="First Name"
                variant="careers"
                required
                value={values.firstName}
                onChange={setValue("firstName")}
                error={errors.firstName}
                autoComplete="given-name"
                maxLength={120}
              />
              <TextField
                id="lastName"
                label="Last Name"
                variant="careers"
                required
                value={values.lastName}
                onChange={setValue("lastName")}
                error={errors.lastName}
                autoComplete="family-name"
                maxLength={120}
              />
            </div>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <TextField
                id="email"
                label="Email"
                type="email"
                variant="careers"
                required
                value={values.email}
                onChange={setValue("email")}
                error={errors.email}
                autoComplete="email"
                maxLength={254}
              />
              <PhoneField
                id="apply-phone"
                label="Phone Number"
                variant="careers"
                value={phone}
                onChange={(next) => {
                  if (next.country.code !== phone.country.code) {
                    touchedCountryRef.current = true;
                  }
                  setPhone(next);
                  if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                onBlur={() =>
                  setErrors((prev) => ({
                    ...prev,
                    phone: phone.national
                      ? (validatePhone(phone, { required: false }) ?? undefined)
                      : undefined,
                  }))
                }
                error={errors.phone}
              />
            </div>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <TextField
                id="location"
                label="Location"
                variant="careers"
                value={values.location}
                onChange={setValue("location")}
                error={errors.location}
                placeholder="City, Country"
                autoComplete="address-level2"
                maxLength={160}
              />
              <SelectField
                label="How did you hear about us?"
                name="howDidYouHear"
                options={HEAR_OPTIONS}
              />
            </div>

            <div className="mt-3">
              <TextField
                id="linkedinUrl"
                label="LinkedIn URL"
                variant="careers"
                value={values.linkedinUrl}
                onChange={setValue("linkedinUrl")}
                error={errors.linkedinUrl}
                inputMode="url"
                autoComplete="url"
                placeholder="linkedin.com/in/yourname"
                maxLength={500}
              />
            </div>

            <div className="mt-3">
              <FileDrop
                id="resume"
                label="Resume / CV"
                required
                promptNoun="Resume"
                file={resumeFile}
                onChange={setResumeFile}
              />
            </div>

            <div className="mt-3">
              <label
                htmlFor="coverLetter"
                className="font-sans block"
                style={{
                  fontSize: "var(--fs-caption)",
                  fontWeight: 500,
                  color: "rgba(17,17,17,0.7)",
                  marginBottom: "6px",
                  letterSpacing: "-0.005em",
                }}
              >
                Cover letter (optional): paste below or upload a file
              </label>
              <textarea
                ref={(el) => {
                  if (el) resizeCover(el);
                }}
                id="coverLetter"
                name="coverLetter"
                rows={1}
                maxLength={5000}
                onInput={(e) => resizeCover(e.currentTarget)}
                placeholder="A short note on why you're a great fit…"
                className="cs-field font-sans w-full outline-none"
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  border: "1px solid rgba(17,17,17,0.12)",
                  background: "white",
                  fontSize: "var(--fs-body)",
                  color: "#111",
                  resize: "none",
                  lineHeight: 1.5,
                  overflowY: "hidden",
                  display: "block",
                }}
              />
              <div className="mt-2">
                <FileDrop
                  id="coverLetterFile"
                  promptNoun="Cover letter"
                  file={coverFile}
                  onChange={setCoverFile}
                />
              </div>
            </div>

            <div className="mt-3">
              <RecruitmentConsent />
            </div>

            <div className="mt-5 flex justify-center sm:justify-start">
              <TurnstileWidget allowUnverified />
            </div>

            <button
              type="submit"
              disabled={busy}
              aria-busy={busy}
              className="font-sans relative inline-flex items-center justify-center w-full mt-3 cursor-pointer transform-gpu hover:-translate-y-px hover:brightness-110 active:translate-y-0 active:scale-[0.99] active:duration-[80ms] active:brightness-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#33BAEC] focus-visible:outline-offset-[3px] disabled:cursor-not-allowed disabled:opacity-70"
              style={{
                height: "44px",
                borderRadius: "10px",
                background: ACCENT,
                color: "white",
                fontSize: "var(--fs-body-sm)",
                fontWeight: 500,
                letterSpacing: "-0.01em",
                transition:
                  "transform 200ms ease, filter 200ms ease, box-shadow 200ms ease",
                WebkitTapHighlightColor: "transparent",
                boxShadow:
                  "0 0 0 1px #4a3bf1, 0 1px 2px rgba(9,6,63,0.4), inset 0 1px 0 rgba(255,255,255,0.16)",
              }}
            >
              {busy ? "Submitting…" : "Submit application"}
            </button>
          </form>
      </div>
    </section>
  );
}

interface FileDropProps {
  id: string;
  file: File | null;
  onChange: (file: File | null) => void;
  label?: string;
  required?: boolean;
  promptNoun?: string;
}

/**
 * Drag-and-drop / browse file field with an attached-file chip (filename, size,
 * in-browser preview, remove). Validates PDF/DOC/DOCX + 10 MB on both browse and
 * drop, and renders its validation error inline at the field so the user sees it
 * where they acted — not at the bottom of the form.
 */
function FileDrop({
  id,
  file,
  onChange,
  label,
  required,
  promptNoun,
}: FileDropProps): React.ReactElement {
  const [dragOver, setDragOver] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const refuse = (message: string): void => {
    setFieldError(message);
    // Without this, picking the same file again fires no change event.
    if (inputRef.current) inputRef.current.value = "";
  };

  const accept = async (next: File | undefined): Promise<void> => {
    if (!next) return;
    if (next.size > MAX_RESUME_BYTES) {
      refuse("File must be 10 MB or smaller.");
      return;
    }
    let bytes: ArrayBuffer;
    try {
      bytes = await next.arrayBuffer();
    } catch {
      refuse(
        "We couldn't open that file. If it is in Google Drive or another cloud app, download it to your device first, then attach it.",
      );
      return;
    }
    const type = resumeTypeFromBytes(new Uint8Array(bytes));
    if (!type) {
      refuse("We couldn't read that file as a PDF, DOC or DOCX. Save it as a new PDF and attach that.");
      return;
    }
    setFieldError(null);
    // A copy, not the original: Android drops its access to a picked file, and
    // the upload then fails before it starts.
    onChange(new File([bytes], next.name, { type }));
  };

  const clear = (): void => {
    onChange(null);
    setFieldError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div>
      {label ? (
        <span
          className="font-sans block"
          style={{
            fontSize: "var(--fs-caption)",
            fontWeight: 500,
            color: "rgba(17,17,17,0.7)",
            marginBottom: "6px",
            letterSpacing: "-0.005em",
          }}
        >
          {label}
          {required ? (
            <span aria-hidden style={{ color: ACCENT }}>
              {" "}
              *
            </span>
          ) : null}
        </span>
      ) : null}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void accept(e.dataTransfer.files?.[0]);
        }}
      >
        {file ? (
          <div
            className="font-sans flex items-center gap-3"
            style={{
              border: `1px solid ${ACCENT}`,
              background: "rgba(74,59,241,0.05)",
              borderRadius: "12px",
              padding: "10px 12px",
            }}
          >
            <FileIcon />
            <div className="min-w-0 flex-1">
              <div
                className="truncate"
                style={{
                  fontSize: "var(--fs-body-sm)",
                  fontWeight: 500,
                  color: "#111",
                }}
              >
                {file.name}
              </div>
              <div
                style={{
                  fontSize: "var(--fs-caption)",
                  color: "rgba(17,17,17,0.55)",
                }}
              >
                {formatBytes(file.size)}
              </div>
            </div>
            {url ? (
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="shrink-0"
                style={{
                  fontSize: "var(--fs-caption)",
                  fontWeight: 500,
                  color: ACCENT,
                }}
              >
                Preview
              </a>
            ) : null}
            <button
              type="button"
              onClick={clear}
              aria-label="Remove file"
              className="shrink-0"
              style={{
                fontSize: "var(--fs-caption)",
                fontWeight: 500,
                color: "rgba(17,17,17,0.55)",
              }}
            >
              Remove
            </button>
          </div>
        ) : (
          <label
            htmlFor={id}
            className="font-sans flex flex-col items-center justify-center cursor-pointer"
            style={{
              border: `1px dashed ${dragOver ? ACCENT : "rgba(74,59,241,0.45)"}`,
              background: dragOver
                ? "rgba(74,59,241,0.08)"
                : "rgba(74,59,241,0.04)",
              borderRadius: "12px",
              padding: "10px 16px",
              textAlign: "center",
            }}
          >
            <UploadIcon />
            <span
              style={{
                fontSize: "var(--fs-body-sm)",
                fontWeight: 500,
                color: ACCENT,
                marginTop: "5px",
              }}
            >
              {promptNoun
                ? `Drop or browse ${promptNoun} (PDF, DOC, DOCX)`
                : "Drop or browse (PDF, DOC, DOCX)"}
            </span>
            <span
              style={{
                fontSize: "var(--fs-caption)",
                color: "rgba(17,17,17,0.55)",
                marginTop: "2px",
              }}
            >
              Max file size: 10 MB
            </span>
          </label>
        )}
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={RESUME_ACCEPT}
          onChange={(e) => void accept(e.target.files?.[0])}
          aria-label={
            label
              ? `${label} (PDF, DOC, or DOCX, 10 MB max)`
              : "Upload a file (PDF, DOC, or DOCX, 10 MB max)"
          }
          className="sr-only"
        />
      </div>
      {fieldError ? (
        <p
          role="alert"
          className="font-sans"
          style={{
            fontSize: "var(--fs-caption)",
            color: "#B42318",
            marginTop: "6px",
            lineHeight: 1.4,
          }}
        >
          {fieldError}
        </p>
      ) : null}
    </div>
  );
}

interface SelectFieldProps {
  label: string;
  name: string;
  options: readonly string[];
}

/**
 * Custom dropdown (not the native <select>): a styled trigger with a chevron
 * and a popover list. A hidden input carries the value so the surrounding
 * FormData picks it up unchanged. Closes on outside-click or Escape.
 */
function SelectField({
  label,
  name,
  options,
}: SelectFieldProps): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  // Drives both the pointer hover and the keyboard highlight, so the two can
  // never disagree about which row is active.
  const [activeIndex, setActiveIndex] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent): void => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const selected = options.indexOf(value);
    setActiveIndex(selected >= 0 ? selected : 0);
  }, [open, options, value]);

  const choose = (option: string): void => {
    setValue(option);
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus({ preventScroll: true });
      return;
    }
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((prev) => (prev + delta + options.length) % options.length);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const picked = options[activeIndex];
      if (picked) choose(picked);
    }
  };

  return (
    <div ref={ref} className="relative">
      <span
        className="font-sans block"
        style={{
          fontSize: "var(--fs-caption)",
          fontWeight: 500,
          color: "rgba(17,17,17,0.7)",
          marginBottom: "6px",
          letterSpacing: "-0.005em",
        }}
      >
        {label}
      </span>
      <input type="hidden" name={name} value={value} />
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className="cs-field font-sans w-full flex items-center justify-between cursor-pointer outline-none"
        style={{
          height: "44px",
          padding: "0 14px",
          borderRadius: "10px",
          border: open ? `1px solid ${ACCENT}` : "1px solid rgba(17,17,17,0.12)",
          background: "white",
          fontSize: "var(--fs-body)",
          color: value ? "#111" : "rgba(17,17,17,0.4)",
          textAlign: "left",
        }}
      >
        <span>{value || "Select…"}</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden
          style={{
            flexShrink: 0,
            marginLeft: "8px",
            transition: "transform 160ms ease",
            transform: open ? "rotate(180deg)" : "none",
          }}
        >
          <path
            d="M6 9l6 6 6-6"
            stroke="rgba(17,17,17,0.5)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        <div
          id={listId}
          // biome-ignore lint/a11y/useSemanticElements: a native <select> cannot carry the custom trigger and row styling this control needs
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          // Lenis animates window.scrollY on wheel, which leaves nested scroll
          // containers inert unless they opt out.
          data-lenis-prevent
          className="absolute left-0 right-0 z-20 overflow-y-auto"
          style={{
            top: "calc(100% + 6px)",
            maxHeight: "340px",
            overscrollBehavior: "contain",
            border: "1px solid rgba(17,17,17,0.12)",
            borderRadius: "10px",
            background: "white",
            boxShadow:
              "0px 6px 16px rgba(9,6,63,0.12), 0px 2px 4px rgba(9,6,63,0.06)",
            listStyle: "none",
            margin: 0,
            padding: "4px",
          }}
        >
          {options.map((option, index) => {
            const isSelected = value === option;
            const isActive = index === activeIndex;
            return (
              <button
                key={option}
                type="button"
                // biome-ignore lint/a11y/useSemanticElements: this option lives inside a custom listbox (see note above); a native <option> is not valid outside <select>
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(option)}
                className="font-sans flex w-full cursor-pointer items-center justify-between gap-2 rounded-[6px] text-left"
                style={{
                  padding: "9px 12px",
                  fontSize: "var(--fs-body)",
                  color: "#111",
                  fontWeight: isSelected ? 600 : 400,
                  // Hover and keyboard highlight are one state, set inline
                  // because an inline background would otherwise beat a
                  // `hover:` class and the row would never light up.
                  //
                  // Hover is a neutral grey and selection is the brand violet,
                  // so the two differ in hue rather than only in strength; two
                  // tints of the same violet read as the same row twice.
                  background: isSelected
                    ? isActive
                      ? "rgba(74,59,241,0.16)"
                      : "rgba(74,59,241,0.10)"
                    : isActive
                      ? "rgba(17,17,17,0.05)"
                      : "transparent",
                }}
              >
                <span>{option}</span>
                {isSelected ? (
                  // Colour alone must not carry the selected state (WCAG 1.4.1).
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      d="M20 6L9 17l-5-5"
                      stroke="#4A3BF1"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RecruitmentConsent(): React.ReactElement {
  return (
    <label className="flex items-start cursor-pointer" style={{ gap: "8px" }}>
      <span
        className="relative inline-flex shrink-0"
        style={{ width: "18px", height: "18px", marginTop: "2px" }}
      >
        <input
          type="checkbox"
          name="consent_recruitment"
          required
          aria-required
          className="peer w-full h-full appearance-none cursor-pointer rounded-[4px] bg-white border-[1.5px] border-[rgba(17,17,17,0.2)] checked:bg-[#4a3bf1] checked:border-[#4a3bf1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a3bf1]"
        />
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="pointer-events-none absolute inset-0 m-auto hidden peer-checked:block"
          width="12"
          height="12"
        >
          <path
            d="M3 8.5l3 3 7-7"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        className="font-sans"
        style={{
          fontSize: "var(--fs-caption)",
          lineHeight: 1.4,
          letterSpacing: "-0.01em",
          color: "rgba(17,17,17,0.85)",
        }}
      >
        {CONSENT_TEXT} See our{" "}
        <a
          href="https://www.cleanstart.com/privacy-policy"
          target="_blank"
          rel="noreferrer"
          className="underline"
          style={{ color: ACCENT }}
        >
          Privacy Policy
        </a>
        .<span aria-hidden style={{ color: ACCENT }}> *</span>
      </span>
    </label>
  );
}

function UploadIcon(): React.ReactElement {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
        stroke={ACCENT}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FileIcon(): React.ReactElement {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="shrink-0"
    >
      <path
        d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z"
        stroke={ACCENT}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M14 3v5h5"
        stroke={ACCENT}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default JobApplyForm;
