import { expect, test } from '../../../../../extend';
import { BlogPostPage } from '../../../../../pages/routes/(app)/blog/[uid]/BlogPostPage';

/** Characterization: an unknown uid under /blog has no compiled page. */
const UNKNOWN_UID = 'this-post-definitely-does-not-exist';

test('unknown blog post uid does not render a post page', async ({ page }) => {
  const response = await page.goto(BlogPostPage.buildUrl(UNKNOWN_UID));
  // The catch-all route's load throws (no markdown on disk), so the app responds
  // with an error rather than silently rendering nothing.
  expect(response?.ok()).toBe(false);
});
