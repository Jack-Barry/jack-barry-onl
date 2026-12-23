import type { Locator, Page } from '@playwright/test';
import { expect, test } from '../../../../extend';

/**
 * AccordionItem loads Bootstrap's Collapse via a dynamic import, so a click
 * that lands before the module loads is a no-op. Click until the expected
 * aria-expanded state lands (the attribute itself is static markup).
 */
async function clickUntilExpanded(page: Page, button: Locator, expanded: 'true' | 'false') {
  for (let attempt = 0; attempt < 10; attempt++) {
    if ((await button.getAttribute('aria-expanded')) === expanded) {
      return;
    }
    await button.click();
    await page.waitForTimeout(150);
  }
  await expect(button).toHaveAttribute('aria-expanded', expanded);
}

test.describe('home about me accordion', () => {
  test.beforeEach(async ({ _homePage }) => {
    await _homePage.goto();
    await _homePage.privacy.setHasConsentedToCookies(true);
  });

  test('career section expands and collapses', async ({ page }) => {
    const careerButton = page.getByRole('button', { name: 'Career' });
    await expect(careerButton).toHaveAttribute('aria-expanded', 'false');

    await clickUntilExpanded(page, careerButton, 'true');
    await expect(page.getByText('Senior QA Automation Engineer').first()).toBeVisible();

    await clickUntilExpanded(page, careerButton, 'false');
  });

  test('personal section shows the family photo', async ({ page }) => {
    const personalButton = page.getByRole('button', { name: 'Personal' });
    await clickUntilExpanded(page, personalButton, 'true');
    await expect(page.getByAltText('Jack Barry with his wife, two kids, and dog')).toBeVisible();
  });
});
