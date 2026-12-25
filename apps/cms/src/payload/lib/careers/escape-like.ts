/**
 * Payload passes a `contains` value straight into ILIKE, where % and _ are
 * wildcards. Escaping them makes the value match as plain text.
 */
export const escapeLike = (value: string): string => value.replace(/[\\%_]/g, '\\$&');
