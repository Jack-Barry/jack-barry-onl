import { expect, test } from '../../../../../extend';
import { BlogPostPage } from '../../../../../pages/routes/(app)/blog/[uid]/BlogPostPage';

/**
 * Code snippet rendering + copy-to-clipboard behavior in the browser.
 * The hast -> snippet extraction is pinned by unit tests in
 * `src/lib/components/content/codeSnippets/utils.test.ts`.
 */
const POST_UID = 'set-up-coral-pcie-for-frigate-running-on-proxmox-lxc';

test.describe('blog post code snippets', () => {
  test.beforeEach(async ({ _basePage }) => {
    await _basePage.page.goto(BlogPostPage.buildUrl(POST_UID));
    await _basePage.privacy.setHasConsentedToCookies(true);
  });

  test('renders fenced code as highlighted snippets with a language attribute', async ({
    _basePage
  }) => {
    const snippets = _basePage.page.locator('article pre[data-language]');
    expect(await snippets.count()).toBeGreaterThan(0);
    await expect(snippets.first().locator('code')).toHaveClass(/hljs/);
    await expect(snippets.first()).toHaveAttribute('data-language', /.+/);
  });

  test('copy button places the snippet text on the clipboard', async ({ _basePage }) => {
    await _basePage.page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const snippet = _basePage.page.locator('article pre[data-language]').first();
    const expectedText = (await snippet.locator('code').innerText()).trim();

    await snippet.locator('xpath=ancestor::section//button').first().click();

    const clipboardText = await _basePage.page.evaluate(() => navigator.clipboard.readText());
    expect(clipboardText.trim()).toBe(expectedText);
  });
});
