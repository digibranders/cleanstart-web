// @vitest-environment happy-dom

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CleanSightDemo } from "./CleanSightDemo";

afterEach(cleanup);

describe("CleanSight interactive demo", () => {
  it("renders the app shell and lets visitors explore the dashboard and Images view", () => {
    render(<CleanSightDemo />);
    const nav = screen.getByRole("navigation", { name: "CleanSight navigation" });
    expect(within(nav).getByRole("button", { name: "Dashboard" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("admin@cleansight.io")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Image layer vulnerabilities" })).toBeTruthy();
    expect(screen.getAllByText("11,670").length).toBeGreaterThan(0);
    expect(screen.getByText("CVE-2021-44228")).toBeTruthy();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search by image name" }), {
      target: { value: "job-runner" },
    });
    expect(screen.queryByRole("button", { name: /inspect edge-gateway/i })).toBeNull();
    expect(screen.getByRole("button", { name: /inspect job-runner/i })).toBeTruthy();

    fireEvent.click(within(nav).getByRole("button", { name: "Images" }));
    expect(screen.getByRole("heading", { name: "Container Images" })).toBeTruthy();
    expect(screen.getByText("152 scanned")).toBeTruthy();
    expect(screen.getByRole("button", { name: /inspect edge-gateway/i })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Select all visible images" })).toBeTruthy();
    fireEvent.click(screen.getByRole("combobox", { name: "Filter by severity" }));
    const highOption = screen.getByRole("option", { name: "High" });
    fireEvent.mouseMove(highOption);
    fireEvent.click(highOption);
    expect(screen.queryByRole("button", { name: /inspect edge-gateway/i })).toBeNull();
    expect(screen.getByRole("button", { name: /inspect job-runner/i })).toBeTruthy();
  });

  it("drills from dashboard findings into an image and compares its recommended fix", () => {
    render(<CleanSightDemo />);

    const dashboard = screen.getByRole("heading", { name: "Dashboard" });
    expect(document.activeElement).not.toBe(dashboard);
    fireEvent.click(screen.getByRole("button", { name: /inspect edge-gateway/i }));
    const details = screen.getByRole("heading", { name: "edge-gateway:1.8.2" });
    expect(document.activeElement).toBe(details);
    expect(screen.getByText("edge-prod / gateway")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Compare recommended fix" }));
    const comparison = screen.getByRole("heading", { name: "Recommended fix" });
    expect(document.activeElement).toBe(comparison);
    expect(screen.getByText("cleanstart/edge-gateway:1.8.2")).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Current image" })).getByText("48")).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Recommended image" })).getByText("3")).toBeTruthy();
    expect(screen.getByText("45 fewer findings")).toBeTruthy();
  });

  it("preserves selection when going back and uses the next image's own fix", () => {
    render(<CleanSightDemo />);
    fireEvent.click(screen.getByRole("button", { name: /inspect edge-gateway/i }));
    fireEvent.click(screen.getByRole("button", { name: "Compare recommended fix" }));
    fireEvent.click(screen.getByRole("button", { name: "Back to affected image" }));
    expect(screen.getByRole("heading", { name: "edge-gateway:1.8.2" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Back to dashboard" }));
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /inspect job-runner/i }));
    fireEvent.click(screen.getByRole("button", { name: "Compare recommended fix" }));
    expect(screen.getByText("cleanstart/job-runner:3.4.0")).toBeTruthy();
    expect(screen.getByText("30 fewer findings")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reset demo" }));
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy();
  });

  it("switches across Intelligence tabs (Overview Sankey, CVEs, Stack) and Compliance Controls", () => {
    render(<CleanSightDemo />);
    const nav = screen.getByRole("navigation", { name: "CleanSight navigation" });

    fireEvent.click(within(nav).getByRole("button", { name: "Intelligence" }));
    expect(screen.getByText("10,133")).toBeTruthy();
    expect(screen.getByRole("heading", { name: /CVE prioritization/i })).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "CVEs" }));
    expect(screen.getByText("CVE-2021-44228")).toBeTruthy();
    expect(screen.getByText("CVE-2023-44487")).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Stack" }));
    expect(screen.getByText("700 packages")).toBeTruthy();
    expect(screen.getByText("axios")).toBeTruthy();

    fireEvent.click(within(nav).getByRole("button", { name: "Compliance" }));
    expect(screen.getByRole("heading", { name: "Framework posture" })).toBeTruthy();
    expect(screen.getAllByText("NIST SSDF (SP 800-218)").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("tab", { name: /Controls/i }));
    expect(screen.getByText("PS.2.1")).toBeTruthy();
  });

  it("explains the flow chart bar that has focus", () => {
    render(<CleanSightDemo />);
    fireEvent.click(screen.getByRole("button", { name: "Intelligence" }));
    fireEvent.focus(screen.getByRole("img", { name: /^Has Fix: 7,482 CVEs/ }));
    expect(screen.getByText(/73\.8% of total/)).toBeTruthy();
  });
});
