import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkUserDeletionStatus, deleteUserFromHeapAnalytics } from './heap';

/* eslint-disable @typescript-eslint/no-explicit-any */

const HEAP_COOKIES =
  '_hp2_id.1234567.abc123=abc123; _hp2_ses_props.1234567.ses=session1; userty.core.a=1; userty.core.b=2; unrelated=3';

let cookieWrites: string[] = [];

beforeEach(() => {
  cookieWrites = [];
  (globalThis as any).document = {
    get cookie() {
      return HEAP_COOKIES;
    },
    set cookie(value: string) {
      cookieWrites.push(value);
    }
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete (globalThis as any).document;
});

describe('deleteUserFromHeapAnalytics', () => {
  it('deletes the heap user extracted from the _hp2_id cookie and expires all heap cookies', async () => {
    const fetchMock = vi.fn(async () => ({ json: async () => ({ requestId: 'req-1' }) }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await deleteUserFromHeapAnalytics();

    expect(result).toEqual({ requestId: 'req-1' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/api/heap/user/abc123', { method: 'DELETE' });

    const expiredNames = cookieWrites.map((write) => write.split('=')[0]);
    expect(expiredNames).toContain('_hp2_id.1234567.abc123');
    expect(expiredNames).toContain('_hp2_ses_props.1234567.ses');
    expect(expiredNames).toContain('userty.core.a');
    expect(expiredNames).toContain('userty.core.b');
    expect(expiredNames).not.toContain('unrelated');
  });

  it('skips the delete request when no heap user id cookie exists but still expires heap cookies', async () => {
    const fetchMock = vi.fn(async () => ({ json: async () => ({}) }));
    vi.stubGlobal('fetch', fetchMock);
    (globalThis as any).document = {
      get cookie() {
        return 'userty.core.a=1; unrelated=3';
      },
      set cookie(value: string) {
        cookieWrites.push(value);
      }
    };

    const result = await deleteUserFromHeapAnalytics();

    expect(result).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(cookieWrites.some((write) => write.startsWith('userty.core.a='))).toBe(true);
  });
});

describe('checkUserDeletionStatus', () => {
  it('fetches the deletion status endpoint', async () => {
    const fetchMock = vi.fn(async () => ({ json: async () => ({ status: 'complete' }) }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await checkUserDeletionStatus('req-42');

    expect(result).toEqual({ status: 'complete' });
    expect(fetchMock).toHaveBeenCalledWith('/api/heap/user-deletion-status/req-42');
  });
});
