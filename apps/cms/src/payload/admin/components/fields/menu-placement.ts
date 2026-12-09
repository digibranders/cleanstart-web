export interface MenuPlacement {
  /** Distance from the viewport top, set when the menu opens downward. */
  top?: number;
  /** Distance from the viewport bottom, set when the menu opens upward. */
  bottom?: number;
  maxHeight: number;
}

const GAP = 4;
const EDGE = 12;
const MIN_HEIGHT = 120;

/**
 * Where a fixed dropdown goes relative to its control. It opens below by
 * default, flips above when the space below is too small and the space above
 * is larger, and is capped to the space it was given so no option is ever
 * pushed off-screen where the page cannot scroll to it.
 */
export function placeMenu(
  control: { top: number; bottom: number },
  viewportHeight: number,
  preferredMaxHeight: number,
): MenuPlacement {
  const below = viewportHeight - control.bottom - GAP - EDGE;
  const above = control.top - GAP - EDGE;
  if (below >= Math.min(preferredMaxHeight, MIN_HEIGHT) || below >= above) {
    return { top: control.bottom + GAP, maxHeight: Math.max(0, Math.min(preferredMaxHeight, below)) };
  }
  return {
    bottom: viewportHeight - control.top + GAP,
    maxHeight: Math.max(0, Math.min(preferredMaxHeight, above)),
  };
}
