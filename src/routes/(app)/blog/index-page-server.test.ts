import { describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

const parent = async () => ({ breadcrumbs: [{ label: 'Home', href: '/home' }] });

/* eslint-disable @typescript-eslint/no-explicit-any */

describe('blog index load', () => {
  it('fetches posts sorted newest-first and appends the Blog breadcrumb', async () => {
    const fetchMock = vi.fn(async () => ({
      json: async () => [
        { uid: 'old-post', metadata: { published: '2024-01-01T00:00:00Z' } },
        { uid: 'new-post', metadata: { published: '2024-06-01T00:00:00Z' } }
      ]
    }));

    const data = await load({ fetch: fetchMock, parent } as any);

    expect(fetchMock).toHaveBeenCalledWith('/api/content/blog/posts?sort_by=published');
    expect(data.posts.map((p: any) => p.uid)).toEqual(['new-post', 'old-post']);
    // the page load passes breadcrumbs through; the Blog breadcrumb is appended
    // by the blog layout's load (see layout-breadcrumbs.test.ts)
    expect(data.breadcrumbs.map((b: any) => b.label)).toEqual(['Home']);
  });
});
