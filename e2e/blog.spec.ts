import { expect, test } from '@playwright/test';

const article = { id: '1', slug: 'first-story', title: 'First story', excerpt: 'A useful story', bodyHtml: '<p>Article content</p>', persona: 'women', coverImageUrl: null, author: 'Author', seoTitle: 'Story SEO', metaDescription: 'Story description', canonicalUrl: null, ogImage: null, publishedAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', status: 'PENDING' };
test('public index opens an article with metadata', async ({ page }) => {
  await page.route('**/api/v1/blog/articles**', async route => {
    const path = new URL(route.request().url()).pathname;
    await route.fulfill({ json: path.endsWith('/first-story') ? article : { items: [article], total: 1, page: 1, limit: 9 } });
  });
  await page.goto('/blog');
  await page.getByLabel('Filter by audience').selectOption('women');
  await page.getByRole('link', { name: 'First story' }).first().click();
  await expect(page.getByRole('heading', { name: 'First story', level: 1 })).toBeVisible();
  await expect(page).toHaveTitle('Story SEO');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Story description');
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
});
test('admin queue loads and previews a pending article', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('accessToken', 'test-token'); localStorage.setItem('user', JSON.stringify({ id: 'admin', email: 'admin@example.com', role: 'admin' })); });
  await page.route('**/api/v1/admin/blog/articles**', async route => {
    await route.fulfill({ json: new URL(route.request().url()).pathname.endsWith('/articles') ? [article] : article });
  });
  await page.goto('/admin/blog');
  await page.getByRole('button', { name: 'First story' }).click();
  await expect(page.getByRole('heading', { name: 'Article preview' })).toBeVisible();
  await expect(page.getByLabel('SEO title')).toHaveValue('Story SEO');
});
