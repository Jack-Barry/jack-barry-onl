import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { allCookies, expireCookie } from './cookies';

let cookieWrites: string[] = [];
let initialCookie = '';

/* eslint-disable @typescript-eslint/no-explicit-any */
function stubDocument() {
  (globalThis as any).document = {
    get cookie() {
      return initialCookie;
    },
    set cookie(value: string) {
      cookieWrites.push(value);
    }
  };
}

beforeEach(() => {
  cookieWrites = [];
  initialCookie = '';
  stubDocument();
});

afterEach(() => {
  delete (globalThis as any).document;
});

describe('allCookies', () => {
  it('parses a cookie string into a key-value record', () => {
    initialCookie = 'a=1; b=two; _hp2_id.1234.user=abc';
    expect(allCookies()).toEqual({ a: '1', b: 'two', '_hp2_id.1234.user': 'abc' });
  });

  it('returns an empty-ish record for an empty cookie string', () => {
    initialCookie = '';
    expect(allCookies()).toEqual({ '': undefined });
  });
});

describe('expireCookie', () => {
  it('writes an expiry cookie string with path=/ in a browser-parseable date format', () => {
    expireCookie('test_cookie');
    expect(cookieWrites).toHaveLength(1);
    // NOTE: behavior change (2026-12-23): the old `ddd, DD MMM YYYY hh:mm:ss UTC`
    // rendering was a malformed HTTP date that modern Chromium ignores, so
    // opted-out users kept their analytics cookies. Now pinned to RFC 7231.
    expect(cookieWrites[0]).toMatch(
      /^test_cookie=; expires=\w{3}, \d{2} \w{3} \d{4} \d{2}:\d{2}:\d{2} GMT; path=\/;$/
    );
  });

  it('also writes a hostname-scoped deletion for cookies stored with an explicit Domain', () => {
    (globalThis as any).location = { hostname: 'test.local' };
    try {
      expireCookie('test_cookie');
      expect(cookieWrites).toHaveLength(2);
      expect(cookieWrites[1]).toMatch(
        /^test_cookie=; expires=\w{3}, \d{2} \w{3} \d{4} \d{2}:\d{2}:\d{2} GMT; path=\/; domain=test\.local;$/
      );
    } finally {
      delete (globalThis as any).location;
    }
  });
});
