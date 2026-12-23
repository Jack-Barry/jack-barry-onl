import dayjs from 'dayjs';
import { expect, test } from '../../../../../extend';
import { BlogPostPage } from '../../../../../pages/routes/(app)/blog/[uid]/BlogPostPage';

/**
 * Rendering coverage for the markdown -> HTML pipeline as seen in the browser.
 * The pipeline itself is pinned by unit tests in
 * `src/lib/api/server/blogPosts.test.ts`; these tests prove the rendered DOM,
 * head metadata and breadcrumb chrome survive dependency upgrades.
 */
const POST_UID = 'going-full-nerd-why-and-how-i-switched-to-neovim';
const TITLE = 'Going Full Nerd: Why and How I Switched to Neovim';
const PUBLISHED = '2024-06-22T01:04:17+0000';
const UPDATED = '2024-06-22T13:03:28+0000';

test.describe('blog post content rendering', () => {
  test.beforeEach(async ({ _basePage }) => {
    await _basePage.page.goto(BlogPostPage.buildUrl(POST_UID));
    await _basePage.privacy.setHasConsentedToCookies(true);
  });

  test('renders the title and formatted publish/edit dates', async ({ _basePage }) => {
    const article = _basePage.page.locator('article');
    await expect(article.getByRole('heading', { level: 1 })).toHaveText(TITLE);
    await expect(article).toContainText(dayjs(PUBLISHED).format('dddd, MMMM D, YYYY @ h:mm A'));
    await expect(article).toContainText('Last edited:');
    await expect(article).toContainText(dayjs(UPDATED).format('dddd, MMMM D, YYYY @ h:mm A'));
  });

  test('opens links in a new tab', async ({ _basePage }) => {
    const link = _basePage.page.locator('article a[href^="http"]').first();
    await expect(link).toHaveAttribute('target', '_blank');
  });

  test('serves local images from rewritten site paths', async ({ _basePage }) => {
    const images = _basePage.page.locator('article img');
    expect(await images.count()).toBeGreaterThan(0);
    const count = await images.count();
    for (let i = 0; i < count; i++) {
      await expect(images.nth(i)).toHaveAttribute('src', /^\/images\//);
    }
  });

  test('exposes head metadata', async ({ _basePage }) => {
    await expect(_basePage.page).toHaveTitle(`Jack Barry | ${TITLE}`);
    await expect(_basePage.page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /platform=facebook/
    );
    await expect(_basePage.page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      /Neovim/
    );
    await expect(_basePage.page.locator('meta[property="article:published_time"]')).toHaveAttribute(
      'content',
      /2024-06-22/
    );
  });

  test('shows Home > Blog > Post breadcrumbs', async ({ page }) => {
    const blogPostPage = new BlogPostPage(page, POST_UID);
    await blogPostPage.assertHasExpectedBreadcrumbs();
  });
});
