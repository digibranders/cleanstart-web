import { describe, expect, it } from 'vitest';

import { AUTH_MESSAGES, loginErrorMessage } from './auth-errors';

describe('loginErrorMessage', () => {
  it.each([
    [401, { errors: [{ message: 'The email or password provided is incorrect.' }] }, AUTH_MESSAGES.credentials],
    [400, { errors: [{ message: 'Bad request' }] }, AUTH_MESSAGES.credentials],
    [401, { errors: [{ message: 'This user is locked due to having too many failed login attempts.' }] }, AUTH_MESSAGES.locked],
    [423, null, AUTH_MESSAGES.locked],
    [403, null, AUTH_MESSAGES.origin],
    [400, { errors: [{ message: 'The following field is invalid: email' }] }, AUTH_MESSAGES.disabled],
    [500, '<html>', AUTH_MESSAGES.unknown],
    [502, undefined, AUTH_MESSAGES.unknown],
  ])('status %i becomes a sentence the person can act on', (status, body, expected) => {
    expect(loginErrorMessage(status, body)).toBe(expected);
  });
});
