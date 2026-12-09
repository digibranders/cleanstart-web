import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
} from 'payload';

import {
  affectsSitemap,
  collectionUrlFromDoc,
  listingPathForCollection,
  sitemapTag,
} from '../lib/route-prefixes';
import { resolveCareersSiteUrl } from '../lib/site-url';
import { revalidateWebAfterCommit, type RevalidateRequest } from '../lib/web-revalidate';

/** Tag the www nav reads for the open-roles count; stays on www after jobs move to careers. */
const CAREERS_OPEN_COUNT_TAG = 'careers-open-count';

type PurgeTransaction = Parameters<typeof revalidateWebAfterCommit>[2];

/**
 * One purge for a doc's paths and tags. Jobs move to the careers app once
 * CAREERS_SITE_URL is set: the pages and sitemap tag go there, and www only
 * gets the open-roles count tag. Every other case sends one request to www.
 */
const purge = async (
  payload: Parameters<typeof revalidateWebAfterCommit>[0],
  collection: string,
  request: Required<Pick<RevalidateRequest, 'paths' | 'tags'>>,
  transactionID: PurgeTransaction,
): Promise<void> => {
  if (collection === 'jobs' && resolveCareersSiteUrl()) {
    await revalidateWebAfterCommit(payload, { ...request, target: 'careers' }, transactionID);
    await revalidateWebAfterCommit(payload, { tags: [CAREERS_OPEN_COUNT_TAG] }, transactionID);
    return;
  }
  await revalidateWebAfterCommit(payload, request, transactionID);
};

type StatusDoc = { _status?: string; slug?: string | null; path?: string | null };

/**
 * afterChange hook factory — purges the apps/web ISR cache for the doc's
 * detail page + its listing whenever a *published* page is affected, so an
 * editor's publish/edit/unpublish goes live in seconds instead of waiting out
 * the 60 s ISR window.
 *
 * Fires when the doc is currently published OR was previously published, which
 * covers three cases that all change a rendered URL:
 *   - publish      (draft → published): the new page must appear.
 *   - edit-live     (published → published): the page content changed.
 *   - unpublish     (published → draft): the page must 404 / redirect.
 * A draft → draft edit touches no live URL and is skipped.
 *
 * Collections listed in the web sitemap also purge that collection's sitemap
 * cache tag, so a newly published doc appears in /sitemap.xml immediately
 * rather than waiting for the next deploy.
 *
 * On a slug change the previous URL is revalidated too (it becomes a redirect /
 * 404). Fail-soft: `revalidateWeb` never throws and no-ops when the
 * WEB_REVALIDATE_* env vars are unset, so this is inert in dev / staging.
 */
export const revalidateWebPublishAfterChangeHook =
  (collection: string): CollectionAfterChangeHook =>
  async ({ doc, previousDoc, req }) => {
    try {
      const current = (doc as StatusDoc)._status;
      const previous = (previousDoc as StatusDoc | undefined)?._status;
      if (current !== 'published' && previous !== 'published') return doc;

      const paths = new Set<string>();

      const listing = listingPathForCollection(collection);
      if (listing) paths.add(listing);

      const currentUrl = collectionUrlFromDoc(collection, doc as StatusDoc);
      if (currentUrl) paths.add(currentUrl);

      // Slug change → the old URL also needs revalidating (now a redirect/404).
      const previousUrl = previousDoc
        ? collectionUrlFromDoc(collection, previousDoc as StatusDoc)
        : null;
      if (previousUrl) paths.add(previousUrl);

      const tags = affectsSitemap(collection) ? [sitemapTag(collection)] : [];
      if (paths.size === 0 && tags.length === 0) return doc;

      await purge(req.payload, collection, { paths: Array.from(paths), tags }, req.transactionID);
    } catch (err) {
      req.payload.logger?.warn?.(
        {
          collection,
          error: err instanceof Error ? err.message : String(err),
        },
        'revalidate-web.afterChange threw',
      );
    }
    return doc;
  };

/**
 * afterDelete sibling — purges the deleted doc's detail page + its listing.
 * Same fail-soft contract as the afterChange hook above.
 */
export const revalidateWebAfterDeleteHook =
  (collection: string): CollectionAfterDeleteHook =>
  async ({ doc, req }) => {
    try {
      const paths = new Set<string>();

      const listing = listingPathForCollection(collection);
      if (listing) paths.add(listing);

      const url = collectionUrlFromDoc(collection, doc as StatusDoc);
      if (url) paths.add(url);

      const tags = affectsSitemap(collection) ? [sitemapTag(collection)] : [];
      if (paths.size === 0 && tags.length === 0) return doc;

      await purge(req.payload, collection, { paths: Array.from(paths), tags }, req.transactionID);
    } catch (err) {
      req.payload.logger?.warn?.(
        {
          collection,
          error: err instanceof Error ? err.message : String(err),
        },
        'revalidate-web.afterDelete threw',
      );
    }
    return doc;
  };
