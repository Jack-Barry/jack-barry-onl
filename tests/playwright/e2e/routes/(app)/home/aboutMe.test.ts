import { expect, test } from '../../../../extend';

test.describe('home about me accordion', () => {
  test.beforeEach(async ({ _homePage }) => {
    await _homePage.goto();
    await _homePage.privacy.setHasConsentedToCookies(true);
  });

  test('career section expands and collapses', async ({ page }) => {
    const careerButton = page.getByRole('button', { name: 'Career' });
    await expect(careerButton).toHaveAttribute('aria-expanded', 'false');

    await careerButton.click();
    await expect(careerButton).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Senior QA Automation Engineer').first()).toBeVisible();

    await careerButton.click();
    await expect(careerButton).toHaveAttribute('aria-expanded', 'false');
  });

  test('personal section shows the family photo', async ({ page }) => {
    const personalButton = page.getByRole('button', { name: 'Personal' });
    await personalButton.click();
    await expect(page.getByAltText('Jack Barry with his wife, two kids, and dog')).toBeVisible();
  });
});
