import type { Where } from 'payload';

import { SEARCH_FIELDS, matchEveryWord } from './screening/where';

/** The text typed in the list's search box, when `where` is the clause Payload builds from it. */
const typedText = (where: Where): string | null => {
  if (!Array.isArray(where.or) || where.or.length !== SEARCH_FIELDS.length) return null;
  const texts = SEARCH_FIELDS.map((field, i) => (where.or?.[i]?.[field] as { like?: unknown } | undefined)?.like);
  const [text] = texts;
  return typeof text === 'string' && texts.every((one) => one === text) ? text : null;
};

/**
 * Payload looks for the whole search text inside one field at a time, so a full
 * name never matches a first name and a last name stored apart. This turns the
 * list's search clause into one condition per word and leaves the rest as it is.
 */
export const splitListSearch = (where: Where): Where => {
  const text = typedText(where);
  if (text !== null) return { and: matchEveryWord(text) };
  return Array.isArray(where.and) ? { ...where, and: where.and.map(splitListSearch) } : where;
};
