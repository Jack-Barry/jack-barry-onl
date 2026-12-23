import { describe, expect, it, vi } from 'vitest';

vi.mock('$env/static/private', () => ({ IS_TEST: 'true' }));

import { load, prerender } from './+layout.server';

describe('root layout server', () => {
  it('is prerendered', () => {
    expect(prerender).toBe(true);
  });

  it('exposes isTestEnv derived from the IS_TEST env var', async () => {
    expect(await load()).toEqual({ isTestEnv: true });
  });
});
