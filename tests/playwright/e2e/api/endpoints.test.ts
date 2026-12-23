import { expect, test } from '../../extend';

/**
 * HTTP-level coverage for the API routes that have no browser UI of their own.
 * (Heap analytics routes are intentionally excluded: they proxy to a live
 * third-party API and are mocked at the e2e layer instead.)
 */
test.describe('content api', () => {
  test('posts endpoint returns posts sorted newest-first', async ({ page }) => {
    const response = await page.request.get('/api/content/blog/posts?sort_by=published');
    expect(response.ok()).toBe(true);
    const posts = await response.json();
    expect(posts.length).toBeGreaterThan(0);
    const timestamps = posts.map((post: { metadata: { published: string } }) =>
      new Date(post.metadata.published).valueOf()
    );
    expect(timestamps).toEqual([...timestamps].sort((a, b) => b - a));
  });
});

test.describe('og image api', () => {
  test('renders facebook-sized png', async ({ page }) => {
    const response = await page.request.get(
      '/api/metadata/og-images?title=Hello&subtitle=World&platform=facebook'
    );
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toBe('image/png');
    const body = await response.body();
    // PNG magic bytes
    expect([...body.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });

  test('renders twitter-sized png', async ({ page }) => {
    const response = await page.request.get('/api/metadata/og-images?title=Hello&platform=twitter');
    expect(response.ok()).toBe(true);
    const body = await response.body();
    expect([...body.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });

  test('preview page renders the requested title and subtitle', async ({ page }) => {
    await page.goto('/api/metadata/og-images/preview?title=Hello&subtitle=World');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('World');
  });
});
