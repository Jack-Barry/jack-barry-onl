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
  it('writes an expiry cookie string with path=/ (pins current dayjs format, including its quirks)', () => {
    expireCookie('test_cookie');
    expect(cookieWrites).toHaveLength(1);
    // NOTE: current implementation formats as `ddd, DD MMM YYYY hh:mm:ss UTC` —
    // a non-standard cookie date (day-of-month zero-padded + literal "UTC").
    // Browsers may ignore such malformed expires values; this test pins the
    // existing behavior so upgrades can detect changes to it.
    expect(cookieWrites[0]).toMatch(
      /^test_cookie=; expires=\w{3}, \d{2} \w{3} \d{4} \d{2}:\d{2}:\d{2} UTC; path=\/;$/
    );
  });
});
