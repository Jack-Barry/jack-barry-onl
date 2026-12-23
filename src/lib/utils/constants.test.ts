import { describe, expect, it } from 'vitest';
import {
  LOCAL_STORAGE_KEY_COOKIES_CONSENT,
  LOCAL_STORAGE_KEY_COOKIES_DENY,
  LOCAL_STORAGE_KEY_DELETION_REQUEST_ID
} from './storage/constants';
import { BY_JACK_BARRY, JACK_BARRY, SITE_TITLE_PREFIX } from './constants';
import { METADATA_IMAGE_DIMENSIONS } from '../components/metadata/constants';

/**
 * These values are contracts shared with persisted browser state (localStorage
 * keys), e2e tests and deployed meta tags. Changing them is a behavior change,
 * not a refactor.
 */
describe('storage key constants', () => {
  it('pins the localStorage keys', () => {
    expect(LOCAL_STORAGE_KEY_COOKIES_CONSENT).toBe('user_approved_cookies_usage');
    expect(LOCAL_STORAGE_KEY_COOKIES_DENY).toBe('user_denies_cookies_usage');
    expect(LOCAL_STORAGE_KEY_DELETION_REQUEST_ID).toBe('user_analytics_deletion_request_id');
  });
});

describe('site constants', () => {
  it('pins author/title strings', () => {
    expect(JACK_BARRY).toBe('Jack Barry');
    expect(BY_JACK_BARRY).toBe('by Jack Barry');
    expect(SITE_TITLE_PREFIX).toBe('Jack Barry | ');
  });
});

describe('og image dimensions', () => {
  it('pins facebook/twitter image dimensions', () => {
    expect(METADATA_IMAGE_DIMENSIONS.FACEBOOK).toEqual({ width: 1200, height: 630 });
    expect(METADATA_IMAGE_DIMENSIONS.TWITTER).toEqual({ width: 1500, height: 750 });
  });
});
