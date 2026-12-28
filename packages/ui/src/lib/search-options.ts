type Searchable = {
  readonly label: string;
  /** Other names people type for this option, such as "UK" for United Kingdom. */
  readonly keywords?: ReadonlyArray<string>;
};

const fold = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const NO_MATCH = 3;

const rank = (option: Searchable, query: string): number => {
  const label = fold(option.label);
  const keywords = (option.keywords ?? []).map(fold);
  if (label === query || keywords.includes(query)) return 0;
  if (label.startsWith(query)) return 1;
  if (label.includes(query) || keywords.some((word) => word.startsWith(query))) return 2;
  return NO_MATCH;
};

/** Filter options by what was typed, ignoring case and accents, with the closest matches first. */
export const searchOptions = <T extends Searchable>(options: ReadonlyArray<T>, query: string): ReadonlyArray<T> => {
  const wanted = fold(query.trim());
  if (wanted === '') return options;
  return options
    .map((option) => ({ option, score: rank(option, wanted) }))
    .filter(({ score }) => score < NO_MATCH)
    .sort((a, b) => a.score - b.score)
    .map(({ option }) => option);
};
