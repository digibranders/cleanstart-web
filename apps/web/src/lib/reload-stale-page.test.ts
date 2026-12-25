// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reloadStalePage } from "./reload-stale-page";

const chunkError = (): Error =>
  Object.assign(new Error("Failed to load chunk /_next/static/chunks/a.js"), { name: "ChunkLoadError" });

describe("reloadStalePage", () => {
  const reload = vi.fn();
  beforeEach(() => {
    sessionStorage.clear();
    reload.mockReset();
    vi.spyOn(window.location, "reload").mockImplementation(reload);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("reloads a page whose files were replaced by a newer deploy", () => {
    expect(reloadStalePage(chunkError())).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does not reload in a loop when the file is still missing", () => {
    reloadStalePage(chunkError());

    expect(reloadStalePage(chunkError())).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("reloads again for a later deploy in the same tab", () => {
    reloadStalePage(chunkError());
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 61_000);

    expect(reloadStalePage(chunkError())).toBe(true);
  });

  it("leaves every other error to the error screen", () => {
    expect(reloadStalePage(new Error("boom"))).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not reload when it cannot remember that it did", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("blocked");
      },
    });

    expect(reloadStalePage(chunkError())).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
