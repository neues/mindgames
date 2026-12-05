import { test, expect } from '@playwright/test';
import { DEV_USER_COOKIE } from '../utils/auth';

test.describe('content', () => {
	test('home page loads with game cards', async ({ page }) => {
		await page.context().addCookies([DEV_USER_COOKIE]);

		await page.goto('/');

		await expect(page.locator('text=Guess')).toBeVisible();
		await expect(page.locator('text=Mini')).toBeVisible();
	});
});
