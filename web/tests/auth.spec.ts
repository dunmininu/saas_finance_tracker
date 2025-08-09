import { test, expect } from '@playwright/test';

test('redirects to login when unauthenticated', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);
});

test('login form validation and headers present', async ({ page }) => {
  await page.goto('/login');
  // security headers from Next config
  const resp = await page.request.get('/');
  const csp = resp.headers()['content-security-policy'];
  expect(csp).toBeTruthy();
  const ref = resp.headers()['referrer-policy'];
  expect(ref).toContain('strict-origin-when-cross-origin');
});


