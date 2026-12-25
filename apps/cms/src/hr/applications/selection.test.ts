import { describe, expect, it } from 'vitest';

import { EMPTY_SELECTION, headerState, selectedOnPage, selectionReducer } from './selection';

const page = [1, 2, 3];

describe('selectionReducer', () => {
  it('toggles one row', () => {
    const one = selectionReducer(EMPTY_SELECTION, { type: 'toggle', id: 2 });
    expect([...one.ids]).toEqual([2]);
    expect([...selectionReducer(one, { type: 'toggle', id: 2 }).ids]).toEqual([]);
  });

  it('selects and clears the whole page from the header box, keeping rows chosen on other pages', () => {
    const other = selectionReducer(EMPTY_SELECTION, { type: 'toggle', id: 99 });
    const all = selectionReducer(other, { type: 'page', ids: page, checked: true });
    expect([...all.ids].sort((a, b) => a - b)).toEqual([1, 2, 3, 99]);
    expect([...selectionReducer(all, { type: 'page', ids: page, checked: false }).ids]).toEqual([99]);
  });

  it('can widen to everything in the view, and any change to single rows narrows it again', () => {
    const everything = selectionReducer(EMPTY_SELECTION, { type: 'all-in-view', ids: page });
    expect(everything.allInView).toBe(true);
    expect(selectionReducer(everything, { type: 'toggle', id: 1 }).allInView).toBe(false);
    expect(selectionReducer(everything, { type: 'page', ids: page, checked: false }).allInView).toBe(false);
  });

  it('clears', () => {
    const some = selectionReducer(EMPTY_SELECTION, { type: 'all-in-view', ids: page });
    expect(selectionReducer(some, { type: 'clear' })).toEqual(EMPTY_SELECTION);
  });

  it('drops ids that left the list, so a count never includes a row that is no longer there', () => {
    const some = selectionReducer(EMPTY_SELECTION, { type: 'page', ids: page, checked: true });
    expect([...selectionReducer(some, { type: 'drop', ids: [1, 3] }).ids]).toEqual([2]);
  });
});

describe('headerState', () => {
  it('is none, some or all for the rows on this page', () => {
    expect(headerState(page, new Set())).toBe('none');
    expect(headerState(page, new Set([2]))).toBe('some');
    expect(headerState(page, new Set([1, 2, 3, 99]))).toBe('all');
    expect(headerState([], new Set([1]))).toBe('none');
  });
});

describe('selectedOnPage', () => {
  it('counts how many selected rows are not on this page, for "4 selected, 1 not shown"', () => {
    expect(selectedOnPage(page, new Set([1, 2, 99]))).toEqual({ shown: 2, hidden: 1 });
  });
});
