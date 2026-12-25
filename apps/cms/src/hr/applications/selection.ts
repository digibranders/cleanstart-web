export type Selection = {
  ids: ReadonlySet<number>;
  /** True when the choice is "every application in this view", not only the ticked rows. */
  allInView: boolean;
};

export type SelectionAction =
  | { type: 'toggle'; id: number }
  | { type: 'page'; ids: readonly number[]; checked: boolean }
  | { type: 'all-in-view'; ids: readonly number[] }
  | { type: 'drop'; ids: readonly number[] }
  | { type: 'clear' };

export const EMPTY_SELECTION: Selection = { ids: new Set(), allInView: false };

export const selectionReducer = (state: Selection, action: SelectionAction): Selection => {
  switch (action.type) {
    case 'toggle': {
      const ids = new Set(state.ids);
      if (!ids.delete(action.id)) ids.add(action.id);
      return { ids, allInView: false };
    }
    case 'page': {
      const ids = new Set(state.ids);
      for (const id of action.ids) {
        if (action.checked) ids.add(id);
        else ids.delete(id);
      }
      return { ids, allInView: false };
    }
    case 'all-in-view':
      return { ids: new Set(action.ids), allInView: true };
    case 'drop': {
      const ids = new Set(state.ids);
      for (const id of action.ids) ids.delete(id);
      return ids.size === state.ids.size ? state : { ids, allInView: false };
    }
    case 'clear':
      return EMPTY_SELECTION;
  }
};

export const headerState = (pageIds: readonly number[], ids: ReadonlySet<number>): 'none' | 'some' | 'all' => {
  const shown = pageIds.filter((id) => ids.has(id)).length;
  if (shown === 0) return 'none';
  return shown === pageIds.length ? 'all' : 'some';
};

export const selectedOnPage = (pageIds: readonly number[], ids: ReadonlySet<number>): { shown: number; hidden: number } => {
  const shown = pageIds.filter((id) => ids.has(id)).length;
  return { shown, hidden: ids.size - shown };
};
