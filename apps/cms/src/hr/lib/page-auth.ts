/**
 * Request headers for reading the session while rendering a portal page.
 *
 * Payload ignores the session cookie when a request comes from another site and
 * carries no Origin, which is right for its API but also covers a person who
 * follows a portal link from their mail or chat: they would be asked to sign in
 * again. A top-level page visit only reads, and the other site cannot see the
 * answer, so it counts as a direct visit. API routes do not use this.
 */
export const pageAuthHeaders = (incoming: Headers): Headers => {
  const headers = new Headers(incoming);
  const followedLink =
    !headers.has('origin') &&
    headers.get('sec-fetch-site') === 'cross-site' &&
    headers.get('sec-fetch-mode') === 'navigate' &&
    headers.get('sec-fetch-dest') === 'document';
  if (followedLink) headers.set('sec-fetch-site', 'none');
  return headers;
};
