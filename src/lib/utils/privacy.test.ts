import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LOCAL_STORAGE_KEY_COOKIES_CONSENT,
  LOCAL_STORAGE_KEY_COOKIES_DENY,
  LOCAL_STORAGE_KEY_DELETION_REQUEST_ID
} from './storage/constants';

vi.mock('$app/environment', () => ({ browser: true }));

vi.mock('$lib/api/client/heap', () => ({
  deleteUserFromHeapAnalytics: vi.fn(async () => ({ requestId: 'req-9' })),
  checkUserDeletionStatus: vi.fn(async () => ({ status: 'complete' }))
}));

/* eslint-disable @typescript-eslint/no-explicit-any */

function makeLocalStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
    clear: () => store.clear(),
    get length() {
      return store.size;
    },
    key: (index: number) => [...store.keys()][index] ?? null
  };
}

const reloadSpy = vi.fn();

beforeEach(async () => {
  (globalThis as any).localStorage = makeLocalStorage();
  (globalThis as any).window = { location: { reload: reloadSpy } };
  reloadSpy.mockClear();
  const heapClient = await import('$lib/api/client/heap');
  vi.mocked(heapClient.deleteUserFromHeapAnalytics).mockClear();
  vi.mocked(heapClient.checkUserDeletionStatus).mockClear();
});

describe('consent flow', () => {
  it('consentToCookieUsage stores consent, clears deny/deletion state and reloads', async () => {
    const { consentToCookieUsage } = await import('./privacy');
    const storage = (globalThis as any).localStorage;
    storage.setItem(LOCAL_STORAGE_KEY_COOKIES_DENY, 'true');
    storage.setItem(LOCAL_STORAGE_KEY_DELETION_REQUEST_ID, 'old-req');

    consentToCookieUsage();

    expect(storage.getItem(LOCAL_STORAGE_KEY_COOKIES_CONSENT)).toStrictEqual(expect.any(String));
    expect(new Date(storage.getItem(LOCAL_STORAGE_KEY_COOKIES_CONSENT)!).toString()).not.toBe(
      'Invalid Date'
    );
    expect(storage.getItem(LOCAL_STORAGE_KEY_COOKIES_DENY)).toBeNull();
    expect(storage.getItem(LOCAL_STORAGE_KEY_DELETION_REQUEST_ID)).toBeNull();
    expect(reloadSpy).toHaveBeenCalledTimes(1);
  });

  it('userPreviouslyConsentedToCookieUsage returns a Date for a valid stored value', async () => {
    const { userPreviouslyConsentedToCookieUsage } = await import('./privacy');
    (globalThis as any).localStorage.setItem(
      LOCAL_STORAGE_KEY_COOKIES_CONSENT,
      '2024-01-02T03:04:05.000Z'
    );
    const result = userPreviouslyConsentedToCookieUsage();
    expect(result).toBeInstanceOf(Date);
    expect(result?.toISOString()).toBe('2024-01-02T03:04:05.000Z');
  });

  it('userPreviouslyConsentedToCookieUsage returns undefined when missing or invalid', async () => {
    const { userPreviouslyConsentedToCookieUsage } = await import('./privacy');
    expect(userPreviouslyConsentedToCookieUsage()).toBeUndefined();
    (globalThis as any).localStorage.setItem(LOCAL_STORAGE_KEY_COOKIES_CONSENT, 'not-a-date');
    expect(userPreviouslyConsentedToCookieUsage()).toBeUndefined();
  });
});

describe('deny flow', () => {
  it('denyCookieUsage clears consent, sets deny, requests heap deletion, stores requestId and reloads', async () => {
    const { denyCookieUsage } = await import('./privacy');
    const storage = (globalThis as any).localStorage;
    storage.setItem(LOCAL_STORAGE_KEY_COOKIES_CONSENT, '2024-01-02T03:04:05.000Z');

    await denyCookieUsage();

    expect(storage.getItem(LOCAL_STORAGE_KEY_COOKIES_CONSENT)).toBeNull();
    expect(storage.getItem(LOCAL_STORAGE_KEY_COOKIES_DENY)).toBe('true');
    expect(storage.getItem(LOCAL_STORAGE_KEY_DELETION_REQUEST_ID)).toBe('req-9');
    expect(reloadSpy).toHaveBeenCalledTimes(1);
  });

  it('userPreviouslyDeniedCookieUsage is true for "true"/"TRUE", false otherwise', async () => {
    const { userPreviouslyDeniedCookieUsage } = await import('./privacy');
    const storage = (globalThis as any).localStorage;
    expect(userPreviouslyDeniedCookieUsage()).toBe(false);
    storage.setItem(LOCAL_STORAGE_KEY_COOKIES_DENY, 'true');
    expect(userPreviouslyDeniedCookieUsage()).toBe(true);
    storage.setItem(LOCAL_STORAGE_KEY_COOKIES_DENY, 'TRUE');
    expect(userPreviouslyDeniedCookieUsage()).toBe(true);
    storage.setItem(LOCAL_STORAGE_KEY_COOKIES_DENY, 'false');
    expect(userPreviouslyDeniedCookieUsage()).toBe(false);
  });
});

describe('deletion status flow', () => {
  it('getTrackingDataDeletionRequestId returns the stored id', async () => {
    const { getTrackingDataDeletionRequestId } = await import('./privacy');
    (globalThis as any).localStorage.setItem(LOCAL_STORAGE_KEY_DELETION_REQUEST_ID, 'req-42');
    expect(getTrackingDataDeletionRequestId()).toBe('req-42');
  });

  it('checkTrackingDataDeletionStatus delegates to the heap client when an id is stored', async () => {
    const { checkTrackingDataDeletionStatus } = await import('./privacy');
    const heapClient = await import('$lib/api/client/heap');
    (globalThis as any).localStorage.setItem(LOCAL_STORAGE_KEY_DELETION_REQUEST_ID, 'req-42');
    const result = await checkTrackingDataDeletionStatus();
    expect(heapClient.checkUserDeletionStatus).toHaveBeenCalledWith('req-42');
    expect(result).toEqual({ status: 'complete' });
  });

  it('checkTrackingDataDeletionStatus is a no-op without a stored id', async () => {
    const { checkTrackingDataDeletionStatus } = await import('./privacy');
    const heapClient = await import('$lib/api/client/heap');
    expect(await checkTrackingDataDeletionStatus()).toBeUndefined();
    expect(heapClient.checkUserDeletionStatus).not.toHaveBeenCalled();
  });
});

describe('server-side guards', () => {
  it('all privacy helpers no-op when not running in the browser', async () => {
    vi.resetModules();
    vi.doMock('$app/environment', () => ({ browser: false }));
    const privacy = await import('./privacy');

    (globalThis as any).localStorage = makeLocalStorage();
    privacy.consentToCookieUsage();
    expect((globalThis as any).localStorage.getItem(LOCAL_STORAGE_KEY_COOKIES_CONSENT)).toBeNull();
    expect(userPreviouslyDenied()).toBe(true);

    function userPreviouslyDenied() {
      return privacy.userPreviouslyDeniedCookieUsage();
    }
  });
});
