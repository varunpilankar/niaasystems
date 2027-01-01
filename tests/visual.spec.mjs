import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';

for (const width of [390, 834, 1440]) {
  for (const file of readdirSync('public').filter(f => f.endsWith('.html'))) {
    test(`${file} at ${width}px`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/' + file.replace(/(index)?\.html$/, ''));
      await page.evaluate(async () => {
        document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
        await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
        await document.fonts.ready;
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      await expect(page).toHaveScreenshot(`${file}-${width}.png`, { fullPage: true });
      expect(errors).toEqual([]);
    });
  }
}
