const KEY = "cs:reloaded-stale-page";

/**
 * A tab left open across deploys asks for files that no longer exist. Loading
 * the page again fixes it. Returns true when a reload has started, so the caller
 * can skip its error report. At most one a minute: a file that is really missing
 * must reach the error screen, not loop.
 */
export const reloadStalePage = (error: Error): boolean => {
  if (error.name !== "ChunkLoadError") return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY)) < 60_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
};
