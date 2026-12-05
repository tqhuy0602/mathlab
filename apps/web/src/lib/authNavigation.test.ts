import { describe, expect, it } from 'vitest';
import { authDestination, authPath } from './authNavigation';

describe('authDestination', () => {
  it('keeps the requested route, filters and fragment through first login', () => {
    const next = '/problems/ucln?tab=submissions#result';
    const path = authPath('/first-login', next);
    expect(authDestination(new URL(path, 'https://mlab.invalid').searchParams.get('next'))).toBe(
      next,
    );
  });

  it.each([
    '/login',
    '/l%6fgin',
    '///',
    '/FIRST-LOGIN?next=/analytics',
    '/a/../login',
    '//elsewhere.example',
  '/.//elsewhere.example',
    '/\\elsewhere.example',
  ])('uses the problem list for an invalid return route %s', (next) =>
    expect(authDestination(next)).toBe('/problems'),
  );
});
