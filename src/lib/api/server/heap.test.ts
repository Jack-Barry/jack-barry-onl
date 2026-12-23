import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { HeapApi } from './heap';

vi.mock('$env/static/private', () => ({
  HEAP_APP_ID: 'test-app-id',
  HEAP_API_KEY: 'test-api-key'
}));

/* eslint-disable @typescript-eslint/no-explicit-any */

type FetchCall = [string, { method?: string; headers: Record<string, string>; body?: string }];

const AUTH_URL = 'https://heapanalytics.com/api/public/v0/auth_token';
const DELETION_URL = 'https://heapanalytics.com/api/public/v0/user_deletion';
const STATUS_URL = 'https://heapanalytics.com/api/public/v0/deletion_status/req-42';

let authorizeFetch: Mock;

beforeEach(() => {
  authorizeFetch = vi.fn(async () => ({ json: async () => ({ access_token: 'tok' }) }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('HeapApi.authorize', () => {
  it('posts basic auth credentials built from the app id and api key', async () => {
    const api = new HeapApi(authorizeFetch as any);
    await api.authorize();

    expect(authorizeFetch).toHaveBeenCalledTimes(1);
    const [url, options] = authorizeFetch.mock.calls[0] as unknown as FetchCall;
    expect(url).toBe(AUTH_URL);
    expect(options.method).toBe('POST');
    // NOTE: the implementation emits `Basic  ` with two spaces — pinned as-is.
    expect(options.headers.Authorization).toBe(
      'Basic  ' + Buffer.from('test-app-id:test-api-key').toString('base64')
    );
  });
});

describe('HeapApi.deleteUser', () => {
  it('requests deletion and wraps the heap response in a { requestId } payload', async () => {
    const globalFetch = vi.fn(async () => ({ json: async () => ({ deletion_request_id: 'd-1' }) }));
    vi.stubGlobal('fetch', globalFetch);

    const api = new HeapApi(authorizeFetch as any);
    await api.authorize();
    const response = await api.deleteUser('u-1');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ requestId: 'd-1' });
    expect(globalFetch).toHaveBeenCalledTimes(1);
    const [url, options] = globalFetch.mock.calls[0] as unknown as FetchCall;
    expect(url).toBe(DELETION_URL);
    expect(options.method).toBe('POST');
    expect(options.headers.Authorization).toBe('Bearer tok');
    expect(JSON.parse(options.body as string)).toEqual({ users: [{ user_id: 'u-1' }] });
  });
});

describe('HeapApi.getDeletionRequestStatus', () => {
  it('requests the status and wraps it in a { status } payload', async () => {
    const globalFetch = vi.fn(async () => ({ json: async () => ({ status: 'complete' }) }));
    vi.stubGlobal('fetch', globalFetch);

    const api = new HeapApi(authorizeFetch as any);
    await api.authorize();
    const response = await api.getDeletionRequestStatus('req-42');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'complete' });
    const [url, options] = globalFetch.mock.calls[0] as unknown as FetchCall;
    expect(url).toBe(STATUS_URL);
    expect(options.headers.Authorization).toBe('Bearer tok');
  });
});
