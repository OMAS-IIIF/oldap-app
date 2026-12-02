import { expect, test } from '@playwright/test';

const api = 'https://oldap.test/admin/auth/password-reset';

// Recovery must work even when there is no usable browser session.
test.beforeEach(async ({ page }) => {
	await page.route('https://oldap.test/**', (route) =>
		route.fulfill({ status: 401, json: { message: 'No session' } })
	);
});

for (const [label, field, value] of [
	['User ID', 'userId', 'editor'],
	['Email', 'email', 'editor@example.org']
]) {
	test(`request reset by ${label} from login`, async ({ page }) => {
		const requests: unknown[] = [];
		await page.route(api + '/request', async (route) => {
			requests.push(route.request().postDataJSON());
			await route.fulfill({ json: { message: 'Reset email sent' } });
		});
		await page.goto('/en');
		await page.getByRole('button', { name: 'Sign in', exact: true }).click();
		await page.getByText('Forgot password?', { exact: true }).click();
		await page.getByRole('radio', { name: label, exact: true }).check();
		await page.getByRole('textbox', { name: label, exact: true }).fill(value);
		await page.getByRole('button', { name: 'Send reset link' }).click();
		await expect(page.getByText('Check your inbox for the password reset link.')).toBeVisible();
		expect(requests).toEqual([{ [field]: value }]);
	});
}

test('an emailed token confirms only matching passwords and reports a rejected link', async ({
	page
}) => {
	const requests: unknown[] = [];
	let expired = true;
	await page.route(api + '/confirm', async (route) => {
		requests.push(route.request().postDataJSON());
		await route.fulfill(
			expired
				? { status: 400, json: { message: 'Password reset token has expired.' } }
				: { json: { message: 'Password changed.' } }
		);
	});
	const response = await page.goto('/password-reset?token=test-only-token');
	expect(response?.headers()['referrer-policy']).toBe('no-referrer');
	expect(response?.headers()['cache-control']).toContain('no-store');
	const fields = page.locator('input[autocomplete="new-password"]');
	const password = 'Test-only-123';
	await fields.first().fill(password);
	await fields.last().fill('Different-123');
	const submit = page.getByRole('button', { name: 'Save new password' });
	await submit.click();
	await expect(page.getByRole('alert')).toContainText(/match/i);
	expect(requests).toEqual([]);
	await fields.last().fill(password);
	await submit.click();
	await expect(page.getByRole('alert')).toContainText('expired');
	await expect.poll(() => requests.length).toBe(1);

	expired = false;
	await page.goto('/password-reset?token=replacement-token');
	await fields.first().fill(password);
	await fields.last().fill(password);
	await submit.click();
	await expect(
		page.getByText('Your password has been changed. You can now sign in.')
	).toBeVisible();
	expect(requests).toEqual([
		{ token: 'test-only-token', password },
		{ token: 'replacement-token', password }
	]);
	await expect(fields).toHaveCount(0);
	await page.getByRole('link', { name: 'Back to sign in' }).click();
	await expect(page.locator('input[autocomplete="current-password"]')).toBeVisible();
});

test('a reset page without a token cannot submit a password', async ({ page }) => {
	await page.goto('/en/password-reset');
	await expect(page.getByRole('alert')).toBeVisible();
	await expect(page.locator('input[autocomplete="new-password"]')).toHaveCount(0);
});

test('an unresolved account keeps the request form available', async ({ page }) => {
	await page.route(api + '/request', (route) =>
		route.fulfill({
			status: 409,
			json: { message: 'No unique account' }
		})
	);
	await page.goto('/en/forgot-password');
	await page.getByRole('textbox', { name: 'User ID' }).fill('unknown-account');
	await page.getByRole('button', { name: 'Send reset link' }).click();
	await expect(page.getByRole('alert')).toContainText('contact your administrator');
	await expect(page.getByRole('button', { name: 'Send reset link' })).toBeEnabled();
});
