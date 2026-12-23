import { afterEach, describe, expect, it } from 'vitest';
import { getUserThemePreference } from './getUserThemePreference';

/* eslint-disable @typescript-eslint/no-explicit-any */

function stubEnvironment(prefersDark: boolean) {
  const bodyDataset: Record<string, string> = {};
  (globalThis as any).window = {
    matchMedia: (query: string) => {
      expect(query).toBe('(prefers-color-scheme: dark)');
      return { matches: prefersDark };
    }
  };
  (globalThis as any).document = { body: { dataset: bodyDataset } };
  return bodyDataset;
}

afterEach(() => {
  delete (globalThis as any).window;
  delete (globalThis as any).document;
});

describe('getUserThemePreference', () => {
  it('applies the dark bootstrap theme when the user prefers dark', () => {
    const dataset = stubEnvironment(true);
    const result = getUserThemePreference();
    expect(result).toEqual({ userPrefersDark: true });
    expect(dataset.bsTheme).toBe('dark');
  });

  it('applies the light bootstrap theme otherwise', () => {
    const dataset = stubEnvironment(false);
    const result = getUserThemePreference();
    expect(result).toEqual({ userPrefersDark: false });
    expect(dataset.bsTheme).toBe('light');
  });
});
