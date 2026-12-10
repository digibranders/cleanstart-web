'use client';

import { Dialog, DialogBody, DialogFooter, DialogHeader, type DropdownMenuItem } from '@cleanstart/ui';
import { useAuth, useListQuery } from '@payloadcms/ui';
import type { ReactElement } from 'react';
import { useEffect, useMemo, useState } from 'react';

import {
  getSavedViews,
  newSavedView,
  persistSavedViews,
  type SavedView,
} from '../../../lib/saved-views';

// Stable reference so the menu items memo holds when nothing is saved.
const NO_VIEWS: ReadonlyArray<SavedView> = [];

type SavedViewsMenu = {
  /** Section for the list's actions menu; empty when signed out. */
  readonly items: DropdownMenuItem[];
  readonly dialog: ReactElement | null;
};

/**
 * Saved views, as a section of the list's actions menu.
 *
 * Reads the current editor's `users.preferences.savedViews[<slug>]`
 * via useAuth() and returns the menu items (saved views plus
 * "Save current view…") and the save dialog for the caller to render.
 *
 * Selecting a view rewrites the URL via useListQuery's
 * refineListData so the table immediately reflects the saved
 * search / where / sort / limit. Saving captures the current query
 * and PATCHes /api/users/{id}.
 */
export const useSavedViews = (collectionSlug: string): SavedViewsMenu => {
  const { user } = useAuth();
  const { query, refineListData } = useListQuery();
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  // Local copy of the saved-views slot so we can render optimistically
  // after a save without waiting for the auth provider to refresh.
  const initial = user
    ? getSavedViews((user as unknown as { preferences?: unknown }).preferences, collectionSlug)
    : {};
  const [state, setState] = useState(initial);

  useEffect(() => {
    if (!user) return;
    setState(
      getSavedViews((user as unknown as { preferences?: unknown }).preferences, collectionSlug),
    );
  }, [user, collectionSlug]);

  const views = state.views ?? NO_VIEWS;

  const items: DropdownMenuItem[] = useMemo(() => {
    const arr: DropdownMenuItem[] = [{ kind: 'label', id: 'saved', label: 'Saved views' }];
    for (const v of views) {
      arr.push({
        kind: 'item',
        id: `view-${v.id}`,
        label: v.name,
        onSelect: () => {
          void refineListData({
            ...(v.where !== undefined ? { where: v.where } : {}),
            ...(v.sort !== undefined ? { sort: v.sort } : {}),
            ...(v.limit !== undefined ? { limit: v.limit } : {}),
            ...(v.search !== undefined ? { search: v.search } : {}),
            page: 1,
          });
        },
      });
    }
    arr.push({
      kind: 'item',
      id: 'save-view',
      label: 'Save current view…',
      onSelect: () => setSaveOpen(true),
    });
    return arr;
  }, [views, refineListData]);

  if (!user) return { items: [], dialog: null };

  const onSave = async (): Promise<void> => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const searchVal = typeof query.search === 'string' && query.search.trim().length > 0
        ? query.search.trim()
        : undefined;
      const next: SavedView = newSavedView({
        name: name.trim(),
        ...(query.where ? { where: query.where } : {}),
        ...(query.sort ? { sort: String(query.sort) } : {}),
        ...(query.limit != null
          ? { limit: typeof query.limit === 'number' ? query.limit : Number(query.limit) }
          : {}),
        ...(searchVal !== undefined ? { search: searchVal } : {}),
      });
      const updated = { ...state, views: [...views, next] };
      setState(updated);
      await persistSavedViews(
        (user as unknown as { id: number | string }).id,
        (user as unknown as { preferences?: unknown }).preferences,
        collectionSlug,
        updated,
      );
      setName('');
      setSaveOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const dialog = (
      <Dialog
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        ariaLabel="Save view"
        size="sm"
      >
        <DialogHeader title="Save current view" onClose={() => setSaveOpen(false)} />
        <DialogBody>
          <label className="cs-saved-views__field">
            <span>Name</span>
            <input
              type="text"
              className="cs-text-field__input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
            />
          </label>
        </DialogBody>
        <DialogFooter>
          <button
            type="button"
            className="cs-btn cs-btn--subtle"
            onClick={() => setSaveOpen(false)}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="cs-btn cs-btn--primary"
            onClick={() => void onSave()}
            disabled={busy || !name.trim()}
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </DialogFooter>
      </Dialog>
  );

  return { items, dialog };
};
