import { describe, expect, it } from 'vitest';
import { pause } from './pause';

describe('pause', () => {
  it('resolves after at least the requested delay', async () => {
    const start = performance.now();
    await pause(25);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(20);
  });
});
