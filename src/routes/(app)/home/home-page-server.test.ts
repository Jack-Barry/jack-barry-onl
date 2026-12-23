import { describe, expect, it, vi } from 'vitest';

vi.mock('$lib/api/server/blogPosts.js', () => ({
  getLatestPost: async () => ({
    uid: 'latest/one',
    metadata: { title: 'Latest', description: 'D', published: '2024-05-05T00:00:00Z' },
    rawText: '',
    postAsHtml: { type: 'root', children: [] }
  })
}));

import { load } from './+page.server';

/* eslint-disable @typescript-eslint/no-explicit-any */

describe('home load', () => {
  it('passes through breadcrumbs and provides the latest post', async () => {
    const parent = async () => ({ breadcrumbs: [{ label: 'Home', href: '/home' }] });
    const data = await load({ parent } as any);

    expect(data.latestPost.uid).toBe('latest/one');
    expect(data.breadcrumbs).toEqual([{ label: 'Home', href: '/home' }]);
  });
});
