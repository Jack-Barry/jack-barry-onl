import { expect, test } from '../../../../extend';

test.describe('projects pages', () => {
  test.beforeEach(async ({ _basePage }) => {
    await _basePage.page.goto('/projects');
    await _basePage.privacy.setHasConsentedToCookies(true);
  });

  test('projects index links to the ugly json viewer', async ({ _basePage }) => {
    const page = _basePage.page;
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Projects');

    const breadcrumbItems = page.getByLabel('breadcrumb').locator('ol > li');
    await expect(breadcrumbItems).toHaveCount(2);
    await expect(breadcrumbItems.last()).toHaveText('Projects');
    await expect(breadcrumbItems.last()).toHaveClass(/active/);

    await page.getByRole('link', { name: /Ugly JSON Viewer/ }).click();
    await expect(page).toHaveURL('/projects/ugly-json-viewer');
  });

  test('ugly json viewer pretty-prints nested stringified json', async ({ _basePage }) => {
    const page = _basePage.page;
    await page.goto('/projects/ugly-json-viewer');
    const output = page.locator('pre code');
    await expect(output).toContainText('"even": "deeplier"');

    const breadcrumbItems = page.getByLabel('breadcrumb').locator('ol > li');
    await expect(breadcrumbItems).toHaveCount(3);
    await expect(breadcrumbItems.last()).toHaveText('Ugly JSON Viewer');
  });

  test('ugly json viewer reactively updates and resets', async ({ _basePage }) => {
    const page = _basePage.page;
    await page.goto('/projects/ugly-json-viewer');
    const output = page.locator('pre code');
    const input = page.locator('#uglyJson');

    await input.fill('{"a": "{\\"b\\": 1}"}');
    await expect(output).toContainText('"b": 1');

    await page.locator('#prettyJsonIndentSize').fill('2');
    await expect(output).toContainText('\n  "a"');

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(output).toContainText('"even": "deeplier"');
    await expect(input).toHaveValue(/"example"/);
  });
});
