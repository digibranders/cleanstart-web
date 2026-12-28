export type Neighbours = { previous: number | null; next: number | null };

/** Where the list leaves the order of its rows, so an open application can step through them. */
export const listOrderKey = (collectionSlug: string): string => `cs-list-order:${collectionSlug}`;

export const neighboursOf = (stored: string | null, id: number): Neighbours => {
  let ids: unknown = null;
  try {
    ids = stored === null ? null : JSON.parse(stored);
  } catch {
    // Not something the list wrote: treated as no list.
  }
  const at = Array.isArray(ids) ? ids.indexOf(id) : -1;
  if (!Array.isArray(ids) || at === -1) return { previous: null, next: null };
  return { previous: ids[at - 1] ?? null, next: ids[at + 1] ?? null };
};

/** Where the list leaves its address, so "All applications" goes back to the same filters and page. */
export const listAddressKey = (collectionSlug: string): string => `cs-list-address:${collectionSlug}`;
