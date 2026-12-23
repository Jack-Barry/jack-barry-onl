import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

vi.mock('$env/static/private', () => ({ HEAP_APP_ID: 'a', HEAP_API_KEY: '***' }));

import { DELETE } from './user/[userId]/+server';
import { GET } from './user-deletion-status/[requestId]/+server';

/* eslint-disable @typescript-eslint/no-explicit-any */

const AUTH_URL = 'https://heapanalytics.com/api/public/v0/auth_token';
const DELETION_URL = 'https://heapanalytics.com/api/public/v0/user_deletion';
const STATUS_URL = 'https://heapanalytics.com/api/public/v0/deletion_status/req-42';

let authorizeFetch: Mock;
let heapFetch: Mock;

beforeEach(() => {
  authorizeFetch = vi.fn(async () => ({ json: async () => ({ access_token: 'tok' }) }));
  heapFetch = vi.fn(async () => ({ json: async () => ({}) }));
  vi.stubGlobal('fetch', heapFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('DELETE /api/heap/user/[userId]', () => {
  it('authorizes then requests deletion, returning the request id', async () => {
    heapFetch.mockResolvedValue({ json: async () => ({ deletion_request_id: 'd-1' }) });

    const response = await DELETE({
      fetch: authorizeFetch,
      params: { userId: 'u-1' }
    } as any);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ requestId: 'd-1' });
    expect(authorizeFetch).toHaveBeenCalledWith(
      AUTH_URL,
      expect.objectContaining({ method: 'POST' })
    );
    expect(heapFetch).toHaveBeenCalledWith(
      DELETION_URL,
      expect.objectContaining({ method: 'POST' })
    );
  });
});

describe('GET /api/heap/user-deletion-status/[requestId]', () => {
  it('returns the deletion status for a request id', async () => {
    heapFetch.mockResolvedValue({ json: async () => ({ status: 'complete' }) });

    const response = await GET({
      fetch: authorizeFetch,
      params: { requestId: 'req-42' }
    } as any);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'complete' });
    expect(heapFetch).toHaveBeenCalledWith(STATUS_URL, expect.anything());
  });

  it('rejects with 400 when no requestId is provided', async () => {
    const response = await GET({
      fetch: authorizeFetch,
      params: { requestId: '' }
    } as any);

    expect(response.status).toBe(400);
    expect(await response.text()).toBe('requestId required');
  });
});
